import { Annotation, END, START, StateGraph } from "@langchain/langgraph";

import agentAnalyseur from "../agents/agent1_analyseur.js";
import agentChercheur from "../agents/agent2_chercheur.js";
import agentJuge from "../agents/agent3_juge.js";
import mailer from "../services/mailer.js";
import { isSheetsConfigured, logToSheets } from "../services/sheets.js";

const workflowStepsReducer = (current, update) => {
  if (!update) {
    return current;
  }

  if (Array.isArray(update)) {
    return current.concat(update);
  }

  return current.concat([update]);
};

const WorkflowState = Annotation.Root({
  affirmation: Annotation(),
  email: Annotation(),
  analyse: Annotation(),
  preuves: Annotation(),
  resultat: Annotation(),
  current_step: Annotation({
    default: () => "idle",
  }),
  workflow_steps: Annotation({
    reducer: workflowStepsReducer,
    default: () => [],
  }),
  started_at: Annotation(),
  completed_at: Annotation(),
  email_status: Annotation({
    default: () => ({
      attempted: false,
      sent: false,
      skipped: true,
      error: null,
    }),
  }),
  sheets_status: Annotation({
    default: () => ({
      attempted: false,
      logged: false,
      skipped: true,
      error: null,
    }),
  }),
});

function createStep(node, label, details = {}) {
  return {
    node,
    label,
    details,
    timestamp: new Date().toISOString(),
  };
}

async function analyseClaim(state) {
  const analyse = await agentAnalyseur.analyser(state.affirmation);

  return {
    analyse,
    current_step: "analyse",
    workflow_steps: [
      createStep("analyse_claim", "Analyse de l'affirmation terminee", {
        type_affirmation: analyse?.type_affirmation || "autre",
        mots_cles: analyse?.mots_cles || [],
      }),
    ],
  };
}

async function searchEvidence(state) {
  const preuves = await agentChercheur.chercher(state.analyse);

  return {
    preuves,
    current_step: "recherche",
    workflow_steps: [
      createStep("search_evidence", "Recherche des preuves terminee", {
        resultats: preuves?.resultats?.length || 0,
        sources: preuves?.sources_citees?.length || 0,
      }),
    ],
  };
}

async function judgeClaim(state) {
  const brut = await agentJuge.juger(state.preuves);
  const resultat = brut?.verdict ? brut : {
    ...(brut || {}),
    affirmation: brut?.affirmation || state.affirmation,
    verdict: "INCERTAIN",
    score_fiabilite: 50,
    arguments_pour: Array.isArray(brut?.arguments_pour) ? brut.arguments_pour : [],
    arguments_contre: Array.isArray(brut?.arguments_contre) ? brut.arguments_contre : [],
    biais_detectes: Array.isArray(brut?.biais_detectes) ? brut.biais_detectes : [
      "Verdict absent du juge, fallback workflow applique",
    ],
    sources_citees: Array.isArray(brut?.sources_citees) ? brut.sources_citees : [],
    recommandation: brut?.recommandation || "Le verdict automatique est incomplet. Verification manuelle recommandee.",
  };

  return {
    resultat,
    current_step: "jugement",
    workflow_steps: [
      createStep("judge_claim", "Jugement final termine", {
        verdict: resultat?.verdict || "INCERTAIN",
        score_fiabilite: resultat?.score_fiabilite ?? null,
      }),
    ],
  };
}

function routeAfterJudge(state) {
  return "send_email";
}

async function sendEmailReport(state) {
  if (!state.email) {
    return {
      current_step: "email",
      email_status: {
        attempted: false,
        sent: false,
        skipped: true,
        error: null,
      },
      workflow_steps: [
        createStep("send_email", "Email ignore", {
          reason: "Aucune adresse email fournie",
        }),
      ],
    };
  }

  try {
    await mailer.sendEmail({
      to: state.email,
      subject: `Resultat Fake News Detector : ${state.resultat.verdict}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Resultat de verification</h2>
          <p><strong>Affirmation :</strong> ${state.resultat.affirmation}</p>
          <p><strong>Verdict :</strong> ${state.resultat.verdict}</p>
          <p><strong>Score de fiabilite :</strong> ${state.resultat.score_fiabilite}%</p>
          <p><strong>Recommandation :</strong> ${state.resultat.recommandation}</p>
        </div>
      `,
    });

    return {
      current_step: "email",
      email_status: {
        attempted: true,
        sent: true,
        skipped: false,
        error: null,
      },
      workflow_steps: [
        createStep("send_email", "Rapport email envoye", {
          to: state.email,
        }),
      ],
    };
  } catch (error) {
    return {
      current_step: "email",
      email_status: {
        attempted: true,
        sent: false,
        skipped: false,
        error: error.message,
      },
      workflow_steps: [
        createStep("send_email", "Echec de l'envoi email", {
          to: state.email,
          error: error.message,
        }),
      ],
    };
  }
}

async function logResult(state) {
  const sheetsConfigured = isSheetsConfigured();
  const payload = {
    timestamp: new Date().toISOString(),
    affirmation: state.resultat?.affirmation || state.affirmation,
    verdict: state.resultat?.verdict || "INCERTAIN",
    score_fiabilite: state.resultat?.score_fiabilite ?? null,
    email: state.email || "",
    sources_count: state.resultat?.sources_citees?.length || 0,
    recommendation: state.resultat?.recommandation || "",
  };

  try {
    await logToSheets(payload);

    return {
      current_step: "logging",
      sheets_status: {
        attempted: true,
        logged: sheetsConfigured,
        skipped: !sheetsConfigured,
        error: null,
      },
      workflow_steps: [
        createStep("log_result", "Journalisation terminee", {
          destination: sheetsConfigured ? "google_sheets" : "skipped",
        }),
      ],
    };
  } catch (error) {
    return {
      current_step: "logging",
      sheets_status: {
        attempted: true,
        logged: false,
        skipped: false,
        error: error.message,
      },
      workflow_steps: [
        createStep("log_result", "Echec de la journalisation", {
          error: error.message,
        }),
      ],
    };
  }
}

function finalize(state) {
  const finalStep = createStep("finalize", "Workflow LangGraph termine", {
    engine: "langgraph",
  });
  const completedAt = new Date().toISOString();

  return {
    current_step: "termine",
    completed_at: completedAt,
    workflow_steps: [finalStep],
    resultat: {
      ...state.resultat,
      workflow: {
        engine: "langgraph",
        started_at: state.started_at,
        completed_at: completedAt,
        email: state.email_status,
        sheets: state.sheets_status,
        steps: state.workflow_steps.concat(finalStep),
      },
    },
  };
}

const factCheckWorkflow = new StateGraph(WorkflowState)
  .addNode("analyse_claim", analyseClaim)
  .addNode("search_evidence", searchEvidence)
  .addNode("judge_claim", judgeClaim)
  .addNode("send_email", sendEmailReport)
  .addNode("log_result", logResult)
  .addNode("finalize", finalize)
  .addEdge(START, "analyse_claim")
  .addEdge("analyse_claim", "search_evidence")
  .addEdge("search_evidence", "judge_claim")
  .addConditionalEdges("judge_claim", routeAfterJudge)
  .addEdge("send_email", "log_result")
  .addEdge("log_result", "finalize")
  .addEdge("finalize", END)
  .compile();

export async function runFactCheckWorkflow({ affirmation, email }) {
  const finalState = await factCheckWorkflow.invoke({
    affirmation,
    email,
    started_at: new Date().toISOString(),
  });

  return finalState.resultat;
}

export default factCheckWorkflow;

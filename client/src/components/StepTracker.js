import React from "react";

const STEPS = [
  {
    id: "analyse",
    icon: "🔬",
    label: "Agent 1 - Analyseur",
    desc: "Decomposition de l'affirmation en sous-questions utiles.",
  },
  {
    id: "recherche",
    icon: "🕵️",
    label: "Agent 2 - Chercheur",
    desc: "Recherche dans Qdrant, NewsAPI et SerpAPI.",
  },
  {
    id: "jugement",
    icon: "⚖️",
    label: "Agent 3 - Juge",
    desc: "Croisement des preuves et preparation du verdict.",
  },
  {
    id: "email",
    icon: "📧",
    label: "Rapport email",
    desc: "Envoi optionnel du rapport si une adresse est fournie.",
  },
  {
    id: "logging",
    icon: "📊",
    label: "Journalisation",
    desc: "Trace du workflow et envoi vers Google Sheets si configure.",
  },
  {
    id: "termine",
    icon: "✅",
    label: "Termine",
    desc: "Rapport pret.",
  },
];

function getStepIndex(etape) {
  return STEPS.findIndex((step) => step.id === etape);
}

export default function StepTracker({ etape }) {
  const currentIndex = getStepIndex(etape);

  return (
    <div className="tracker-container">
      <div className="tracker-card">
        <h2 className="tracker-title">Verification en cours...</h2>
        <p className="tracker-sub">Le workflow LangGraph orchestre vos agents.</p>

        <div className="progress-bar-outer">
          <div
            className="progress-bar-inner"
            style={{
              width: `${Math.max(5, ((currentIndex + 1) / STEPS.length) * 100)}%`,
            }}
          />
        </div>

        <div className="steps-list">
          {STEPS.map((step, i) => {
            const isDone = i < currentIndex;
            const isActive = i === currentIndex;
            const isPending = i > currentIndex;

            return (
              <div
                key={step.id}
                className={`step-item ${isDone ? "done" : ""} ${isActive ? "active" : ""} ${isPending ? "pending" : ""}`}
              >
                <div className="step-icon-wrap">
                  {isDone && <span className="step-check">✓</span>}
                  {isActive && <span className="step-spinner" />}
                  {isPending && <span className="step-dot" />}
                </div>
                <div className="step-content">
                  <div className="step-label">
                    <span className="step-emoji">{step.icon}</span>
                    <span>{step.label}</span>
                  </div>
                  {isActive && <p className="step-desc">{step.desc}</p>}
                </div>
              </div>
            );
          })}
        </div>

        <p className="tracker-hint">Temps estime : 10 a 30 secondes</p>
      </div>
    </div>
  );
}

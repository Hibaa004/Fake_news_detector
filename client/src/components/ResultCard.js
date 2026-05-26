import React, { useState } from "react";

function VerdictBadge({ verdict }) {
  const config = {
    VRAI: {
      color: "#1E8449",
      bg: "#D5F5E3",
      icon: "✅",
      label: "VRAI",
    },
    FAUX: {
      color: "#C0392B",
      bg: "#FADBD8",
      icon: "❌",
      label: "FAUX",
    },
    INCERTAIN: {
      color: "#D68910",
      bg: "#FDEBD0",
      icon: "⚠️",
      label: "INCERTAIN",
    },
  };

  const current = config[verdict] || config.INCERTAIN;

  return (
    <div
      className="verdict-badge"
      style={{
        color: current.color,
        background: current.bg,
        borderColor: current.color,
      }}
    >
      <span className="verdict-icon">{current.icon}</span>
      <span className="verdict-label">{current.label}</span>
    </div>
  );
}

function ScoreCircle({ score }) {
  let safeScore = Number(score);

  if (Number.isNaN(safeScore)) {
    safeScore = 50;
  }

  safeScore = Math.max(0, Math.min(100, safeScore));

  const color =
    safeScore >= 75 ? "#1E8449" :
    safeScore <= 25 ? "#C0392B" :
    "#D68910";

  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (safeScore / 100) * circumference;

  return (
    <div className="score-circle">
      <svg width="100" height="100" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#eee"
          strokeWidth="10"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform="rotate(-90 50 50)"
          style={{ transition: "stroke-dashoffset 1s ease" }}
        />
        <text
          x="50"
          y="50"
          textAnchor="middle"
          dy="0.35em"
          style={{
            fontSize: "18px",
            fontWeight: "bold",
            fill: color,
          }}
        >
          {safeScore}%
        </text>
      </svg>

      <p className="score-label">FIABILITE</p>
    </div>
  );
}

export default function ResultCard({ resultat, erreur, onReset }) {
  const [tab, setTab] = useState("preuves");

  if (!resultat) {
    return null;
  }

  const affirmation = resultat?.affirmation || "Affirmation inconnue";
  const verdict = resultat?.verdict || "INCERTAIN";
  const scoreFiabilite = resultat?.score_fiabilite ?? 50;
  const argumentsPour = Array.isArray(resultat?.arguments_pour) ? resultat.arguments_pour : [];
  const argumentsContre = Array.isArray(resultat?.arguments_contre) ? resultat.arguments_contre : [];
  const sourcesCitees = Array.isArray(resultat?.sources_citees) ? resultat.sources_citees : [];
  const biaisDetectes = Array.isArray(resultat?.biais_detectes) ? resultat.biais_detectes : [];
  const recommandation = resultat?.recommandation || "Analyse terminee.";
  const workflow = resultat?.workflow || null;
  const workflowSteps = Array.isArray(workflow?.steps) ? workflow.steps : [];

  return (
    <div className="result-container">
      <div className="result-card">
        <div className="result-header">
          <div className="result-header-left">
            <p className="result-claim">"{affirmation}"</p>
            <VerdictBadge verdict={verdict} />
          </div>

          <ScoreCircle score={scoreFiabilite} />
        </div>

        {erreur && <div className="result-warning">⚠️ {erreur}</div>}

        <div className="tabs">
          {[
            { id: "preuves", label: "🔍 Preuves" },
            { id: "sources", label: "📚 Sources" },
            { id: "workflow", label: "🕸 Workflow" },
          ].map((item) => (
            <button
              key={item.id}
              className={`tab-btn ${tab === item.id ? "active" : ""}`}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === "preuves" && (
          <div className="tab-content">
            <div className="recommandation">
              <strong>Recommandation</strong>
              <p>{String(recommandation)}</p>
            </div>

            {biaisDetectes.length > 0 && (
              <div className="biais">
                <strong>Biais detectes</strong>
                <ul>
                  {biaisDetectes.map((biais, index) => (
                    <li key={index}>{String(biais)}</li>
                  ))}
                </ul>
              </div>
            )}

            {argumentsPour.length > 0 && (
              <div className="arguments pour">
                <h4>✅ Arguments POUR</h4>
                <ul>
                  {argumentsPour.map((argument, index) => (
                    <li key={index}>{String(argument)}</li>
                  ))}
                </ul>
              </div>
            )}

            {argumentsContre.length > 0 && (
              <div className="arguments contre">
                <h4>❌ Arguments CONTRE</h4>
                <ul>
                  {argumentsContre.map((argument, index) => (
                    <li key={index}>{String(argument)}</li>
                  ))}
                </ul>
              </div>
            )}

            {argumentsPour.length === 0 && argumentsContre.length === 0 && (
              <p className="empty-msg">Aucun argument disponible.</p>
            )}
          </div>
        )}

        {tab === "sources" && (
          <div className="tab-content">
            {sourcesCitees.length > 0 ? (
              <ul className="sources-list">
                {sourcesCitees.map((source, index) => (
                  <li key={index} className="source-item">
                    <span className="source-icon">📰</span>
                    {typeof source === "string" && source.startsWith("http") ? (
                      <a href={source} target="_blank" rel="noreferrer">
                        {source}
                      </a>
                    ) : (
                      <span>{String(source)}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty-msg">Aucune source citee.</p>
            )}
          </div>
        )}

        {tab === "workflow" && (
          <div className="tab-content">
            {workflow && (
              <div className="workflow-summary">
                <p><strong>Moteur :</strong> {workflow.engine}</p>
                <p><strong>Demarre :</strong> {workflow.started_at || "N/A"}</p>
                <p><strong>Termine :</strong> {workflow.completed_at || "N/A"}</p>
              </div>
            )}

            {workflowSteps.length > 0 ? (
              <ul className="workflow-list">
                {workflowSteps.map((step, index) => (
                  <li key={index} className="workflow-item">
                    <strong>{step.label || step.node}</strong>
                    <p>{step.timestamp || ""}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty-msg">Aucune trace d'execution disponible.</p>
            )}
          </div>
        )}

        <div className="result-actions">
          <button className="btn-reset" onClick={onReset}>
            🔄 Verifier une autre affirmation
          </button>

          <button
            className="btn-copy"
            onClick={() => {
              const text = `
Affirmation : ${affirmation}

Verdict : ${verdict}

Score : ${scoreFiabilite}%

Recommandation :
${recommandation}

Arguments POUR :
${argumentsPour.join("\n")}

Arguments CONTRE :
${argumentsContre.join("\n")}

Sources :
${sourcesCitees.join("\n")}
              `;

              navigator.clipboard.writeText(text);
              alert("Resultat copie !");
            }}
          >
            📋 Copier le resultat
          </button>
        </div>
      </div>
    </div>
  );
}

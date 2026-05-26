import React, { useState } from "react";
import VerifyForm from "./components/VerifyForm";
import ResultCard from "./components/ResultCard";
import StepTracker from "./components/StepTracker";
import Header from "./components/Header";
import "./App.css";

const API = process.env.REACT_APP_API_URL || "http://localhost:3001";

export default function App() {
  const [phase, setPhase] = useState("idle");
  const [etape, setEtape] = useState("");
  const [resultat, setResultat] = useState(null);
  const [erreur, setErreur] = useState("");

  async function handleVerify({ affirmation, email }) {
    setPhase("loading");
    setEtape("analyse");
    setResultat(null);
    setErreur("");

    const etapes = ["analyse", "recherche", "jugement", "email", "logging"];
    let index = 0;

    const progressTimer = setInterval(() => {
      index = Math.min(index + 1, etapes.length - 1);
      setEtape(etapes[index]);
    }, 2200);

    try {
      const res = await fetch(`${API}/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          affirmation,
          email,
        }),
      });

      const data = await res.json();
      clearInterval(progressTimer);

      if (!res.ok) {
        throw new Error(data?.erreur || "Erreur serveur");
      }

      setEtape("termine");

      setTimeout(() => {
        setResultat(data);
        setPhase("done");
      }, 600);
    } catch (err) {
      clearInterval(progressTimer);
      setPhase("error");
      setErreur(err.message || "Erreur reseau");
    }
  }

  function handleReset() {
    setPhase("idle");
    setEtape("");
    setResultat(null);
    setErreur("");
  }

  return (
    <div className="app">
      <Header />

      <main className="main">
        {phase === "idle" && <VerifyForm onSubmit={handleVerify} />}
        {phase === "loading" && <StepTracker etape={etape} />}

        {phase === "done" && resultat && (
          <ResultCard
            resultat={resultat}
            erreur={erreur}
            onReset={handleReset}
          />
        )}

        {phase === "error" && (
          <div className="error-box">
            <span className="error-icon">⚠️</span>
            <p>{erreur}</p>
            <button className="btn-reset" onClick={handleReset}>
              Reessayer
            </button>
          </div>
        )}
      </main>

      <footer className="footer">
        <p>Fake News Detector - Systeme Multi-Agents IA</p>
        <p>Hiba KAAOUACH & Oumaima BOUMAZOUED - EMSI 2025-2026</p>
      </footer>
    </div>
  );
}

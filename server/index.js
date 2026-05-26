import dotenv from "dotenv";
import express from "express";
import cors from "cors";

import { runFactCheckWorkflow } from "./langgraph/factCheckWorkflow.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    engine: "langgraph",
  });
});

app.post("/verify", async (req, res) => {
  try {
    const affirmation = String(req.body?.affirmation || "").trim();
    const email = String(req.body?.email || "").trim();

    if (!affirmation) {
      return res.status(400).json({
        erreur: "Veuillez fournir une affirmation a verifier.",
      });
    }

    const resultat = await runFactCheckWorkflow({
      affirmation,
      email,
    });

    return res.json(resultat);
  } catch (error) {
    console.error("[SERVER ERROR]", error);
    return res.status(500).json({
      erreur: error.message || "Erreur serveur",
    });
  }
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Serveur demarre sur http://localhost:${PORT}`);
});

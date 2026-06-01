# 🔍 Fake News Detector

Système multi-agents de vérification d'informations basé sur l’IA et le RAG (Retrieval-Augmented Generation).  
Le workflow enchaîne :

1. Analyse de l'affirmation
2. Recherche de preuves multi-sources
3. Jugement final et recommandation

Réalisé par : **Hiba KAAOUACH** & **Oumaima BOUMAZOUED**  
Encadré par : **Dr. Hasnaa CHAABI** — EMSI 2025-2026

---

## ✅ Fonctionnalités

- Pipeline multi-agents :
  - Agent 1 → Analyseur
  - Agent 2 → Chercheur
  - Agent 3 → Juge
- Agent 1 & Agent 3 basés sur **Groq Llama 3.3**
- Agent 2 basé sur :
  - **HuggingFace Embeddings**
  - **Qdrant Vector Database**
  - **NewsAPI**
  - **SerpAPI**
- Recherche RAG avec embeddings locaux (`Xenova/all-MiniLM-L6-v2`)
- Stockage vectoriel avec Qdrant
- Sauvegarde automatique des URLs collectées dans `rag_documents/`
- Verdict avec :
  - score de fiabilité
  - arguments POUR / CONTRE
  - biais détectés
  - sources citées
- Envoi de rapport par email (optionnel)
- Interface React avec suivi temps réel des agents

---

## � Architecture LangGraph

### Vue d'ensemble
Le système utilise **LangGraph** (de LangChain) pour orchestrer le pipeline multi-agents. LangGraph gère l'exécution séquentielle des agents et maintient un état global (StateGraph) tout au long du workflow.

### StateGraph (État du Workflow)
L'état global est défini par `WorkflowState` avec les propriétés suivantes :

| Propriété | Type | Description |
|-----------|------|-------------|
| `affirmation` | string | L'affirmation à vérifier |
| `email` | string | Email optionnel pour le rapport |
| `analyse` | object | Résultat de l'Agent 1 (type, mots-clés) |
| `preuves` | object | Résultat de l'Agent 2 (sources, articles) |
| `resultat` | object | Verdict final de l'Agent 3 |
| `current_step` | string | Étape courante du workflow |
| `workflow_steps` | array | Historique complet de toutes les étapes |
| `started_at` | timestamp | Heure de démarrage |
| `completed_at` | timestamp | Heure de fin |
| `email_status` | object | Statut d'envoi du rapport par email |
| `sheets_status` | object | Statut de journalisation Google Sheets |

### Flux du Workflow
```
START
  ↓
analyse_claim (Agent 1)
  ↓
search_evidence (Agent 2)
  ↓
judge_claim (Agent 3)
  ↓
send_email (Service Mailer)
  ↓
log_result (Service Sheets)
  ↓
finalize (Compilation finale)
  ↓
END
```

### Étapes détaillées

#### 1️⃣ **analyse_claim** (Agent 1 - Analyseur)
- **Entrée** : affirmation à vérifier
- **Traitement** : Analyse syntaxique et sémantique
- **Sortie** : 
  - `type_affirmation` (scientifique, politique, etc.)
  - `mots_cles` (extraction des termes clés)
- **Mise à jour de l'état** : `analyse`

#### 2️⃣ **search_evidence** (Agent 2 - Chercheur)
- **Entrée** : résultat de l'analyse
- **Traitement** : 
  - Recherche RAG avec Qdrant
  - Requête NewsAPI
  - Requête SerpAPI
- **Sortie** : 
  - `resultats` (articles et documents pertinents)
  - `sources_citees` (liste des URLs)
- **Mise à jour de l'état** : `preuves`

#### 3️⃣ **judge_claim** (Agent 3 - Juge)
- **Entrée** : preuves collectées
- **Traitement** : 
  - Analyse des preuves
  - Génération du verdict
  - Calcul du score de fiabilité
  - Détection des biais
- **Sortie** : 
  - `verdict` (VRAI / FAUX / INCERTAIN / PARTIELLEMENT VRAI)
  - `score_fiabilite` (0-100)
  - `arguments_pour` / `arguments_contre`
  - `biais_detectes`
  - `recommandation`
- **Mise à jour de l'état** : `resultat`

#### 4️⃣ **send_email** (Service Mailer)
- **Entrée** : email (si fourni) + verdict final
- **Traitement** : Envoi d'un rapport HTML par email
- **Sortie** : statut d'envoi (`attempted`, `sent`, `error`)
- **Mise à jour de l'état** : `email_status`

#### 5️⃣ **log_result** (Service Sheets)
- **Entrée** : résultat complet du workflow
- **Traitement** : 
  - Journalisation dans Google Sheets (optionnel)
  - Enregistrement des métadonnées
- **Sortie** : statut de journalisation
- **Mise à jour de l'état** : `sheets_status`

#### 6️⃣ **finalize** (Finalisation)
- **Entrée** : état complet du workflow
- **Traitement** : Compilation du résultat final
- **Sortie** : 
  ```json
  {
    "affirmation": "...",
    "verdict": "VRAI",
    "score_fiabilite": 85,
    "arguments_pour": [...],
    "arguments_contre": [...],
    "biais_detectes": [...],
    "sources_citees": [...],
    "recommandation": "...",
    "workflow": {
      "engine": "langgraph",
      "started_at": "2026-06-01T10:00:00Z",
      "completed_at": "2026-06-01T10:02:30Z",
      "email": { "attempted": true, "sent": true, "error": null },
      "sheets": { "attempted": true, "logged": true, "error": null },
      "steps": [...]
    }
  }
  ```

### Réducteur d'État
Le système utilise un **réducteur personnalisé** (`workflowStepsReducer`) pour accumuler les étapes :
- Chaque étape est horodatée
- Chaque étape contient un label, des détails et un timestamp
- Les étapes s'accumulent dans `workflow_steps` pour traçabilité complète

### Résilience et Fallback
- Si un agent échoue à générer un verdict JSON valide, le workflow applique un **fallback automatique**
- Les propriétés manquantes sont complétées avec des valeurs par défaut
- Les erreurs sont capturées dans `email_status` et `sheets_status` sans bloquer le pipeline

---

## �📁 Structure du projet

```txt
fake-news-detector/
├── server/                              ← Backend Node.js
│   ├── index.js                         ← Serveur Express + pipeline principal
│   ├── .env                             ← Clés API (à remplir)
│   ├── package.json
│   │
│   ├── agents/
│   │   ├── agent1_analyseur.js          ← Agent 1 : analyse de l'affirmation
│   │   ├── agent2_chercheur.js          ← Agent 2 : recherche RAG + APIs
│   │   └── agent3_juge.js               ← Agent 3 : verdict final
│   │
│   ├── langgraph/                       ← Orchestration LangGraph
│   │   └── factCheckWorkflow.js         ← StateGraph + pipeline des agents
│   │
│   ├── rag_documents/                   ← Sources collectées automatiquement
│   │   ├── sources_2026-05-20.txt
│   │   └── ...
│   │
│   ├── scripts/
│   │   ├── setup_qdrant.js              ← Création collection Qdrant
│   │   └── ingest.js                    ← Ingestion des documents RAG
│   │
│   └── services/
│       ├── mailer.js                    ← Envoi d'emails
│       └── sheets.js                    ← Journalisation Google Sheets
│
└── client/                              ← Frontend React
    ├── package.json
    ├── public/
    │   └── index.html
    │
    └── src/
        ├── App.js
        ├── App.css
        ├── index.js
        │
        └── components/
            ├── Header.js
            ├── VerifyForm.js
            ├── StepTracker.js
            └── ResultCard.js
```

---

## ⚙️ Configuration LangGraph

Le système est pré-configuré pour utiliser LangGraph. Aucune configuration supplémentaire n'est requise au-delà de la configuration API standard.

### Dépendances LangGraph
```json
{
  "@langchain/langgraph": "^0.4.7"
}
```

### Initialisation du Workflow
Le workflow est initialisé au démarrage du serveur :
```javascript
const factCheckWorkflow = new StateGraph(WorkflowState)
  .addNode("analyse_claim", analyseClaim)
  .addNode("search_evidence", searchEvidence)
  .addNode("judge_claim", judgeClaim)
  .addNode("send_email", sendEmailReport)
  .addNode("log_result", logResult)
  .addNode("finalize", finalize)
  .addEdge(START, "analyse_claim")
  // ... autres connexions
  .compile();
```

### Métriques et Traces
Chaque exécution du workflow génère :
- **Timestamped steps** : chaque étape est enregistrée avec son heure
- **State snapshots** : l'état du workflow à chaque étape
- **Audit trail** : historique complet accessible via `workflow_steps`

---

## ⚙️ Configuration des clés API

Ouvre `server/.env` et ajoute :

```env
# ─────────────── GROQ ───────────────
GROQ_API_KEY=...

# ─────────────── NEWS API ───────────────
NEWSAPI_KEY=...

# ─────────────── SERP API ───────────────
SERPAPI_KEY=...

# ─────────────── EMAIL ───────────────
GMAIL_USER=...
GMAIL_APP_PASSWORD=...

# ─────────────── QDRANT ───────────────
QDRANT_URL=http://localhost:6333
QDRANT_COLLECTION=fake_news_detector

# ─────────────── SERVER ───────────────
PORT=3001
```

Notes :

- `GMAIL_USER` et `GMAIL_APP_PASSWORD` sont nécessaires seulement pour recevoir le rapport par email.
- Les embeddings HuggingFace sont exécutés localement avec Transformers.js.
- Qdrant est utilisé comme base vectorielle pour le RAG.

---

## 🐳 Lancer Qdrant

```bash
docker run -d -p 6333:6333 -v qdrant_storage:/qdrant/storage qdrant/qdrant
```

Dashboard :

```txt
http://localhost:6333/dashboard
```

---

## 🧠 Créer la collection Qdrant

```bash
cd server/scripts
node setup_qdrant.js
```

---

## 📥 Ingestion des documents RAG

```bash
cd server/scripts
node ingest.js
```

Cela permet :

- de transformer les documents en embeddings
- de stocker les vecteurs dans Qdrant
- d’alimenter le système RAG

---

## 🖥️ Lancer le serveur

```bash
cd server
npm install
npm run dev
```

Le serveur tourne sur :

```txt
http://localhost:3001
```

---

## ⚛️ Lancer l'interface React

```bash
cd client
npm install
npm start
```

L'interface s'ouvre sur :

```txt
http://localhost:3000
```

---

## 🧪 Tester l'API

### Requête POST `/verify`

```bash
curl -X POST http://localhost:3001/verify \
  -H "Content-Type: application/json" \
  -d '{"affirmation":"La Terre est plate","email":"test@gmail.com"}'
```

Réponse (exemple) :

```json
{
  "affirmation": "La Terre est plate",
  "verdict": "FAUX",
  "score_fiabilite": 90,
  "arguments_pour": [],
  "arguments_contre": ["..."],
  "biais_detectes": ["biais de confirmation"],
  "sources_citees": ["https://www.nasa.gov"],
  "recommandation": "Consulter des sources scientifiques fiables."
}
```

---

## 📊 Monitoring et Logs LangGraph

### Étapes du Workflow en Temps Réel
Chaque exécution du workflow génère des logs détaillés :

```txt
[LANGGRAPH] Workflow started - affirmation: "La Terre est plate"
[LANGGRAPH] Step 1/6: analyse_claim → type_affirmation: "géographique", mots_cles: ["Terre", "plat"]
[LANGGRAPH] Step 2/6: search_evidence → 5 sources trouvées
[LANGGRAPH] Step 3/6: judge_claim → verdict: "FAUX", score: 95
[LANGGRAPH] Step 4/6: send_email → Email sent to user@example.com
[LANGGRAPH] Step 5/6: log_result → Journalisation Google Sheets OK
[LANGGRAPH] Step 6/6: finalize → Workflow completed in 2.5s
```

### Historique Complet dans la Réponse
La réponse JSON inclut l'historique complet du workflow :

```json
{
  "workflow": {
    "engine": "langgraph",
    "started_at": "2026-06-01T10:00:00Z",
    "completed_at": "2026-06-01T10:02:30Z",
    "email": {
      "attempted": true,
      "sent": true,
      "skipped": false,
      "error": null
    },
    "sheets": {
      "attempted": true,
      "logged": true,
      "skipped": false,
      "error": null
    },
    "steps": [
      {
        "node": "analyse_claim",
        "label": "Analyse de l'affirmation terminée",
        "timestamp": "2026-06-01T10:00:00Z",
        "details": {
          "type_affirmation": "géographique",
          "mots_cles": ["Terre", "plat"]
        }
      },
      {
        "node": "search_evidence",
        "label": "Recherche des preuves terminée",
        "timestamp": "2026-06-01T10:00:10Z",
        "details": {
          "resultats": 5,
          "sources": 12
        }
      },
      // ... autres étapes
    ]
  }
}
```

### Gestion des Erreurs Gracieuses
Le workflow gère automatiquement les erreurs à chaque étape :

| Erreur | Comportement |
|--------|------------|
| Email non fourni | Étape `send_email` skipped, pas d'erreur |
| Google Sheets non configuré | Étape `log_result` skipped, pas d'erreur |
| Agent génère JSON invalide | Fallback appliqué avec valeurs par défaut |
| Réseau API indisponible | Agent 2 réessaie automatiquement |
| Groq API timeout | Verdict `INCERTAIN` généré |

---

## 📊 Logs utiles

Le serveur affiche les étapes du pipeline :

```txt
[PIPELINE] Agent 1 OK
[PIPELINE] Agent 2 OK
[PIPELINE] Agent 3 OK
```

Exemple :

```txt
[QDRANT] 3 résultat(s)
[NewsAPI] 5 article(s)
[SerpAPI] 8 résultat(s)
```

---

## 📚 Dossier RAG

Le dossier :

```txt
server/rag_documents/
```

contient automatiquement les URLs des sources collectées par l’Agent 2 pendant les analyses.

Exemple :

```txt
sources_2026-05-20.txt
```

Contenu :

```txt
https://www.who.int
https://www.nasa.gov
https://fr.wikipedia.org/wiki/Terre
...
```

---

## ❗ Problèmes fréquents

| Problème                         | Solution                                                |
| -------------------------------- | ------------------------------------------------------- |
| `CORS error`                     | Vérifier que React appelle bien `http://localhost:3001` |
| `Groq API error`                 | Vérifier `GROQ_API_KEY`                                 |
| `Qdrant connection refused`      | Lancer Docker Qdrant                                    |
| `Embedding model loading failed` | Vérifier l’installation de `@xenova/transformers`       |
| `Email not sent`                 | Utiliser un App Password Gmail                          |
| `JSON parse error`               | Les agents réessaient automatiquement                   |
| `Qdrant empty collection`        | Exécuter `node ingest.js`                               |
| `LangGraph workflow error`       | Vérifier les logs du serveur pour l'étape défaillante  |
| `Email attempt failed`           | Vérifier `email_status.error` dans la réponse          |
| `Sheets logging failed`          | Vérifier `sheets_status.error` ou variables d'env      |

---

## 🔧 Débogage du Workflow LangGraph

### Vérifier que LangGraph s'exécute
```bash
curl http://localhost:3001/health
```

Réponse attendue :
```json
{
  "ok": true,
  "engine": "langgraph"
}
```

### Capturer les étapes du workflow
Ajouter un logger personnalisé pour tracer chaque étape :

```javascript
// Dans server/index.js
app.post("/verify", async (req, res) => {
  const result = await runFactCheckWorkflow({
    affirmation: req.body.affirmation,
    email: req.body.email,
  });
  
  // Afficher toutes les étapes
  console.log("[WORKFLOW STEPS]");
  result.workflow.steps.forEach((step, index) => {
    console.log(`${index + 1}. [${step.node}] ${step.label}`);
    console.log(`   Timestamp: ${step.timestamp}`);
    console.log(`   Details:`, step.details);
  });
  
  res.json(result);
});
```

### Analyser les timing du workflow
```json
{
  "workflow": {
    "started_at": "2026-06-01T10:00:00Z",
    "completed_at": "2026-06-01T10:02:30Z",
    // Durée totale : 2m 30s
    "steps": [
      { "node": "analyse_claim", "timestamp": "10:00:00" },    // 0s
      { "node": "search_evidence", "timestamp": "10:00:05" },  // 5s
      { "node": "judge_claim", "timestamp": "10:02:20" },      // 2m 20s
      { "node": "send_email", "timestamp": "10:02:25" },       // 5s
      { "node": "log_result", "timestamp": "10:02:28" },       // 3s
      { "node": "finalize", "timestamp": "10:02:30" }          // 2s
    ]
  }
}
```

**Goulot d'étranglement** : `search_evidence` (Agent 2) prend le plus de temps (recherche RAG + APIs).

---

## 📋 Exemples d'utilisation complets

### Exemple 1 : Vérification simple sans email
```bash
curl -X POST http://localhost:3001/verify \
  -H "Content-Type: application/json" \
  -d '{
    "affirmation": "COVID-19 est causé par un virus"
  }'
```

**Résultat attendu** :
```json
{
  "affirmation": "COVID-19 est causé par un virus",
  "verdict": "VRAI",
  "score_fiabilite": 98,
  "arguments_pour": [
    "Consensus scientifique international",
    "Études virales multiples"
  ],
  "arguments_contre": [],
  "biais_detectes": [],
  "sources_citees": ["WHO.int", "CDC.gov", "Lancet"],
  "recommandation": "Information vérifiée et fiable.",
  "workflow": { ... }
}
```

### Exemple 2 : Vérification avec rapport email
```bash
curl -X POST http://localhost:3001/verify \
  -H "Content-Type: application/json" \
  -d '{
    "affirmation": "Les vaccins causent l'\''autisme",
    "email": "utilisateur@gmail.com"
  }'
```

**Résultat attendu** :
```json
{
  "affirmation": "Les vaccins causent l'autisme",
  "verdict": "FAUX",
  "score_fiabilite": 99,
  "arguments_pour": [],
  "arguments_contre": [
    "Étude réfutée de 1998",
    "Consensus médical international",
    "20+ années de recherche"
  ],
  "biais_detectes": ["Théorie du complot"],
  "sources_citees": ["Lancet", "FDA", "CDC"],
  "recommandation": "Consulter des sources scientifiques vérifiées.",
  "workflow": {
    "email": {
      "attempted": true,
      "sent": true,
      "skipped": false,
      "error": null
    }
  }
}
```

### Exemple 3 : Affirmation ambiguë (Fallback LangGraph)
```bash
curl -X POST http://localhost:3001/verify \
  -H "Content-Type: application/json" \
  -d '{
    "affirmation": "Certaines personnes pensent que..."
  }'
```

**Résultat attendu** :
```json
{
  "affirmation": "Certaines personnes pensent que...",
  "verdict": "INCERTAIN",
  "score_fiabilite": 50,
  "arguments_pour": ["Affirmation vague"],
  "arguments_contre": ["Manque de spécificité"],
  "biais_detectes": ["Affirmation vague appliquée"],
  "sources_citees": [],
  "recommandation": "Veuillez formuler une affirmation plus claire.",
  "workflow": {
    "steps": [
      {
        "node": "judge_claim",
        "label": "Verdict absent du juge, fallback workflow appliqué",
        "details": { ... }
      }
    ]
  }
}
```

---

## 🚀 Performance et Scalabilité LangGraph

### Optimisations actuelles
- **Parallelization partielle** : Agents exécutés séquentiellement (optimisable)
- **Caching** : Résultats Qdrant mis en cache
- **Timeout** : APIs externes ont des timeouts configurés
- **Rate limiting** : NewsAPI et SerpAPI respectent leurs limites

### Améliorations futures
- [ ] Exécution parallèle : `search_evidence` pourrait interroger RAG + NewsAPI + SerpAPI en parallèle
- [ ] Streaming des étapes vers le client React
- [ ] Persistence du workflow state en base de données
- [ ] GraphQL API pour naviguer le workflow



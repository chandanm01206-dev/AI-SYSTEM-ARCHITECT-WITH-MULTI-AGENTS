# 🏗️ AI System Architect — Auto Architecture Explainer

> Upload any codebase, get instant **dependency graphs**, **architecture pattern detection**, and **AI-powered design insights** powered by GPT-4o mini.

![Tech Stack](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square)
![Tech Stack](https://img.shields.io/badge/Frontend-React+Vite-61dafb?style=flat-square)
![Tech Stack](https://img.shields.io/badge/Graph-D3.js-f9a03c?style=flat-square)
![Tech Stack](https://img.shields.io/badge/AI-GPT--4o--mini-412991?style=flat-square)

---

## 📸 Features

| Feature | Details |
|---|---|
| 📦 ZIP Upload | Drag-drop a `.zip` of your codebase |
| 🔗 GitHub URL | Paste any public GitHub repo link |
| 🕸️ Dependency Graph | Interactive D3.js force graph with zoom/pan |
| 🤖 AI Analysis | Architecture pattern, component breakdown, risk score |
| 🔍 File Explorer | Click any file for line counts, imports, AI explanation |
| ⚠️ Smart Insights | Circular deps, tightly coupled modules, isolated files |
| 🧒 ELI5 Mode | "Explain Like I'm 5" plain-English summary |

---

## 🚀 Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- Git (for GitHub URL feature)
- OpenAI API key

---

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Configure API key
copy .env.example .env
# Edit .env and set:  OPENAI_API_KEY=sk-...

# Start server
python main.py
# → http://localhost:8000
```

**API docs**: http://localhost:8000/docs

---

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies (already done if you followed the build steps)
npm install

# Start dev server
npm run dev
# → http://localhost:5173
```

---

### 3. Test With Sample Project

A ready-made sample e-commerce project is included:

```
sample_ecommerce_project.zip
```

1. Open the app at http://localhost:5173
2. Drag and drop `sample_ecommerce_project.zip`
3. Click **🤖 Analyse** to get the full AI report

---

## 📁 Project Structure

```
AI System Architect/
├── backend/
│   ├── main.py          # FastAPI app + endpoints
│   ├── parser.py        # AST parsing (Python built-in + regex JS)
│   ├── graph.py         # NetworkX dependency graph builder
│   ├── ai_engine.py     # GPT-4o mini architecture analysis
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx                   # Main layout + state
│   │   ├── api.js                    # Axios API client
│   │   ├── components/
│   │   │   ├── DependencyGraph.jsx   # D3.js interactive graph
│   │   │   ├── UploadPanel.jsx       # ZIP / GitHub upload UI
│   │   │   ├── AnalysisPanel.jsx     # AI results panel
│   │   │   ├── FileExplorer.jsx      # File list + AI file explain
│   │   │   └── InsightsBar.jsx       # Stats bar
│   │   └── index.css                 # Dark theme + neon styles
│   ├── tailwind.config.js
│   └── index.html
│
└── sample_project/       # Demo e-commerce Python codebase
    ├── api.py
    ├── auth.py
    ├── db.py
    ├── models.py
    ├── config.py
    ├── email_service.py
    ├── jwt_utils.py
    ├── order_service.py
    └── product_service.py
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Health check |
| `POST` | `/upload` | Upload ZIP, returns parsed JSON + graph |
| `POST` | `/upload-repo` | Clone GitHub repo, returns same |
| `POST` | `/analyze` | Run GPT AI analysis on session |
| `GET` | `/graph/{session_id}` | Get graph data |
| `POST` | `/explain-file` | Get AI explanation for a file |

---

## 🎨 UI Overview

```
┌──────────────────────────────────────────────────────────────┐
│  ⬡ AI System Architect    [AI Analysis] [Files]   [🤖 Run]  │
├─────────────────────────────┬────────────────────────────────┤
│  📊 Stats: 8 files │ 12 deps │ 0 cycles │ 3 coupled          │
├─────────────────────────────┼────────────────────────────────┤
│                             │                                │
│   D3.js Dependency Graph    │   AI Analysis / File Explorer  │
│                             │                                │
│   ● auth.py ─────► db.py    │   System Overview              │
│   ● api.py ──┬──► auth.py   │   Architecture: Layered        │
│              └──► models.py │   Risk Score: 12               │
│                             │   Design Issues: 0             │
│                             │   Improvements: 2              │
│                             │                                │
└─────────────────────────────┴────────────────────────────────┘
```

---

## ⚡ Performance Notes

- No ML training — pure API-based AI
- Large repos are truncated to ~60 files for GPT context
- Git clone uses `--depth 1` (shallow clone)
- File parsing is synchronous but fast (AST-based)

---

## 🔧 Environment Variables

| Variable | Default | Description |
|---|---|---|
| `OPENAI_API_KEY` | *(required)* | Your OpenAI API key |

---

## 💡 Without an API Key

The app works in **offline mode** — you get:
- Full dependency graph visualization
- Heuristic pattern detection (MVC / Event-Driven / etc.)
- Circular dependency & coupling detection
- File stats and import maps

Only the rich GPT explanations require the API key.

---

## 📦 Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python, FastAPI, Uvicorn |
| Parsing | Python `ast` module + regex |
| Graph | NetworkX |
| AI | OpenAI GPT-4o mini |
| Frontend | React 18, Vite |
| Styling | TailwindCSS 3 (dark theme) |
| Visualization | D3.js v7 |
| HTTP | Axios |
| Notifications | react-hot-toast |

---

*Built with hackathon speed, production-quality code.*

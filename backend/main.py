"""
main.py - FastAPI application entry point.
Endpoints: POST /upload, POST /analyze, GET /graph, POST /explain-file
"""

import os
import json
import shutil
import tempfile
from pathlib import Path
from typing import Optional

import uvicorn
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from parser import scan_project, extract_zip, clone_github_repo, parse_result_to_dict
from graph import build_graph, graph_to_dict
from ai_engine import analyse_project, explain_file
from agents.orchestrator import run_pipeline

# ─── App Setup ───────────────────────────────────────────────────────────────

app = FastAPI(
    title="AI System Architect API",
    description="Auto architecture analysis for any codebase",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── In-Memory Session Store (simple, hackathon-grade) ───────────────────────
# Maps session_id -> {"parsed": {...}, "graph": {...}, "analysis": {...}}
sessions: dict[str, dict] = {}


# ─── Models ──────────────────────────────────────────────────────────────────

class RepoRequest(BaseModel):
    repo_url: str


class AnalyzeRequest(BaseModel):
    session_id: str


class ExplainFileRequest(BaseModel):
    session_id: str
    file_path: str


# ─── Helpers ─────────────────────────────────────────────────────────────────

def _process_directory(dir_path: str) -> dict:
    """Parse project + build graph and return combined session data."""
    parsed = scan_project(dir_path)
    parsed_dict = parse_result_to_dict(parsed)
    G = build_graph(parsed_dict)
    graph_dict = graph_to_dict(G, parsed_dict)
    return {"parsed": parsed_dict, "graph": graph_dict, "analysis": None}


def _cleanup(path: str):
    """Remove a temp directory safely."""
    shutil.rmtree(path, ignore_errors=True)


import uuid

def new_session_id() -> str:
    return str(uuid.uuid4())


# ─── Routes ──────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "version": "1.0.0"}


@app.post("/upload")
async def upload_zip(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
):
    """Upload a ZIP file of a codebase and return parsed JSON + graph data."""
    if not file.filename.endswith(".zip"):
        raise HTTPException(status_code=400, detail="Only .zip files are supported.")

    # Save upload to temp file
    tmp_zip = tempfile.NamedTemporaryFile(delete=False, suffix=".zip")
    try:
        content = await file.read()
        tmp_zip.write(content)
        tmp_zip.close()

        extract_dir = extract_zip(tmp_zip.name)
        session_data = _process_directory(extract_dir)
        session_id = new_session_id()
        sessions[session_id] = session_data

        background_tasks.add_task(_cleanup, extract_dir)
    finally:
        os.unlink(tmp_zip.name)

    return JSONResponse(
        {
            "session_id": session_id,
            "parsed": session_data["parsed"],
            "graph": session_data["graph"],
        }
    )


@app.post("/upload-repo")
async def upload_repo(request: RepoRequest, background_tasks: BackgroundTasks):
    """Clone a GitHub repo URL and return parsed JSON + graph data."""
    try:
        repo_dir = clone_github_repo(request.repo_url)
    except RuntimeError as e:
        raise HTTPException(status_code=400, detail=str(e))

    session_data = _process_directory(repo_dir)
    session_id = new_session_id()
    sessions[session_id] = session_data

    background_tasks.add_task(_cleanup, repo_dir)

    return JSONResponse(
        {
            "session_id": session_id,
            "parsed": session_data["parsed"],
            "graph": session_data["graph"],
        }
    )


@app.post("/analyze")
async def analyze(request: AnalyzeRequest):
    """Run AI analysis on a previously uploaded project."""
    session = sessions.get(request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found. Please upload first.")

    if session.get("analysis"):
        return JSONResponse({"analysis": session["analysis"]})

    analysis = analyse_project(session["parsed"], session["graph"])
    session["analysis"] = analysis
    return JSONResponse({"analysis": analysis})


@app.get("/graph/{session_id}")
def get_graph(session_id: str):
    """Return graph data for a session."""
    session = sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    return JSONResponse(session["graph"])


@app.post("/explain-file")
async def explain_file_endpoint(request: ExplainFileRequest):
    """Generate AI explanation for a specific file."""
    session = sessions.get(request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    files = session["parsed"].get("files", [])
    file_info = next((f for f in files if f["path"] == request.file_path), None)

    if not file_info:
        raise HTTPException(status_code=404, detail=f"File '{request.file_path}' not found.")

    explanation = explain_file(file_info)
    return JSONResponse({"file": request.file_path, "explanation": explanation})


@app.get("/sessions")
def list_sessions():
    """Debug: list active sessions."""
    return {
        "sessions": [
            {
                "id": sid,
                "files": data["parsed"].get("total_files", 0),
                "has_analysis": bool(data.get("analysis")),
                "has_agent_analysis": bool(data.get("agent_analysis")),
            }
            for sid, data in sessions.items()
        ]
    }


@app.post("/analyze-agents")
async def analyze_agents(request: AnalyzeRequest):
    """Run the full 5-agent multi-agent architecture analysis pipeline."""
    session = sessions.get(request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found. Please upload first.")

    # Return cached result if already run
    if session.get("agent_analysis"):
        return JSONResponse({"agent_analysis": session["agent_analysis"]})

    # Run the 5-agent pipeline
    report = run_pipeline(session["parsed"], session["graph"])
    session["agent_analysis"] = report
    return JSONResponse({"agent_analysis": report})


@app.get("/agents")
def list_agents():
    """Return info about the multi-agent pipeline."""
    return {
        "agents": [
            {"id": 1, "name": "Repository Analyzer",      "type": "heuristic", "description": "Detects project type, frameworks, languages, entry points"},
            {"id": 2, "name": "Dependency Analyzer",       "type": "heuristic", "description": "Analyses imports, circular deps, coupling, core modules"},
            {"id": 3, "name": "Architecture Reasoner",     "type": "ai",        "description": "AI-powered architecture pattern detection and component analysis"},
            {"id": 4, "name": "Security & Risk Analyzer",  "type": "ai",        "description": "AI-powered security risks, scalability issues, architecture weaknesses"},
            {"id": 5, "name": "Documentation Generator",   "type": "ai",        "description": "AI-powered documentation, onboarding guide, and ELI5 summary"},
        ],
        "pipeline_order": "sequential",
        "model": os.getenv("MODEL", "gemini-2.5-flash"),
    }


# ─── Entry Point ─────────────────────────────────────────────────────────────

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

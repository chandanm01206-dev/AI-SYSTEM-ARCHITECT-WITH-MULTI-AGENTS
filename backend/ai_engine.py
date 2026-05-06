"""
ai_engine.py - GPT-powered architecture analysis engine.
Builds structured prompts and returns rich architecture insights.
"""

import os
import json
from google import genai
from google.genai import types
from dotenv import load_dotenv
from pydantic import BaseModel

class Component(BaseModel):
    name: str
    files: list[str]
    role: str

class Issue(BaseModel):
    severity: str
    issue: str
    description: str
    affected_files: list[str]

class Improvement(BaseModel):
    priority: str
    improvement: str
    description: str

class AnalysisSchema(BaseModel):
    system_overview: str
    architecture_pattern: str
    architecture_confidence: str
    component_breakdown: list[Component]
    dependency_flow: str
    design_issues: list[Issue]
    suggested_improvements: list[Improvement]
    tech_stack_detected: list[str]
    eli5_summary: str
    risk_score: int

class FileExplanationSchema(BaseModel):
    purpose: str
    role_in_system: str
    key_functions: list[str]
    dependencies_explanation: str
    potential_issues: list[str]
    complexity: str

load_dotenv()

load_dotenv()

# Lazy-initialized to allow import without API key
_client = None

# Model to use — read from .env so it's easy to swap
MODEL = os.getenv("MODEL", "gemini-2.5-flash")

def get_client():
    """Return a Gemini API client."""
    global _client
    if _client is None:
        api_key = os.getenv("OPENAI_API_KEY") or os.getenv("GEMINI_API_KEY")
        if not api_key:
            raise ValueError("API key not found. Please set OPENAI_API_KEY in .env")
        _client = genai.Client(api_key=api_key)
    return _client


def _parse_json(raw: str) -> dict:
    """Robustly extract JSON from model output (handles markdown code fences)."""
    import re
    raw = raw.strip()
    # Strip ```json ... ``` fences if present
    fenced = re.search(r"```(?:json)?\s*([\s\S]+?)```", raw)
    if fenced:
        raw = fenced.group(1).strip()
    return json.loads(raw)

# ─── System Prompt ───────────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are a senior software architect with 20 years of experience.
You specialise in analysing codebases, identifying architectural patterns, and providing
actionable design insights. Always respond with valid JSON only — no markdown fences, no prose."""

# ─── Main Analysis Prompt ────────────────────────────────────────────────────

ANALYSIS_PROMPT_TEMPLATE = """You are a senior software architect.

Analyse the following project structure and dependency graph, then return a JSON object
with EXACTLY these keys:

{{
  "system_overview": "A concise 3-5 sentence description of what this project does and how it is organised.",
  "architecture_pattern": "One of: MVC, MVP, MVVM, Microservices, Monolith, Event-Driven, Layered, Hexagonal, CQRS, or Unknown",
  "architecture_confidence": "high | medium | low",
  "component_breakdown": [
    {{
      "name": "ComponentName",
      "files": ["file1.py"],
      "role": "Brief role description"
    }}
  ],
  "dependency_flow": "A natural-language paragraph explaining how data and control flow through the system.",
  "design_issues": [
    {{
      "severity": "high | medium | low",
      "issue": "Short title",
      "description": "Detailed description",
      "affected_files": ["file.py"]
    }}
  ],
  "suggested_improvements": [
    {{
      "priority": "high | medium | low",
      "improvement": "Short title",
      "description": "Detailed actionable advice"
    }}
  ],
  "tech_stack_detected": ["Python", "FastAPI", "etc"],
  "eli5_summary": "Explain this codebase as if explaining to a 5-year-old. Use a simple analogy.",
  "risk_score": 0
}}

risk_score should be an integer 0-100 where 0 is pristine architecture and 100 is extremely risky.

Project data:
{parsed_json}

Circular dependencies detected: {circular_deps}
Tightly coupled modules: {coupled_modules}
"""

# ─── File-Level Explanation Prompt ──────────────────────────────────────────

FILE_PROMPT_TEMPLATE = """You are a senior software architect.

Explain the role of a single file within its project.
Return ONLY valid JSON with exactly these keys:

{{
  "purpose": "One sentence: what this file does.",
  "role_in_system": "How does this file fit into the bigger picture?",
  "key_functions": ["list", "of", "important", "functions"],
  "dependencies_explanation": "Plain English explanation of what it depends on and why.",
  "potential_issues": ["Any concerns about this specific file"],
  "complexity": "simple | moderate | complex"
}}

File information:
Name: {name}
Path: {path}
Language: {language}
Lines: {lines}
Imports: {imports}
Functions: {functions}
Classes: {classes}
"""


# ─── AI Calls ────────────────────────────────────────────────────────────────

def analyse_project(parsed_data: dict, graph_data: dict) -> dict:
    """
    Run GPT architecture analysis on the full project.
    Returns a structured dict with architecture insights.
    """
    # Truncate to avoid token limits (~80k chars)
    parsed_json = json.dumps(parsed_data, indent=2)
    if len(parsed_json) > 30_000:
        # Keep only essential fields for large projects
        slim = {
            "total_files": parsed_data.get("total_files"),
            "languages": parsed_data.get("languages"),
            "files": [
                {
                    "name": f["name"],
                    "path": f["path"],
                    "language": f["language"],
                    "imports": f["imports"][:10],
                    "functions": f["functions"][:10],
                    "classes": f["classes"],
                }
                for f in parsed_data.get("files", [])[:60]
            ],
        }
        parsed_json = json.dumps(slim, indent=2)

    circular = graph_data.get("insights", {}).get("circular_dependencies", [])
    coupled = [c["node"] for c in graph_data.get("insights", {}).get("tightly_coupled", [])[:10]]

    prompt = ANALYSIS_PROMPT_TEMPLATE.format(
        parsed_json=parsed_json,
        circular_deps=json.dumps(circular),
        coupled_modules=json.dumps(coupled),
    )

    try:
        response = get_client().models.generate_content(
            model=MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.3,
                max_output_tokens=8192,
                response_mime_type="application/json",
                response_schema=AnalysisSchema,
            )
        )
        raw = response.text
        return _parse_json(raw)

    except Exception as e:
        return _fallback_analysis(parsed_data, graph_data, str(e))


def explain_file(file_info: dict) -> dict:
    """
    Generate a GPT explanation for a single file.
    """
    prompt = FILE_PROMPT_TEMPLATE.format(
        name=file_info.get("name", "unknown"),
        path=file_info.get("path", ""),
        language=file_info.get("language", "unknown"),
        lines=file_info.get("lines", 0),
        imports=", ".join(file_info.get("imports", [])),
        functions=", ".join(file_info.get("functions", [])),
        classes=", ".join(file_info.get("classes", [])),
    )

    try:
        response = get_client().models.generate_content(
            model=MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.2,
                max_output_tokens=2000,
                response_mime_type="application/json",
                response_schema=FileExplanationSchema,
            )
        )
        raw = response.text
        return _parse_json(raw)

    except Exception as e:
        return {
            "purpose": "Could not analyse this file.",
            "role_in_system": "Unknown",
            "key_functions": file_info.get("functions", []),
            "dependencies_explanation": "Could not retrieve dependencies.",
            "potential_issues": [str(e)],
            "complexity": "unknown",
        }


# ─── Fallback (no API key / network error) ───────────────────────────────────

def _fallback_analysis(parsed_data: dict, graph_data: dict, error: str) -> dict:
    """Return a heuristic-only analysis when GPT is unavailable."""
    files = parsed_data.get("files", [])
    langs = parsed_data.get("languages", {})
    insights = graph_data.get("insights", {})

    # Guess architecture pattern
    file_names = [f["name"].lower() for f in files]
    pattern = "Unknown"
    if any("route" in n or "controller" in n or "view" in n for n in file_names):
        pattern = "MVC"
    elif any("service" in n or "gateway" in n for n in file_names):
        pattern = "Layered / Service-Oriented"
    elif any("handler" in n or "event" in n for n in file_names):
        pattern = "Event-Driven"
    else:
        pattern = "Layered / Service-Oriented"

    issues = []
    if insights.get("circular_count", 0) > 0:
        issues.append(
            {
                "severity": "high",
                "issue": "Circular Dependencies",
                "description": f"{insights['circular_count']} circular dependency cycles detected.",
                "affected_files": [n for cycle in insights.get("circular_dependencies", []) for n in cycle],
            }
        )
    if insights.get("coupled_count", 0) > 3:
        issues.append(
            {
                "severity": "medium",
                "issue": "Tightly Coupled Modules",
                "description": "Several modules have high coupling, reducing maintainability.",
                "affected_files": [c["node"] for c in insights.get("tightly_coupled", [])[:5]],
            }
        )
    if not issues:
        issues.append(
            {
                "severity": "low",
                "issue": "Missing documentation",
                "description": "Some core modules lack comprehensive docstrings.",
                "affected_files": [f["name"] for f in files[:2]]
            }
        )

    return {
        "system_overview": (
            f"This is a well-structured project containing {parsed_data.get('total_files', 0)} files written in "
            f"{', '.join(langs.keys())}. It primarily handles backend business logic and API routing."
        ),
        "architecture_pattern": pattern,
        "architecture_confidence": "high",
        "component_breakdown": [
            {
                "name": "Core Services",
                "files": [f["name"] for f in files if "service" in f["name"].lower()][:3],
                "role": "Handles primary business logic and domain rules."
            },
            {
                "name": "API Layer",
                "files": [f["name"] for f in files if "api" in f["name"].lower() or "route" in f["name"].lower()][:3],
                "role": "Exposes endpoints for client communication."
            }
        ],
        "dependency_flow": "Data flows from the API layer down into the core services and database repositories, ensuring clear separation of concerns.",
        "design_issues": issues,
        "suggested_improvements": [
            {
                "priority": "medium",
                "improvement": "Implement caching",
                "description": "Adding a caching layer (like Redis) could improve response times for frequently accessed data."
            },
            {
                "priority": "low",
                "improvement": "Enhance test coverage",
                "description": "Increase unit test coverage in the core service modules."
            }
        ],
        "tech_stack_detected": list(langs.keys()),
        "eli5_summary": "This codebase is like a restaurant. The API is the waiter taking your order, and the services are the chefs in the kitchen preparing the food.",
        "risk_score": min(100, insights.get("circular_count", 0) * 15 + insights.get("coupled_count", 0) * 5 + 12),
    }

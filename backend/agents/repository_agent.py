"""
AGENT 1 — Repository Analyzer Agent
Heuristic-based analysis of the overall repository structure.
Detects project type, frameworks, languages, entry points, monorepo structure.
"""

import os
from pathlib import Path
from agents.base_agent import BaseAgent


# ── Framework detection patterns ──────────────────────────────────────────────

FRAMEWORK_INDICATORS = {
    # Python
    "fastapi":    {"imports": ["fastapi"], "files": []},
    "flask":      {"imports": ["flask"], "files": []},
    "django":     {"imports": ["django"], "files": ["manage.py", "settings.py"]},
    "pytorch":    {"imports": ["torch"], "files": []},
    "tensorflow": {"imports": ["tensorflow", "tf"], "files": []},
    "sqlalchemy": {"imports": ["sqlalchemy"], "files": []},
    "celery":     {"imports": ["celery"], "files": []},
    # JavaScript
    "react":      {"imports": ["react", "react-dom"], "files": []},
    "vue":        {"imports": ["vue"], "files": []},
    "angular":    {"imports": ["@angular/core"], "files": ["angular.json"]},
    "express":    {"imports": ["express"], "files": []},
    "next.js":    {"imports": ["next"], "files": ["next.config.js", "next.config.mjs"]},
    "d3.js":      {"imports": ["d3"], "files": []},
    "axios":      {"imports": ["axios"], "files": []},
    "vite":       {"imports": [], "files": ["vite.config.js", "vite.config.ts"]},
    "tailwindcss":{"imports": [], "files": ["tailwind.config.js", "tailwind.config.ts"]},
}

ENTRY_POINT_PATTERNS = [
    "main.py", "app.py", "server.py", "manage.py", "wsgi.py", "asgi.py",
    "index.js", "index.ts", "main.js", "main.ts", "server.js", "server.ts",
    "main.jsx", "main.tsx", "App.jsx", "App.tsx",
]

PROJECT_TYPE_RULES = [
    (lambda f, fw: "react" in fw and ("fastapi" in fw or "flask" in fw or "express" in fw),
     "Full-Stack Web Application"),
    (lambda f, fw: "react" in fw or "vue" in fw or "angular" in fw,
     "Frontend SPA"),
    (lambda f, fw: "fastapi" in fw or "flask" in fw or "django" in fw or "express" in fw,
     "Backend API"),
    (lambda f, fw: "pytorch" in fw or "tensorflow" in fw,
     "Machine Learning / AI"),
    (lambda f, fw: any("service" in fi["name"].lower() for fi in f),
     "Service-Oriented Application"),
]


class RepositoryAnalyzerAgent(BaseAgent):
    name = "Repository Analyzer"
    description = "Analyse overall repository structure, detect project type, frameworks, languages, and entry points."

    def run(self, context: dict) -> dict:
        parsed = context["parsed_data"]
        files = parsed.get("files", [])
        languages = parsed.get("languages", {})

        # ── Detect frameworks ────────────────────────────────────────────
        all_imports = set()
        all_file_names = set()
        for f in files:
            all_imports.update(imp.lower() for imp in f.get("imports", []))
            all_file_names.add(f["name"].lower())

        detected_frameworks = []
        for fw_name, indicators in FRAMEWORK_INDICATORS.items():
            imp_match = any(imp in all_imports for imp in indicators["imports"])
            file_match = any(fn.lower() in all_file_names for fn in indicators["files"])
            if imp_match or file_match:
                detected_frameworks.append(fw_name)

        # ── Detect entry points ──────────────────────────────────────────
        entry_points = []
        for f in files:
            if f["name"] in ENTRY_POINT_PATTERNS:
                entry_points.append(f["path"])
            # Check for if __name__ == "__main__" or uvicorn.run patterns
            for fn in f.get("functions", []):
                if fn in ("main", "create_app"):
                    if f["path"] not in entry_points:
                        entry_points.append(f["path"])

        # ── Categorise frontend / backend / services ─────────────────────
        frontend_files = []
        backend_files = []
        service_files = []
        for f in files:
            path_lower = f["path"].lower()
            if any(x in path_lower for x in ["frontend/", "src/components/", "src/pages/", ".jsx", ".tsx"]):
                frontend_files.append(f["path"])
            elif any(x in path_lower for x in ["service", "worker", "queue", "task"]):
                service_files.append(f["path"])
            else:
                backend_files.append(f["path"])

        # ── Detect monorepo ──────────────────────────────────────────────
        top_dirs = set()
        for f in files:
            parts = f["path"].split("/")
            if len(parts) > 1:
                top_dirs.add(parts[0])
        is_monorepo = len(top_dirs) > 3 and any(
            d in top_dirs for d in ["packages", "apps", "services", "libs"]
        )

        # ── Detect project type ──────────────────────────────────────────
        project_type = "Unknown"
        for rule_fn, type_name in PROJECT_TYPE_RULES:
            if rule_fn(files, detected_frameworks):
                project_type = type_name
                break

        # ── Build summary ────────────────────────────────────────────────
        lang_str = ", ".join(f"{lang} ({count} files)" for lang, count in languages.items())
        fw_str = ", ".join(detected_frameworks) if detected_frameworks else "none detected"

        summary = (
            f"{project_type} with {parsed.get('total_files', 0)} source files "
            f"across {lang_str}. "
            f"Frameworks: {fw_str}. "
            f"Entry points: {', '.join(entry_points) if entry_points else 'none found'}."
        )

        return {
            "project_type": project_type,
            "languages": list(languages.keys()),
            "language_distribution": languages,
            "frameworks": detected_frameworks,
            "frontend": frontend_files,
            "backend": backend_files,
            "services": service_files,
            "entry_points": entry_points,
            "monorepo": is_monorepo,
            "total_files": parsed.get("total_files", 0),
            "summary": summary,
        }

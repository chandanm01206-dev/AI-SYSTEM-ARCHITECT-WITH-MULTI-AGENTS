"""
AGENT 4 — Security & Risk Agent
AI-powered identification of security risks, scalability issues,
architecture problems, and performance bottlenecks.
"""

import json
from pydantic import BaseModel
from agents.base_agent import BaseAgent
from ai_engine import get_client, MODEL, _parse_json
from google.genai import types


class SecurityRisk(BaseModel):
    severity: str
    issue: str
    description: str
    affected_files: list[str]
    recommendation: str

class ScalabilityRisk(BaseModel):
    severity: str
    issue: str
    description: str

class ArchIssue(BaseModel):
    severity: str
    issue: str
    description: str
    affected_files: list[str]

class Recommendation(BaseModel):
    priority: str
    title: str
    description: str
    category: str

class SecurityOutput(BaseModel):
    security_risks: list[SecurityRisk]
    scalability_risks: list[ScalabilityRisk]
    architecture_issues: list[ArchIssue]
    performance_bottlenecks: list[str]
    recommendations: list[Recommendation]
    overall_risk_score: int
    risk_summary: str


SECURITY_PROMPT = """You are a senior security architect and code reviewer.

Analyse the following project data and identify ALL risks and weaknesses.

CHECK FOR:
- Exposed secrets / API keys / credentials
- Missing authentication / authorization
- CORS misconfigurations
- Injection vulnerabilities (SQL, command, path traversal)
- Poor error handling / information disclosure
- Insecure dependencies
- Missing input validation
- Scalability bottlenecks (in-memory storage, synchronous blocking, no caching)
- God files / modules with too many responsibilities
- Weak separation of concerns
- Missing rate limiting
- Hardcoded configurations

Return JSON with EXACTLY these keys:
{{
  "security_risks": [
    {{"severity": "critical|high|medium|low", "issue": "Title", "description": "Detail", "affected_files": ["file.py"], "recommendation": "How to fix"}}
  ],
  "scalability_risks": [
    {{"severity": "high|medium|low", "issue": "Title", "description": "Detail"}}
  ],
  "architecture_issues": [
    {{"severity": "high|medium|low", "issue": "Title", "description": "Detail", "affected_files": ["file.py"]}}
  ],
  "performance_bottlenecks": ["Description of bottleneck"],
  "recommendations": [
    {{"priority": "critical|high|medium|low", "title": "Title", "description": "Actionable advice", "category": "security|scalability|architecture|performance"}}
  ],
  "overall_risk_score": 0,
  "risk_summary": "2-3 sentence summary of the project's risk posture"
}}

overall_risk_score: 0 = pristine, 100 = extremely risky.

=== REPOSITORY ANALYSIS ===
{repo_analysis}

=== DEPENDENCY ANALYSIS ===
{dep_analysis}

=== ARCHITECTURE ANALYSIS ===
{arch_analysis}

=== FILE DETAILS (with imports and functions) ===
{file_details}
"""


class SecurityRiskAgent(BaseAgent):
    name = "Security & Risk Analyzer"
    description = "AI-powered identification of security risks, scalability issues, and architecture weaknesses."

    def run(self, context: dict) -> dict:
        parsed = context["parsed_data"]
        repo_data = context.get("repository_analysis", {})
        dep_data = context.get("dependency_analysis", {})
        arch_data = context.get("architecture_analysis", {})

        file_details = []
        for f in parsed.get("files", [])[:60]:
            file_details.append({
                "name": f["name"],
                "path": f["path"],
                "language": f["language"],
                "imports": f["imports"],
                "functions": f["functions"],
                "classes": f["classes"],
                "lines": f["lines"],
            })

        prompt = SECURITY_PROMPT.format(
            repo_analysis=json.dumps(repo_data, indent=2),
            dep_analysis=json.dumps(dep_data, indent=2),
            arch_analysis=json.dumps(arch_data, indent=2),
            file_details=json.dumps(file_details, indent=2),
        )

        response = get_client().models.generate_content(
            model=MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction="You are a senior security architect. Respond with valid JSON only.",
                temperature=0.2,
                max_output_tokens=4096,
                response_mime_type="application/json",
                response_schema=SecurityOutput,
            ),
        )
        return _parse_json(response.text)

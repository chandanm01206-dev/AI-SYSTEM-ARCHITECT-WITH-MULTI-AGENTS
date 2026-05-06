"""
AGENT 3 — Architecture Reasoning Agent
AI-powered architecture pattern detection and system design analysis.
Uses Google Gemini to reason about architecture from repo + dependency data.
"""

import json
from pydantic import BaseModel
from agents.base_agent import BaseAgent
from ai_engine import get_client, MODEL, _parse_json
from google.genai import types


class ArchComponent(BaseModel):
    name: str
    files: list[str]
    responsibility: str

class CommFlow(BaseModel):
    from_component: str
    to_component: str
    mechanism: str
    description: str

class ArchitectureOutput(BaseModel):
    architecture_pattern: str
    architecture_style: str
    confidence: str
    overview: str
    components: list[ArchComponent]
    communication_flow: list[CommFlow]
    data_flow: list[str]
    reasoning: str


ARCH_PROMPT = """You are a senior software architect with 20 years of experience.

Analyse the repository structure and dependency data below. Identify the architecture pattern.

DETECT ONE OF:
- MVC / MVP / MVVM
- Monolith
- Microservices
- Layered Architecture
- Event-Driven
- Serverless
- Hexagonal / Clean Architecture
- CQRS
- Pipe-and-Filter

Return JSON with EXACTLY these keys:
{{
  "architecture_pattern": "The primary architecture pattern",
  "architecture_style": "e.g. 'Monolith with layered separation'",
  "confidence": "high | medium | low",
  "overview": "3-5 sentence description of how the system is architected",
  "components": [
    {{"name": "ComponentName", "files": ["file.py"], "responsibility": "What this component does"}}
  ],
  "communication_flow": [
    {{"from_component": "A", "to_component": "B", "mechanism": "REST API / import / event", "description": "Brief description"}}
  ],
  "data_flow": ["Step 1: User uploads...", "Step 2: Server parses..."],
  "reasoning": "Explain WHY you chose this pattern. What evidence supports it?"
}}

=== REPOSITORY ANALYSIS (Agent 1 Output) ===
{repo_analysis}

=== DEPENDENCY ANALYSIS (Agent 2 Output) ===
{dep_analysis}

=== FILE DETAILS ===
{file_details}
"""


class ArchitectureReasoningAgent(BaseAgent):
    name = "Architecture Reasoner"
    description = "AI-powered architecture pattern detection, component breakdown, and communication flow analysis."

    def run(self, context: dict) -> dict:
        parsed = context["parsed_data"]
        repo_data = context.get("repository_analysis", {})
        dep_data = context.get("dependency_analysis", {})

        # Build slim file details
        file_details = []
        for f in parsed.get("files", [])[:60]:
            file_details.append({
                "name": f["name"],
                "path": f["path"],
                "language": f["language"],
                "imports": f["imports"][:10],
                "functions": f["functions"][:10],
                "classes": f["classes"],
                "lines": f["lines"],
            })

        prompt = ARCH_PROMPT.format(
            repo_analysis=json.dumps(repo_data, indent=2),
            dep_analysis=json.dumps(dep_data, indent=2),
            file_details=json.dumps(file_details, indent=2),
        )

        response = get_client().models.generate_content(
            model=MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction="You are a senior software architect. Respond with valid JSON only.",
                temperature=0.3,
                max_output_tokens=4096,
                response_mime_type="application/json",
                response_schema=ArchitectureOutput,
            ),
        )
        return _parse_json(response.text)

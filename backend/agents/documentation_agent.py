"""
AGENT 5 — Documentation Agent
AI-powered generation of clean architecture documentation.
Consumes outputs from all previous agents.
"""

import json
from pydantic import BaseModel
from agents.base_agent import BaseAgent
from ai_engine import get_client, MODEL, _parse_json
from google.genai import types


class DocOutput(BaseModel):
    project_summary: str
    architecture_documentation: str
    onboarding_guide: str
    folder_structure_explanation: str
    developer_notes: list[str]
    eli5_summary: str


DOC_PROMPT = """You are a senior technical writer and software architect.

Generate comprehensive, beginner-friendly architecture documentation
from the following multi-agent analysis outputs.

REQUIREMENTS:
- project_summary: 3-5 sentence executive summary
- architecture_documentation: Rich markdown-style explanation of the system architecture,
  component responsibilities, and how they interact. 6-10 paragraphs.
- onboarding_guide: Step-by-step guide for a new developer joining this project.
  Include setup, key files to read first, and how to make changes.
- folder_structure_explanation: Explain each top-level directory and key files.
- developer_notes: List of 5-10 practical tips, gotchas, and important patterns.
- eli5_summary: Explain the entire system as if explaining to a 5-year-old.
  Use a fun analogy (like a restaurant, post office, etc.)

Return JSON with EXACTLY these keys:
{{
  "project_summary": "",
  "architecture_documentation": "",
  "onboarding_guide": "",
  "folder_structure_explanation": "",
  "developer_notes": [],
  "eli5_summary": ""
}}

=== REPOSITORY ANALYSIS (Agent 1) ===
{repo_analysis}

=== DEPENDENCY ANALYSIS (Agent 2) ===
{dep_analysis}

=== ARCHITECTURE ANALYSIS (Agent 3) ===
{arch_analysis}

=== SECURITY ANALYSIS (Agent 4) ===
{security_analysis}
"""


class DocumentationAgent(BaseAgent):
    name = "Documentation Generator"
    description = "AI-powered generation of clean architecture documentation, onboarding guides, and developer notes."

    def run(self, context: dict) -> dict:
        repo_data = context.get("repository_analysis", {})
        dep_data = context.get("dependency_analysis", {})
        arch_data = context.get("architecture_analysis", {})
        sec_data = context.get("security_analysis", {})

        prompt = DOC_PROMPT.format(
            repo_analysis=json.dumps(repo_data, indent=2),
            dep_analysis=json.dumps(dep_data, indent=2),
            arch_analysis=json.dumps(arch_data, indent=2),
            security_analysis=json.dumps(sec_data, indent=2),
        )

        response = get_client().models.generate_content(
            model=MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction="You are a senior technical writer. Respond with valid JSON only.",
                temperature=0.4,
                max_output_tokens=6000,
                response_mime_type="application/json",
                response_schema=DocOutput,
            ),
        )
        return _parse_json(response.text)

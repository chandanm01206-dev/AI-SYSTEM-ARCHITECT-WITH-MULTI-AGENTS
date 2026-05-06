"""
orchestrator.py — Multi-Agent Orchestrator
Runs all 5 agents sequentially, passing outputs between them,
and merges results into a final architecture report.
"""

import time
from agents.repository_agent import RepositoryAnalyzerAgent
from agents.dependency_agent import DependencyAnalysisAgent
from agents.architecture_agent import ArchitectureReasoningAgent
from agents.security_agent import SecurityRiskAgent
from agents.documentation_agent import DocumentationAgent


# Agent pipeline — order matters, each agent can see previous outputs
AGENT_PIPELINE = [
    RepositoryAnalyzerAgent(),       # Agent 1: Heuristic
    DependencyAnalysisAgent(),       # Agent 2: Heuristic
    ArchitectureReasoningAgent(),    # Agent 3: AI (Gemini)
    SecurityRiskAgent(),             # Agent 4: AI (Gemini)
    DocumentationAgent(),            # Agent 5: AI (Gemini)
]

# Maps agent name → context key for passing outputs between agents
AGENT_OUTPUT_KEYS = {
    "Repository Analyzer":      "repository_analysis",
    "Dependency Analyzer":      "dependency_analysis",
    "Architecture Reasoner":    "architecture_analysis",
    "Security & Risk Analyzer": "security_analysis",
    "Documentation Generator":  "documentation",
}


def run_pipeline(parsed_data: dict, graph_data: dict, progress_callback=None) -> dict:
    """
    Run the full 5-agent pipeline sequentially.

    Args:
        parsed_data: Output from parser.scan_project()
        graph_data:  Output from graph.graph_to_dict()
        progress_callback: Optional fn(agent_name, status, step, total)

    Returns:
        Final merged report with all agent outputs.
    """
    start = time.time()

    # Shared context — agents read from and write to this
    context = {
        "parsed_data": parsed_data,
        "graph_data": graph_data,
    }

    agent_results = []
    total = len(AGENT_PIPELINE)

    for i, agent in enumerate(AGENT_PIPELINE):
        step = i + 1
        if progress_callback:
            progress_callback(agent.name, "running", step, total)

        # Execute agent with accumulated context
        result = agent.execute(context)
        agent_results.append(result)

        # Feed successful output into context for next agents
        output_key = AGENT_OUTPUT_KEYS.get(agent.name)
        if output_key and result["status"] == "success":
            context[output_key] = result["data"]

        if progress_callback:
            progress_callback(agent.name, result["status"], step, total)

    elapsed = round(time.time() - start, 2)

    # ── Build final merged report ────────────────────────────────────────
    report = {
        "repository_analysis": context.get("repository_analysis", {}),
        "dependency_analysis": context.get("dependency_analysis", {}),
        "architecture_analysis": context.get("architecture_analysis", {}),
        "security_analysis": context.get("security_analysis", {}),
        "documentation": context.get("documentation", {}),
        "pipeline_metadata": {
            "total_elapsed_seconds": elapsed,
            "agents_run": total,
            "agents_succeeded": sum(1 for r in agent_results if r["status"] == "success"),
            "agents_failed": sum(1 for r in agent_results if r["status"] == "error"),
            "agent_details": [
                {
                    "name": r["agent"],
                    "status": r["status"],
                    "elapsed_seconds": r["elapsed_seconds"],
                    "error": r.get("error"),
                }
                for r in agent_results
            ],
        },
    }

    return report

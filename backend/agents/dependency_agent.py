"""
AGENT 2 — Dependency Analysis Agent
Analyses file/module relationships using the pre-built dependency graph.
Detects circular dependencies, tightly coupled modules, and core modules.
"""

from agents.base_agent import BaseAgent


class DependencyAnalysisAgent(BaseAgent):
    name = "Dependency Analyzer"
    description = "Analyse file/module relationships, detect circular dependencies, tightly coupled modules, and core modules."

    def run(self, context: dict) -> dict:
        parsed = context["parsed_data"]
        graph = context["graph_data"]
        files = parsed.get("files", [])
        insights = graph.get("insights", {})
        stats = graph.get("stats", {})
        nodes = graph.get("nodes", [])
        links = graph.get("links", [])

        # ── Build dependency list ────────────────────────────────────────
        dependencies = []
        for f in files:
            if f.get("imports"):
                dependencies.append({
                    "source": f["path"],
                    "imports": f["imports"],
                    "import_count": len(f["imports"]),
                })

        # ── Identify core modules (highest connectivity) ─────────────────
        hub_files = insights.get("hub_files", [])
        core_modules = []
        for hub in hub_files:
            node = next((n for n in nodes if n["id"] == hub["node"]), None)
            core_modules.append({
                "file": hub["node"],
                "label": hub.get("label", hub["node"]),
                "centrality": hub.get("centrality", 0),
                "in_degree": node["in_degree"] if node else 0,
                "out_degree": node["out_degree"] if node else 0,
                "reason": self._classify_hub(node) if node else "high connectivity",
            })

        # ── Circular dependencies ────────────────────────────────────────
        circular = insights.get("circular_dependencies", [])
        circular_formatted = []
        for cycle in circular:
            circular_formatted.append({
                "cycle": cycle,
                "length": len(cycle),
                "severity": "high" if len(cycle) <= 2 else "medium",
            })

        # ── Tightly coupled modules ──────────────────────────────────────
        coupled = insights.get("tightly_coupled", [])
        high_coupling = []
        for c in coupled:
            high_coupling.append({
                "file": c["node"],
                "label": c.get("label", c["node"]),
                "in_degree": c["in_degree"],
                "out_degree": c["out_degree"],
                "total_degree": c["total"],
                "risk": "high" if c["total"] >= 6 else "medium" if c["total"] >= 4 else "low",
            })

        # ── Isolated files ───────────────────────────────────────────────
        isolated = insights.get("isolated_files", [])

        # ── Dependency density ───────────────────────────────────────────
        num_nodes = stats.get("num_nodes", 1)
        num_edges = stats.get("num_edges", 0)
        max_edges = num_nodes * (num_nodes - 1)
        density = round(num_edges / max_edges, 4) if max_edges > 0 else 0

        # ── Build summary ────────────────────────────────────────────────
        summary_parts = []
        summary_parts.append(
            f"{num_nodes} modules with {num_edges} dependency edges "
            f"(density: {density:.2%})."
        )
        if circular:
            summary_parts.append(
                f"⚠ {len(circular)} circular dependency cycles detected — "
                f"these create tight coupling and make testing difficult."
            )
        else:
            summary_parts.append("✅ No circular dependencies detected.")

        if len(high_coupling) > 3:
            summary_parts.append(
                f"⚠ {len(high_coupling)} tightly coupled modules found — "
                f"consider introducing interfaces or dependency injection."
            )

        if isolated:
            summary_parts.append(
                f"{len(isolated)} isolated files with no dependencies "
                f"(may be unused or entry points)."
            )

        return {
            "dependencies": dependencies,
            "core_modules": core_modules,
            "circular_dependencies": circular_formatted,
            "high_coupling_modules": high_coupling,
            "isolated_files": isolated,
            "graph_stats": {
                "total_nodes": num_nodes,
                "total_edges": num_edges,
                "density": density,
                "avg_degree": stats.get("avg_degree", 0),
                "components": stats.get("num_components", 0),
            },
            "dependency_summary": " ".join(summary_parts),
        }

    @staticmethod
    def _classify_hub(node: dict) -> str:
        """Classify why a node is a hub."""
        in_d = node.get("in_degree", 0)
        out_d = node.get("out_degree", 0)
        if in_d > out_d * 2:
            return "widely depended upon (library/utility)"
        if out_d > in_d * 2:
            return "depends on many modules (orchestrator/entry point)"
        return "high bidirectional connectivity (potential god module)"

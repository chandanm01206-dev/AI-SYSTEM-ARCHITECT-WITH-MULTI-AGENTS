"""
graph.py - Dependency graph builder using NetworkX.
Nodes = files/modules; Edges = import relationships.
Includes circular dependency detection and coupling metrics.
"""

import os
import re
from pathlib import Path
from typing import Any
import networkx as nx


# ─── Graph Builder ───────────────────────────────────────────────────────────

def build_graph(parsed_data: dict) -> nx.DiGraph:
    """
    Build a directed dependency graph from parsed project data.
    Nodes are file paths. Edges represent import dependencies.
    """
    G = nx.DiGraph()
    files = parsed_data.get("files", [])

    # Index: module/file name -> canonical path
    name_index: dict[str, str] = {}
    for f in files:
        path = f["path"]
        # Register by path, stem, and base name
        G.add_node(
            path,
            label=f["name"],
            language=f["language"],
            functions=f.get("functions", []),
            classes=f.get("classes", []),
            lines=f.get("lines", 0),
            size_bytes=f.get("size_bytes", 0),
            imports=f.get("imports", []),
        )
        stem = Path(path).stem
        name_index[stem] = path
        name_index[f["name"]] = path
        name_index[path] = path

    # Build edges
    for f in files:
        src = f["path"]
        for imp in f.get("imports", []):
            target = _resolve_import(imp, src, name_index, files)
            if target and target != src and G.has_node(target):
                G.add_edge(src, target, label=imp)

    return G


def _resolve_import(imp: str, src_path: str, name_index: dict, files: list) -> str | None:
    """
    Try to resolve an import string to a known file path.
    Handles:
      - Python dotted paths:  "app.auth.utils"  -> auth/utils.py
      - Relative JS imports:  "./utils", "../db"
      - Absolute JS imports:  "react", "lodash" (external – ignored)
    """
    # Relative JS/TS import
    if imp.startswith("."):
        base_dir = os.path.dirname(src_path)
        # Strip leading ./ or ../
        rel = imp.lstrip("./").replace("/", os.sep)
        candidates = [
            os.path.join(base_dir, rel).replace("\\", "/"),
            os.path.join(base_dir, rel + ".js").replace("\\", "/"),
            os.path.join(base_dir, rel + ".jsx").replace("\\", "/"),
            os.path.join(base_dir, rel + ".ts").replace("\\", "/"),
            os.path.join(base_dir, rel + ".tsx").replace("\\", "/"),
            os.path.join(base_dir, rel, "index.js").replace("\\", "/"),
        ]
        for c in candidates:
            if c in name_index:
                return name_index[c]
        # Try just the stem
        stem = Path(rel).stem
        return name_index.get(stem)

    # Python dotted import: "app.models.user" -> try progressively shorter
    parts = imp.split(".")
    for length in range(len(parts), 0, -1):
        candidate = ".".join(parts[:length])
        if candidate in name_index:
            return name_index[candidate]
        # Try as path
        as_path = "/".join(parts[:length]) + ".py"
        if as_path in name_index:
            return name_index[as_path]

    return None


# ─── Analysis ────────────────────────────────────────────────────────────────

def detect_circular_dependencies(G: nx.DiGraph) -> list[list[str]]:
    """Return all simple cycles in the graph."""
    try:
        cycles = list(nx.simple_cycles(G))
        return cycles
    except Exception:
        return []


def detect_tightly_coupled(G: nx.DiGraph, threshold: int = 3) -> list[dict]:
    """
    Files with degree > threshold are considered tightly coupled.
    Returns a list of {node, in_degree, out_degree, total}.
    """
    coupled = []
    for node in G.nodes():
        in_d = G.in_degree(node)
        out_d = G.out_degree(node)
        total = in_d + out_d
        if total >= threshold:
            coupled.append(
                {
                    "node": node,
                    "in_degree": in_d,
                    "out_degree": out_d,
                    "total": total,
                    "label": G.nodes[node].get("label", node),
                }
            )
    return sorted(coupled, key=lambda x: x["total"], reverse=True)


def detect_hub_files(G: nx.DiGraph, top_n: int = 5) -> list[dict]:
    """Return the top N most connected nodes (hubs)."""
    if G.number_of_nodes() == 0:
        return []
    centrality = nx.degree_centrality(G)
    top = sorted(centrality.items(), key=lambda x: x[1], reverse=True)[:top_n]
    return [
        {
            "node": n,
            "label": G.nodes[n].get("label", n),
            "centrality": round(c, 4),
        }
        for n, c in top
    ]


def detect_isolated_files(G: nx.DiGraph) -> list[str]:
    """Return files with no edges (totally isolated)."""
    return [n for n in nx.isolates(G)]


def compute_stats(G: nx.DiGraph) -> dict:
    """Compute basic graph stats."""
    return {
        "num_nodes": G.number_of_nodes(),
        "num_edges": G.number_of_edges(),
        "num_components": nx.number_weakly_connected_components(G),
        "avg_degree": (
            round(sum(d for _, d in G.degree()) / G.number_of_nodes(), 2)
            if G.number_of_nodes()
            else 0
        ),
    }


# ─── Serialisation ───────────────────────────────────────────────────────────

def graph_to_dict(G: nx.DiGraph, parsed_data: dict) -> dict:
    """
    Convert NetworkX graph to a JSON-serialisable dict for the frontend D3 graph.
    Returns { nodes: [...], links: [...], insights: {...} }
    """
    cycles = detect_circular_dependencies(G)
    coupled = detect_tightly_coupled(G)
    hubs = detect_hub_files(G)
    isolated = detect_isolated_files(G)
    stats = compute_stats(G)

    # Build set of nodes involved in cycles for highlighting
    cycle_nodes: set[str] = set()
    for cycle in cycles:
        cycle_nodes.update(cycle)

    # Build set of tightly coupled node ids
    coupled_nodes: set[str] = {c["node"] for c in coupled}

    nodes = []
    for node_id, data in G.nodes(data=True):
        nodes.append(
            {
                "id": node_id,
                "label": data.get("label", node_id),
                "language": data.get("language", "unknown"),
                "functions": data.get("functions", []),
                "classes": data.get("classes", []),
                "lines": data.get("lines", 0),
                "size_bytes": data.get("size_bytes", 0),
                "imports": data.get("imports", []),
                "in_degree": G.in_degree(node_id),
                "out_degree": G.out_degree(node_id),
                "in_cycle": node_id in cycle_nodes,
                "tightly_coupled": node_id in coupled_nodes,
            }
        )

    links = []
    for src, tgt, data in G.edges(data=True):
        links.append(
            {
                "source": src,
                "target": tgt,
                "label": data.get("label", ""),
                "is_circular": (src in cycle_nodes and tgt in cycle_nodes),
            }
        )

    return {
        "nodes": nodes,
        "links": links,
        "stats": stats,
        "insights": {
            "circular_dependencies": cycles,
            "tightly_coupled": coupled,
            "hub_files": hubs,
            "isolated_files": isolated,
            "circular_count": len(cycles),
            "coupled_count": len(coupled),
        },
    }

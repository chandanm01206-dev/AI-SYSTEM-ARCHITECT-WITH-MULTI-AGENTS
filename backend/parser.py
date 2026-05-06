"""
parser.py - AST-based code parser using Tree-sitter + fallback regex
Extracts imports, functions, classes from Python and JS files.
"""

import re
import os
import ast
import json
import zipfile
import tempfile
import shutil
from pathlib import Path
from typing import Optional
from dataclasses import dataclass, field, asdict


# ─── Data Models ────────────────────────────────────────────────────────────

@dataclass
class FileInfo:
    name: str
    path: str
    language: str
    imports: list[str] = field(default_factory=list)
    functions: list[str] = field(default_factory=list)
    classes: list[str] = field(default_factory=list)
    lines: int = 0
    size_bytes: int = 0


@dataclass
class ParseResult:
    files: list[FileInfo] = field(default_factory=list)
    total_files: int = 0
    languages: dict = field(default_factory=dict)
    root_dir: str = ""


# ─── Language Matchers ───────────────────────────────────────────────────────

SUPPORTED_EXTENSIONS = {
    ".py": "python",
    ".js": "javascript",
    ".jsx": "javascript",
    ".ts": "typescript",
    ".tsx": "typescript",
    ".mjs": "javascript",
}

IGNORE_DIRS = {
    "node_modules", ".git", "__pycache__", ".next", "dist",
    "build", ".venv", "venv", "env", ".mypy_cache", "coverage",
    ".pytest_cache", "eggs", ".eggs",
}

IGNORE_FILES = {
    "package-lock.json", "yarn.lock", "*.min.js", "*.bundle.js",
}


# ─── Python Parser ───────────────────────────────────────────────────────────

def parse_python_file(filepath: str, relative_path: str) -> FileInfo:
    """Parse a Python file using the built-in AST module."""
    info = FileInfo(
        name=os.path.basename(filepath),
        path=relative_path,
        language="python",
    )

    try:
        source = Path(filepath).read_text(encoding="utf-8", errors="ignore")
        info.lines = source.count("\n") + 1
        info.size_bytes = len(source.encode("utf-8"))

        tree = ast.parse(source)

        for node in ast.walk(tree):
            # Collect imports
            if isinstance(node, ast.Import):
                for alias in node.names:
                    info.imports.append(alias.name)
            elif isinstance(node, ast.ImportFrom):
                if node.module:
                    info.imports.append(node.module)

            # Collect functions
            elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                if not isinstance(node, ast.ClassDef):  # skip class methods separately
                    info.functions.append(node.name)

            # Collect classes
            elif isinstance(node, ast.ClassDef):
                info.classes.append(node.name)

        # Deduplicate
        info.imports = sorted(set(info.imports))
        info.functions = sorted(set(info.functions))
        info.classes = sorted(set(info.classes))

    except Exception as e:
        # Fallback: regex-based extraction
        info = _parse_python_regex(filepath, relative_path)

    return info


def _parse_python_regex(filepath: str, relative_path: str) -> FileInfo:
    """Fallback regex parser for Python."""
    info = FileInfo(
        name=os.path.basename(filepath),
        path=relative_path,
        language="python",
    )
    try:
        source = Path(filepath).read_text(encoding="utf-8", errors="ignore")
        info.lines = source.count("\n") + 1
        info.size_bytes = len(source.encode("utf-8"))

        # imports
        for m in re.finditer(r"^(?:import|from)\s+([\w\.]+)", source, re.MULTILINE):
            info.imports.append(m.group(1))

        # functions
        for m in re.finditer(r"^(?:async\s+)?def\s+(\w+)", source, re.MULTILINE):
            info.functions.append(m.group(1))

        # classes
        for m in re.finditer(r"^class\s+(\w+)", source, re.MULTILINE):
            info.classes.append(m.group(1))

        info.imports = sorted(set(info.imports))
        info.functions = sorted(set(info.functions))
        info.classes = sorted(set(info.classes))
    except Exception:
        pass

    return info


# ─── JavaScript / TypeScript Parser ─────────────────────────────────────────

def parse_js_file(filepath: str, relative_path: str) -> FileInfo:
    """Parse a JS/TS file using regex-based extraction."""
    ext = Path(filepath).suffix.lower()
    lang = SUPPORTED_EXTENSIONS.get(ext, "javascript")

    info = FileInfo(
        name=os.path.basename(filepath),
        path=relative_path,
        language=lang,
    )

    try:
        source = Path(filepath).read_text(encoding="utf-8", errors="ignore")
        info.lines = source.count("\n") + 1
        info.size_bytes = len(source.encode("utf-8"))

        # ES6 imports: import X from 'y'  |  import { X } from 'y'  |  require('y')
        for m in re.finditer(
            r"""(?:import\s+.*?\s+from\s+['"](.+?)['"]|"""
            r"""require\s*\(\s*['"](.+?)['"]\s*\))""",
            source,
        ):
            dep = m.group(1) or m.group(2)
            if dep:
                info.imports.append(dep)

        # Named function declarations
        for m in re.finditer(r"(?:function\s+(\w+)|(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?(?:function|\())", source):
            fn = m.group(1) or m.group(2)
            if fn:
                info.functions.append(fn)

        # Arrow function shorthand: export const foo = () =>
        for m in re.finditer(r"(?:export\s+)?(?:const|let)\s+(\w+)\s*=\s*(?:async\s*)?\(", source):
            info.functions.append(m.group(1))

        # Class declarations
        for m in re.finditer(r"class\s+(\w+)", source):
            info.classes.append(m.group(1))

        info.imports = sorted(set(info.imports))
        info.functions = sorted(set(info.functions))
        info.classes = sorted(set(info.classes))

    except Exception:
        pass

    return info


# ─── Project Scanner ─────────────────────────────────────────────────────────

def scan_project(root_dir: str) -> ParseResult:
    """Walk a project directory and parse all supported files."""
    result = ParseResult(root_dir=root_dir)
    root = Path(root_dir)

    for dirpath, dirnames, filenames in os.walk(root):
        # Prune ignored directories in-place
        dirnames[:] = [d for d in dirnames if d not in IGNORE_DIRS]

        for filename in filenames:
            full_path = os.path.join(dirpath, filename)
            ext = Path(filename).suffix.lower()

            if ext not in SUPPORTED_EXTENSIONS:
                continue

            # Skip minified / bundled JS
            if any(filename.endswith(pat.lstrip("*")) for pat in ["min.js", "bundle.js", "chunk.js"]):
                continue

            try:
                relative = os.path.relpath(full_path, root).replace("\\", "/")
                lang = SUPPORTED_EXTENSIONS[ext]

                if lang == "python":
                    info = parse_python_file(full_path, relative)
                else:
                    info = parse_js_file(full_path, relative)

                result.files.append(info)
                result.languages[lang] = result.languages.get(lang, 0) + 1

            except Exception:
                continue

    result.total_files = len(result.files)
    return result


# ─── Zip Extractor ───────────────────────────────────────────────────────────

def extract_zip(zip_path: str, dest_dir: Optional[str] = None) -> str:
    """Extract a zip archive and return the root extraction path."""
    if dest_dir is None:
        dest_dir = tempfile.mkdtemp(prefix="arch_")

    with zipfile.ZipFile(zip_path, "r") as zf:
        zf.extractall(dest_dir)

    # If the zip contains a single top-level folder, descend into it
    entries = os.listdir(dest_dir)
    if len(entries) == 1 and os.path.isdir(os.path.join(dest_dir, entries[0])):
        return os.path.join(dest_dir, entries[0])

    return dest_dir


# ─── GitHub Repo Cloner ──────────────────────────────────────────────────────

def clone_github_repo(repo_url: str) -> str:
    """Clone a GitHub repo to a temp directory and return the path."""
    import subprocess

    # Normalise URL
    if not repo_url.startswith("http"):
        repo_url = "https://github.com/" + repo_url.lstrip("/")

    dest = tempfile.mkdtemp(prefix="arch_repo_")
    result = subprocess.run(
        ["git", "clone", "--depth", "1", repo_url, dest],
        capture_output=True,
        text=True,
        timeout=60,
    )

    if result.returncode != 0:
        shutil.rmtree(dest, ignore_errors=True)
        raise RuntimeError(f"Git clone failed: {result.stderr}")

    return dest


# ─── Serialisation ───────────────────────────────────────────────────────────

def parse_result_to_dict(result: ParseResult) -> dict:
    """Convert ParseResult to a JSON-serialisable dict."""
    return {
        "total_files": result.total_files,
        "languages": result.languages,
        "root_dir": result.root_dir,
        "files": [
            {
                "name": f.name,
                "path": f.path,
                "language": f.language,
                "imports": f.imports,
                "functions": f.functions,
                "classes": f.classes,
                "lines": f.lines,
                "size_bytes": f.size_bytes,
            }
            for f in result.files
        ],
    }

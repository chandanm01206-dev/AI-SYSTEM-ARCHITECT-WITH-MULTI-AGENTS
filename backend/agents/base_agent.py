"""
base_agent.py — Abstract base class for all agents.
Each agent has a single responsibility and returns strict JSON.
"""

import time
import json
import traceback
from abc import ABC, abstractmethod


class BaseAgent(ABC):
    """Base class for all architecture analysis agents."""

    name: str = "BaseAgent"
    description: str = ""

    @abstractmethod
    def run(self, context: dict) -> dict:
        """
        Execute the agent's analysis.

        Args:
            context: Accumulated data from previous agents.
                     Always contains 'parsed_data' and 'graph_data'.
                     May contain outputs from earlier agents.

        Returns:
            Strict JSON-serialisable dict matching the agent's output schema.
        """
        ...

    def execute(self, context: dict) -> dict:
        """Run with timing, error handling, and metadata wrapping."""
        start = time.time()
        try:
            result = self.run(context)
            elapsed = round(time.time() - start, 2)
            return {
                "agent": self.name,
                "status": "success",
                "elapsed_seconds": elapsed,
                "data": result,
            }
        except Exception as e:
            elapsed = round(time.time() - start, 2)
            return {
                "agent": self.name,
                "status": "error",
                "elapsed_seconds": elapsed,
                "error": str(e),
                "traceback": traceback.format_exc(),
                "data": {},
            }

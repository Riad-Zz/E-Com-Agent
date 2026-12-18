from dataclasses import dataclass
from pathlib import Path
import time
from typing import Any

from pydantic import BaseModel, ValidationError

from agent.logging.agent_logger import format_tool_arguments, get_agent_logger
from agent.tools.registry import DEFAULT_TOOL_REGISTRY, ToolRegistry
from apps.api.services.product_service import (
    CATEGORIES_DATA_PATH,
    PRODUCTS_DATA_PATH,
)

logger = get_agent_logger()


@dataclass(frozen=True)
class ToolExecutionResult:
    """Structured output returned after validating and executing a tool."""

    tool_name: str
    validated_args: BaseModel
    results: list[dict[str, Any]]
    duration_ms: float


def execute_tool(
    tool_name: str,
    raw_args: dict[str, Any],
    registry: ToolRegistry = DEFAULT_TOOL_REGISTRY,
    products_path: Path = PRODUCTS_DATA_PATH,
    categories_path: Path = CATEGORIES_DATA_PATH,
) -> ToolExecutionResult:
    """Validate tool arguments, execute the registered backend tool, and log metrics."""
    try:
        spec = registry.get(tool_name)
    except KeyError as exc:
        logger.error(f"[ERROR] Unregistered tool requested: {tool_name}")
        raise ValueError(str(exc)) from exc

    try:
        validated_args = spec.args_schema(**raw_args)
    except ValidationError as exc:
        logger.error(f"[ERROR] Invalid arguments for tool '{tool_name}': {exc}")
        raise ValueError(f"Invalid arguments for tool '{tool_name}'.") from exc

    arg_dict = validated_args.model_dump()
    logger.info(f"[AGENT] Selected tool: {tool_name}")
    logger.info(
        "[TOOL] Parsed keywords: %s | Detected category: %s",
        arg_dict.get("query")
        or arg_dict.get("product_name")
        or arg_dict.get("product_id_or_slug")
        or "(none)",
        arg_dict.get("category") or "(none)",
    )
    logger.info(
        "[TOOL] Applied filters:\n%s",
        format_tool_arguments(arg_dict),
    )

    start_time = time.perf_counter()
    try:
        results = spec.handler(
            validated_args,
            products_path=products_path,
            categories_path=categories_path,
        )
    except Exception as exc:
        logger.exception(f"[ERROR] Tool '{tool_name}' execution failed: {exc}")
        raise

    duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
    logger.info(f"[TOOL] Execution completed.\n       Duration: {duration_ms} ms")

    return ToolExecutionResult(
        tool_name=tool_name,
        validated_args=validated_args,
        results=results,
        duration_ms=duration_ms,
    )


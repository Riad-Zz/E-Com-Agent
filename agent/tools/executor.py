from dataclasses import dataclass
from pathlib import Path
import time
from typing import Any

from pydantic import BaseModel, ValidationError

from agent.logging.agent_logger import format_tool_arguments, get_agent_logger
from agent.tools.registry import DEFAULT_TOOL_REGISTRY, ToolRegistry
from apps.api.services import cart_service, product_service

logger = get_agent_logger()


@dataclass(frozen=True)
class ToolExecutionResult:
    """Structured output returned after validating and executing a tool."""

    tool_name: str
    validated_args: BaseModel
    results: list[dict[str, Any]]
    action_result: dict[str, Any] | None
    duration_ms: float


def execute_tool(
    tool_name: str,
    raw_args: dict[str, Any],
    registry: ToolRegistry = DEFAULT_TOOL_REGISTRY,
    products_path: Path | None = None,
    categories_path: Path | None = None,
    carts_path: Path | None = None,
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
    safe_log_args = {k: v for k, v in arg_dict.items() if k != "cart_key"}
    logger.info(f"[AGENT] Selected tool: {tool_name}.")
    if tool_name != "add_to_cart":
        logger.info(
            "[TOOL] Parsed keywords: %s | Detected category: %s",
            safe_log_args.get("query")
            or safe_log_args.get("product_name")
            or safe_log_args.get("product_id_or_slug")
            or "(none)",
            safe_log_args.get("category") or "(none)",
        )
    logger.info(
        "[TOOL] Applied filters:\n%s",
        format_tool_arguments(safe_log_args),
    )

    start_time = time.perf_counter()
    try:
        kwargs: dict[str, Any] = {
            "products_path": products_path or product_service.PRODUCTS_DATA_PATH,
            "categories_path": categories_path or product_service.CATEGORIES_DATA_PATH,
        }
        if tool_name == "add_to_cart":
            kwargs["carts_path"] = carts_path or cart_service.CARTS_DATA_PATH
        raw_output = spec.handler(validated_args, **kwargs)
    except Exception as exc:
        logger.exception(f"[ERROR] Tool '{tool_name}' execution failed: {exc}")
        raise

    duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
    logger.info(f"[TOOL] Execution completed.\n       Duration: {duration_ms} ms")

    if isinstance(raw_output, dict):
        return ToolExecutionResult(
            tool_name=tool_name,
            validated_args=validated_args,
            results=[],
            action_result=raw_output,
            duration_ms=duration_ms,
        )

    return ToolExecutionResult(
        tool_name=tool_name,
        validated_args=validated_args,
        results=raw_output,
        action_result=None,
        duration_ms=duration_ms,
    )


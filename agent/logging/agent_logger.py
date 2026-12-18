import logging
from pathlib import Path
from typing import Any

LOG_DIR = Path(__file__).resolve().parent.parent.parent / "logs"
LOG_FILE = LOG_DIR / "agent.log"


def get_agent_logger() -> logging.Logger:
    """Return the centralized terminal + persistent file logger for the AI agent."""
    logger = logging.getLogger("ecommerce_agent")
    if logger.handlers:
        return logger

    logger.setLevel(logging.INFO)
    logger.propagate = False

    LOG_DIR.mkdir(parents=True, exist_ok=True)
    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)-8s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )

    stream_handler = logging.StreamHandler()
    stream_handler.setLevel(logging.INFO)
    stream_handler.setFormatter(formatter)

    file_handler = logging.FileHandler(LOG_FILE, encoding="utf-8")
    file_handler.setLevel(logging.INFO)
    file_handler.setFormatter(formatter)

    logger.addHandler(stream_handler)
    logger.addHandler(file_handler)
    return logger


def format_tool_arguments(arguments: dict[str, Any]) -> str:
    """Format non-null tool arguments as indented key=value lines without PII."""
    lines: list[str] = []
    for key, value in arguments.items():
        if value is None:
            continue
        if isinstance(value, bool):
            formatted = "true" if value else "false"
        else:
            formatted = str(value)
        lines.append(f"       {key}={formatted}")
    return "\n".join(lines) if lines else "       (none)"


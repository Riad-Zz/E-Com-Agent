from typing import Any

__all__ = [
    "MODEL_PATH",
    "RAGService",
    "answer_question",
    "get_rag_service",
]


def __getattr__(name: str) -> Any:
    if name in __all__:
        from agent import rag

        return getattr(rag, name)
    raise AttributeError(f"module 'agent' has no attribute {name!r}")

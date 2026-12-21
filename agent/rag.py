from typing import Any

from agent.llm.model import DEFAULT_MODEL_PATH, QwenModelManager
from agent.orchestrator import AgentOrchestrator

MODEL_PATH = DEFAULT_MODEL_PATH


class RAGService:
    """Public service facade preserving startup, lazy generation, and chat contracts."""

    def __init__(
        self,
        model_path: str = MODEL_PATH,
        eager_load: bool = True,
    ) -> None:
        self.model_manager = QwenModelManager(model_path=model_path)
        self.orchestrator = AgentOrchestrator(model_manager=self.model_manager)
        if eager_load:
            self.model_manager.load()

    def answer_with_products(
        self,
        question: str,
        session_id: str | None = None,
        user_id: str | None = None,
    ) -> dict[str, Any]:
        """Answer a customer question and return structured backend product cards."""
        return self.orchestrator.handle_message(
            question,
            session_id=session_id,
            user_id=user_id,
        )

    def answer_question(self, question: str) -> str:
        """Backward-compatible helper returning only the assistant text response."""
        return str(self.answer_with_products(question)["response"])


_rag_service: RAGService | None = None


def get_rag_service() -> RAGService:
    """Return a lazily initialized singleton RAGService instance."""
    global _rag_service
    if _rag_service is None:
        _rag_service = RAGService(eager_load=False)
    return _rag_service


def answer_question(question: str) -> str:
    """Reusable entry point that answers a customer question using the shared RAGService."""
    return get_rag_service().answer_question(question)


if __name__ == "__main__":
    sample_questions = [
        "Men Running Shoes",
        "Find me keyboard",
        "Any shoe available in the platform",
        "Keyboard",
        "Winter wears",
    ]

    service = get_rag_service()
    for sample in sample_questions:
        print("\n" + "=" * 60)
        print("Customer:", sample)
        result = service.answer_with_products(sample)
        print("\nAssistant:", result["response"])
        print(
            "Products:",
            [
                f"{p['id']}: {p['name']} ({p['price']} {p['currency']}, stock={p['stock']})"
                for p in result["products"]
            ],
        )

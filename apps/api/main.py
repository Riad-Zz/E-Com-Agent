from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware

from agent.rag import RAGService
from apps.api.routes.cart import router as cart_router
from apps.api.routes.categories import router as categories_router
from apps.api.routes.products import router as products_router
from apps.api.schemas import ChatRequest, ChatResponse

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize the shared RAG service once at startup."""
    app.state.rag = None
    app.state.rag_error = None

    try:
        app.state.rag = RAGService()
    except Exception as exc:
        logger.exception("Failed to initialize RAGService during startup.")
        app.state.rag_error = str(exc)

    yield


app = FastAPI(title="E-Commerce AI API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Content-Type", "X-Admin-Key"],
)

app.include_router(products_router)
app.include_router(categories_router)
app.include_router(cart_router)


@app.get("/health")
def health_check() -> dict[str, str]:
    """Return service health status."""
    return {
        "status": "ok",
        "message": "E-commerce AI API is running",
    }


@app.post("/chat", response_model=ChatResponse)
def chat(payload: ChatRequest, request: Request) -> ChatResponse:
    """Answer a customer question using the initialized RAG service."""
    rag: RAGService | None = getattr(request.app.state, "rag", None)
    if rag is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI service is unavailable. Model initialization failed.",
        )

    try:
        result = rag.answer_with_products(
            payload.message,
            session_id=payload.session_id,
            user_id=payload.user_id,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.exception("Error while generating chat response.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate a response.",
        ) from exc

    return ChatResponse(
        response=result["response"],
        products=result["products"],
        action=result.get("action"),
    )

import os
from pathlib import Path
import threading
from typing import Any

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

from agent.logging.agent_logger import get_agent_logger

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
DEFAULT_MODEL_PATH = "models/Qwen2.5-0.5B-Instruct"
REQUIRED_QWEN_FILES = (
    "config.json",
    "model.safetensors",
    "tokenizer.json",
    "tokenizer_config.json",
)

logger = get_agent_logger()


def resolve_local_model_dir(model_path: str) -> Path:
    """Resolve and validate the local Qwen directory without downloading weights."""
    candidate = Path(model_path)
    if not candidate.is_absolute() and not candidate.exists():
        root_relative = PROJECT_ROOT / candidate
        if root_relative.exists():
            candidate = root_relative

    missing = [
        filename
        for filename in REQUIRED_QWEN_FILES
        if not (candidate / filename).is_file()
    ]
    if not candidate.is_dir() or missing:
        download_cmd = (
            ".venv\\Scripts\\python.exe scripts\\download_models.py"
            if os.name == "nt"
            else "python scripts/download_models.py"
        )
        detail = (
            f"missing files: {', '.join(missing)}"
            if candidate.is_dir() and missing
            else "directory not found"
        )
        raise FileNotFoundError(
            f"Required local Qwen model at '{candidate}' is unavailable ({detail}). "
            f"Run '{download_cmd}' before starting the API."
        )

    return candidate


class QwenModelManager:
    """Manages lazy initialization and thread-safe inference for local Qwen."""

    def __init__(self, model_path: str = DEFAULT_MODEL_PATH) -> None:
        self.model_path = model_path
        self.device = "xpu" if torch.xpu.is_available() else "cpu"
        self.tokenizer: Any = None
        self.model: Any = None
        self._load_lock = threading.Lock()
        self._inference_lock = threading.Lock()

    @property
    def is_loaded(self) -> bool:
        return self.model is not None and self.tokenizer is not None

    def load(self) -> None:
        """Load local tokenizer and model once if not already initialized."""
        if self.is_loaded:
            return
        with self._load_lock:
            if self.is_loaded:
                return
            try:
                resolved_dir = resolve_local_model_dir(self.model_path)
            except FileNotFoundError as exc:
                logger.error(f"[ERROR] {exc}")
                raise

            logger.info(
                f"[LLM] Loading local Qwen model from '{resolved_dir}' on device={self.device}."
            )
            try:
                tokenizer = AutoTokenizer.from_pretrained(
                    str(resolved_dir),
                    local_files_only=True,
                )
                model = AutoModelForCausalLM.from_pretrained(
                    str(resolved_dir),
                    local_files_only=True,
                    dtype=torch.float16 if self.device == "xpu" else torch.float32,
                )
            except Exception as exc:
                logger.exception(f"[ERROR] Failed to load local Qwen model: {exc}")
                raise RuntimeError(
                    f"Unable to load local Qwen model from '{resolved_dir}'. "
                    "Try re-downloading with 'python scripts/download_models.py --force'."
                ) from exc

            model = model.to(self.device)
            model.eval()
            self.tokenizer = tokenizer
            self.model = model
            logger.info("[LLM] Qwen model ready.")

    def generate_chat_completion(
        self,
        messages: list[dict[str, str]],
        max_new_tokens: int = 110,
    ) -> str:
        """Run thread-safe deterministic chat generation using loaded Qwen."""
        self.load()
        with self._inference_lock:
            inputs = self.tokenizer.apply_chat_template(
                messages,
                tokenize=True,
                add_generation_prompt=True,
                return_tensors="pt",
                return_dict=True,
            )
            inputs = {key: value.to(self.device) for key, value in inputs.items()}

            with torch.inference_mode():
                outputs = self.model.generate(
                    **inputs,
                    max_new_tokens=max_new_tokens,
                    do_sample=False,
                )

            if self.device == "xpu":
                torch.xpu.synchronize()

            return self.tokenizer.decode(
                outputs[0][inputs["input_ids"].shape[-1]:],
                skip_special_tokens=True,
            ).strip()


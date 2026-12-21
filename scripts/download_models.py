"""Download local Hugging Face models required by the E-Commerce AI Agent.

Usage:
    python scripts/download_models.py
    python scripts/download_models.py --force
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
from pathlib import Path
import sys

PROJECT_ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = PROJECT_ROOT / "models"


@dataclass(frozen=True)
class ModelSpec:
    """Metadata and expected local files for a required Hugging Face model."""

    key: str
    name: str
    repo_id: str
    local_dir: Path
    required_files: tuple[str, ...]
    optional_weight_alternatives: tuple[str, ...] = ()


REQUIRED_MODELS: tuple[ModelSpec, ...] = (
    ModelSpec(
        key="qwen",
        name="Qwen2.5-0.5B-Instruct (LLM)",
        repo_id="Qwen/Qwen2.5-0.5B-Instruct",
        local_dir=MODELS_DIR / "Qwen2.5-0.5B-Instruct",
        required_files=(
            "config.json",
            "generation_config.json",
            "model.safetensors",
            "tokenizer.json",
            "tokenizer_config.json",
            "vocab.json",
            "merges.txt",
        ),
    ),
    ModelSpec(
        key="minilm",
        name="all-MiniLM-L6-v2 (Sentence Embedding)",
        repo_id="sentence-transformers/all-MiniLM-L6-v2",
        local_dir=MODELS_DIR / "all-MiniLM-L6-v2",
        required_files=(
            "config.json",
            "modules.json",
            "sentence_bert_config.json",
            "tokenizer.json",
            "tokenizer_config.json",
            "vocab.txt",
            "1_Pooling/config.json",
        ),
        optional_weight_alternatives=("model.safetensors", "pytorch_model.bin"),
    ),
)


def inspect_model_dir(spec: ModelSpec) -> tuple[bool, list[str]]:
    """Return (is_ready, missing_files) for a local model directory."""
    missing: list[str] = []
    if not spec.local_dir.is_dir():
        return False, list(spec.required_files) + (
            [spec.optional_weight_alternatives[0]]
            if spec.optional_weight_alternatives
            else []
        )

    for rel_path in spec.required_files:
        if not (spec.local_dir / rel_path).is_file():
            missing.append(rel_path)

    if spec.optional_weight_alternatives:
        has_weights = any(
            (spec.local_dir / candidate).is_file()
            for candidate in spec.optional_weight_alternatives
        )
        if not has_weights:
            missing.append(" or ".join(spec.optional_weight_alternatives))

    return len(missing) == 0, missing


def download_model(spec: ModelSpec, force: bool = False) -> bool:
    """Download one model from Hugging Face if missing or when force=True."""
    is_ready, missing = inspect_model_dir(spec)
    rel_target = spec.local_dir.relative_to(PROJECT_ROOT)

    if is_ready and not force:
        print(f"[SKIP] {spec.name} is already present at '{rel_target}'.")
        return True

    try:
        from huggingface_hub import snapshot_download
    except ImportError:
        print(
            "[ERROR] Missing dependency 'huggingface_hub'. Install project "
            "dependencies first with: pip install -r requirements.txt",
            file=sys.stderr,
        )
        return False

    if not force and missing and spec.local_dir.exists():
        print(
            f"[INFO] {spec.name} at '{rel_target}' is incomplete "
            f"(missing: {', '.join(missing)}). Completing download..."
        )
    else:
        print(
            f"[DOWNLOAD] Fetching {spec.name} from Hugging Face "
            f"('{spec.repo_id}') -> '{rel_target}'..."
        )

    spec.local_dir.mkdir(parents=True, exist_ok=True)
    try:
        snapshot_download(
            repo_id=spec.repo_id,
            local_dir=str(spec.local_dir),
            force_download=force,
        )
    except Exception as exc:
        print(
            f"[ERROR] Failed to download '{spec.repo_id}': {exc}\n"
            "        Verify your internet connection, available disk space, and "
            "Hugging Face Hub access, then re-run: python scripts/download_models.py",
            file=sys.stderr,
        )
        return False

    verified, still_missing = inspect_model_dir(spec)
    if not verified:
        print(
            f"[ERROR] Download finished for '{spec.repo_id}' but expected files "
            f"are still missing at '{rel_target}': {', '.join(still_missing)}",
            file=sys.stderr,
        )
        return False

    print(f"[OK] {spec.name} is ready at '{rel_target}'.")
    return True


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Download required local Hugging Face models into models/."
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Re-download models even if required files already exist locally.",
    )
    parser.add_argument(
        "--model",
        choices=[spec.key for spec in REQUIRED_MODELS] + ["all"],
        default="all",
        help="Download a specific model ('qwen', 'minilm') or 'all' (default).",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    selected = [
        spec
        for spec in REQUIRED_MODELS
        if args.model == "all" or spec.key == args.model
    ]

    print(f"Target models directory: {MODELS_DIR}")
    all_ok = True
    for spec in selected:
        ok = download_model(spec, force=args.force)
        all_ok = all_ok and ok

    if all_ok:
        print("\nAll required models are verified and ready.")
        return 0

    print(
        "\nOne or more models could not be downloaded. See errors above.",
        file=sys.stderr,
    )
    return 1


if __name__ == "__main__":
    raise SystemExit(main())


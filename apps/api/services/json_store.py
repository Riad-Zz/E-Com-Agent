from collections.abc import Callable
import json
import os
from pathlib import Path
import tempfile
import threading
from typing import Any, TypeVar

T = TypeVar("T")

_LOCKS_GUARD = threading.Lock()
_PATH_LOCKS: dict[Path, threading.RLock] = {}


class StorageError(RuntimeError):
    """Raised when reading or writing the JSON data store fails."""


def _get_lock(path: Path) -> threading.RLock:
    resolved = path.resolve()
    with _LOCKS_GUARD:
        lock = _PATH_LOCKS.get(resolved)
        if lock is None:
            lock = threading.RLock()
            _PATH_LOCKS[resolved] = lock
        return lock


def read_json(path: Path) -> Any:
    """Read and parse a JSON file safely under a per-file lock."""
    lock = _get_lock(path)
    with lock:
        try:
            with open(path, "r", encoding="utf-8") as file:
                return json.load(file)
        except (OSError, json.JSONDecodeError) as exc:
            raise StorageError("Unable to read application data.") from exc


def _write_json_unlocked(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path: str | None = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            dir=path.parent,
            prefix=f".{path.stem}.",
            suffix=".tmp",
            delete=False,
        ) as tmp_file:
            tmp_path = tmp_file.name
            json.dump(data, tmp_file, indent=2, ensure_ascii=False)
            tmp_file.write("\n")
            tmp_file.flush()
            os.fsync(tmp_file.fileno())
        os.replace(tmp_path, path)
    except OSError as exc:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass
        raise StorageError("Unable to persist application data.") from exc


def write_json_atomic(path: Path, data: Any) -> None:
    """Atomically write JSON data to disk under a per-file lock."""
    lock = _get_lock(path)
    with lock:
        _write_json_unlocked(path, data)


def update_json_atomic(
    path: Path,
    updater: Callable[[Any], tuple[Any, T]],
) -> T:
    """Atomically read, transform, and persist a JSON file under one lock."""
    lock = _get_lock(path)
    with lock:
        try:
            with open(path, "r", encoding="utf-8") as file:
                current = json.load(file)
        except (OSError, json.JSONDecodeError) as exc:
            raise StorageError("Unable to read application data.") from exc

        updated_data, result = updater(current)
        _write_json_unlocked(path, updated_data)
        return result


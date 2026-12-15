
from huggingface_hub import snapshot_download

MODEL_ID = "sentence-transformers/all-MiniLM-L6-v2"
LOCAL_PATH = "models/all-MiniLM-L6-v2"

print("Downloading embedding model...")

snapshot_download(
    repo_id=MODEL_ID,
    local_dir=LOCAL_PATH
)

print("Embedding model downloaded!")

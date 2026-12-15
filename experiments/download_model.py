from huggingface_hub import snapshot_download

MODEL_ID = "Qwen/Qwen2.5-0.5B-Instruct"
LOCAL_PATH = "models/Qwen2.5-0.5B-Instruct"

print("Downloading model...")

snapshot_download(
    repo_id=MODEL_ID,
    local_dir=LOCAL_PATH
)

print("Model downloaded successfully!")

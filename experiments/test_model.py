
import torch
import time
from transformers import AutoTokenizer, AutoModelForCausalLM

MODEL_PATH = "models/Qwen2.5-0.5B-Instruct"

device = "xpu" if torch.xpu.is_available() else "cpu"
print("Using device:", device)

# Load tokenizer
tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH)

# Load model
model = AutoModelForCausalLM.from_pretrained(
    MODEL_PATH,
    # torch_dtype=torch.float16
    dtype=torch.float16
)

model = model.to(device)
model.eval()

print("Model loaded successfully!")

# Prepare conversation
messages = [
    {"role": "user", "content": "What is an e-commerce business?"}
]

inputs = tokenizer.apply_chat_template(
    messages,
    tokenize=True,
    add_generation_prompt=True,
    return_tensors="pt",
    return_dict=True
)

# It moves every input tensor to the GPU.
inputs = {key: value.to(device) for key, value in inputs.items()}

# Generate response
start = time.perf_counter()

# This tells PyTorch that we are only performing inference, not calculating gradients for training.
with torch.inference_mode():
    outputs = model.generate(
    **inputs,
    max_new_tokens=100,
    do_sample=False
)
# do_sample=False This uses greedy decoding: at each generation step, it selects the token with the highest predicted probability.


if device == "xpu":
    torch.xpu.synchronize()

end = time.perf_counter()


response = tokenizer.decode(
    outputs[0][inputs["input_ids"].shape[-1]:],
    skip_special_tokens=True
)

print("\nModel response:")
print(response)

print("\nInference time:", round(end - start, 3), "seconds")

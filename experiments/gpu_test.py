
import torch
import time

print("PyTorch:", torch.__version__)
print("GPU:", torch.xpu.get_device_name(0))

device = torch.device("xpu")

# Create two matrices directly on the GPU
a = torch.randn(3000, 3000, device=device)
b = torch.randn(3000, 3000, device=device)

# The device=device argument is important: it creates the tensor directly on the GPU rather than creating it on the CPU and transferring it afterward.

# Synchronize before timing Synchronization ensures that GPU operations are completed before we measure their execution time.
torch.xpu.synchronize()

# perf_counter() provides a high-resolution timer.
start = time.perf_counter() 


result = torch.matmul(a, b)

torch.xpu.synchronize()
end = time.perf_counter()

print("Result shape:", result.shape)
print("Device:", result.device)
print("Execution time:", round(end - start, 4), "seconds")

print("GPU computation successful!")

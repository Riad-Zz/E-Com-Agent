<!-- Version Check  -->

`python --version`
`pip --version`
`py -0p`

<!-- Creating and activating python environments  -->

`python -m venv .venv`
`source .venv/Scripts/activate`

<!-- Pip Installation and Upgrade  -->

`python -m pip install --upgrade pip`

<!-- Pytorch for intel gpu(XPU) :  -->

`pip3 install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/xpu`

<!-- Pytorch for Nvidia  gpu (CUDA) :  -->

`pip3 install torch torchvision --index-url https://download.pytorch.org/whl/cu128`

<!-- Testing Instalation  -->

`python -c "import torch; print('PyTorch:', torch.__version__); print('XPU available:', torch.xpu.is_available()); print('XPU devices:', torch.xpu.device_count())"`

<!-- transformers :	Loads pretrained models, tokenizers and performs inference -->
<!-- accelerate :	Helps manage model execution across hardware devices -->
<!-- safetensors	: Efficient and safer model-weight file format -->

`python -m pip install transformers accelerate safetensors`

<!-- Testing installation  -->

`python -c "import transformers, accelerate, safetensors; print('Transformers:', transformers.__version__); print('Accelerate:', accelerate.__version__)"`

# UNeed E-Commerce AI Agent

A full-stack bilingual (English / Arabic) e-commerce application combining a **Next.js 16 + TypeScript** storefront, a **FastAPI** backend with JSON persistence, and a local **Qwen2.5-0.5B-Instruct** AI shopping assistant with structured tool calling, interactive product cards, and live Add to Cart support.

## Project Overview

- **Storefront (`apps/web/`)**: Bilingual (`en` / `ar`, LTR / RTL) e-commerce web application built with Next.js App Router, React 19, Tailwind CSS v4, shadcn/ui primitives, and Zustand stores.
- **Backend API (`apps/api/`)**: FastAPI service acting as the central source of truth for the live storefront catalog (`products.json`, `categories.json`, `reviews.json`, `store_config.json`) and persistent shopping carts (`carts.json`), plus Swagger API docs and `/chat`.
- **AI Shopping Assistant (`agent/`)**: Modular Python agent using deterministic query parsing, Pydantic-validated backend tools (`search_products`, `get_product_details`), conversational small-talk handling, terminal + `logs/agent.log` observability, and local **Qwen2.5-0.5B-Instruct** inference for concise, grounded replies alongside structured product cards.

### Main Features

- Interactive floating AI shopping assistant widget inside the storefront (`ShoppingAssistantWidget`).
- Natural conversational responses for greetings, status check-ins, thanks, and farewells without unnecessary tool calls.
- Live product retrieval from `apps/api/data/products.json` via internal backend service functions (handling singular/plural tokens, price constraints, categories, stock status, and sorting).
- Structured chat product cards displaying live product image, localized name, price/currency, variant selector, stock availability, **View Product** link (`/products/[slug]`), and **Add to Cart** integrated with the storefront cart store and backend cart API.
- Persistent terminal and file logging (`logs/agent.log`) capturing agent interpretation, selected tools, validated filters, record counts, execution time, and errors.

### Technologies Used

- **Frontend**: Next.js 16, React 19, TypeScript 5.8, Tailwind CSS v4, Zustand, Vitest
- **Backend**: FastAPI, Uvicorn, Pydantic v2
- **AI & Models**: PyTorch (optional Intel XPU acceleration with automatic CPU fallback), Hugging Face `transformers`, `accelerate`, `safetensors`, `huggingface_hub`, `sentence-transformers`
- **Local Models**:
  - `Qwen/Qwen2.5-0.5B-Instruct` -> `models/Qwen2.5-0.5B-Instruct/`
  - `sentence-transformers/all-MiniLM-L6-v2` -> `models/all-MiniLM-L6-v2/` (used in offline retrieval experiments under `experiments/`)

---

## Prerequisites

- **Python**: `3.13` (developed and verified with Python `3.13.13`)
- **Node.js & npm**: Node.js `v22+` (verified with Node `v22.20.0` and npm `10.9.3`)
- **Git**: Git CLI (`2.40+`)

### Hardware & Acceleration Notes

- **Intel XPU (optional)**: If you have a compatible Intel GPU and PyTorch XPU wheels installed, `QwenModelManager` automatically detects `torch.xpu.is_available()` and loads Qwen in `float16` on `xpu`.
- **CPU Fallback**: No dedicated GPU is required. On machines without Intel XPU, the agent automatically falls back to CPU (`float32`) without any configuration changes.

---

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/Riad-Zz/E-Com-Agent.git
cd E-Com-Agent
```

### 2. Create and activate the Python virtual environment

**Windows (PowerShell):**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

**Windows (Git Bash) / Linux / macOS:**

```bash
python -m venv .venv
source .venv/Scripts/activate    # Linux/macOS: source .venv/bin/activate
```

Upgrade `pip`:

```bash
python -m pip install --upgrade pip
```

### 3. Install Python dependencies

*(Optional — for Intel Arc / XPU acceleration, install XPU PyTorch wheels first):*

```bash
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/xpu
```

Then install all required Python dependencies:

```bash
pip install -r requirements.txt
```

### 4. Install Node.js dependencies (root + storefront)

```bash
npm install
npm --prefix apps/web install
```

### 5. Download required local Hugging Face models

Model weights are excluded from Git. Download all required models into `models/` in one command:

```bash
python scripts/download_models.py
```

*(Using the project virtual environment explicitly on Windows PowerShell:)*

```powershell
.\.venv\Scripts\python.exe scripts\download_models.py
```

What this downloads:
- `Qwen/Qwen2.5-0.5B-Instruct` -> `models/Qwen2.5-0.5B-Instruct/`
- `sentence-transformers/all-MiniLM-L6-v2` -> `models/all-MiniLM-L6-v2/`

Already-present models are automatically skipped. Use `--force` to re-download, or `--model qwen` / `--model minilm` to target one model.

If you start the backend without downloading the models first, `QwenModelManager` raises a clear startup error pointing to `scripts/download_models.py` rather than silently downloading gigabytes at runtime.

### 6. Environment variables (optional)

All services run cleanly with local development defaults:

- **Frontend (`apps/web/src/lib/api-client.ts`)**:
  - `NEXT_PUBLIC_API_BASE_URL` / `API_BASE_URL` (default: `http://127.0.0.1:8000`)
  - `NEXT_PUBLIC_ADMIN_API_KEY` (default: `dev-admin`)
- **Backend (`apps/api/dependencies.py`)**:
  - `ADMIN_API_KEY` (default: `dev-admin`, checked via `X-Admin-Key` header for product create/update/delete routes)

---

## Running the Project

### Start Both Frontend & Backend Together (Recommended)

From the project root:

```bash
npm run dev
```

This uses `concurrently` to start both servers with color-coded logs:
- **Next.js storefront (`[web]`)**: `http://localhost:3000`
- **FastAPI backend (`[api]`)**: `http://127.0.0.1:8000` (via `.venv\Scripts\python.exe -m uvicorn apps.api.main:app --reload --host 127.0.0.1 --port 8000`)

Stopping `npm run dev` (`Ctrl+C`) terminates both processes (`--kill-others`).

### Run Individually

**Backend only (Windows PowerShell):**

```powershell
.\.venv\Scripts\python.exe -m uvicorn apps.api.main:app --reload --host 127.0.0.1 --port 8000
```

*(or `npm run dev:api`)*

**Frontend only:**

```bash
npm run dev:web
```

**Test the agent pipeline directly from CLI:**

```powershell
.\.venv\Scripts\python.exe -m agent.rag
```

---

## API Documentation

With FastAPI running on port `8000`, interactive Swagger UI docs are available at:

- **Swagger UI**: `http://127.0.0.1:8000/docs`

### Core Endpoints

- **Health Check** — `GET /health`

  Response:
  ```json
  {
    "status": "ok",
    "message": "E-commerce AI API is running"
  }
  ```

- **AI Shopping Chat** — `POST /chat`

  Request:
  ```json
  {
    "message": "Find me a wireless keyboard under 500 SAR."
  }
  ```

  Response:
  ```json
  {
    "response": "We have the Compact Wireless Aluminum Keyboard available for 185 SAR, with 15 units in stock.",
    "products": [
      {
        "id": "prod-21",
        "slug": "apple-wireless-magic-keyboard",
        "name": "Compact Wireless Aluminum Keyboard",
        "brand": "Apple",
        "price": 185,
        "currency": "SAR",
        "image": "products/Apple - Wireless Magic Keyboard.png",
        "stock": 15,
        "variants": [...]
      }
    ]
  }
  ```

- **Catalog & Cart Endpoints**:
  - `GET /api/products` (supports `q`, `category`, `subcategory`, `brand`, `min_price`, `max_price`, `color`, `size`, `in_stock`, `is_featured`, `is_deal`, `sort_by`, `limit`, `offset`)
  - `GET /api/products/{product_id_or_slug}`
  - `POST /api/products`, `PATCH /api/products/{product_id}`, `DELETE /api/products/{product_id}` *(protected by `X-Admin-Key`)*
  - `GET /api/products/{product_id}/reviews`, `POST /api/products/{product_id}/reviews`
  - `GET /api/categories`
  - `GET /api/store-config`
  - `GET /api/cart/{cart_key}`, `POST /api/cart/{cart_key}/items`, `PUT /api/cart/{cart_key}`, `DELETE /api/cart/{cart_key}`, `POST /api/cart/{cart_key}/merge`

---

## Testing

**Backend tests (`unittest`):**

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s apps/api/tests -v
```

**Frontend checks (from `apps/web/`):**

```bash
npm --prefix apps/web run typecheck
npm --prefix apps/web run lint
npm --prefix apps/web run test
```

---

## Project Structure

```text
E_Commerce_Agent/
├── agent/                          # Modular AI shopping assistant
│   ├── conversation.py             # Conversational small-talk / greeting handler
│   ├── rag.py                      # Public RAGService & CLI entry point
│   ├── orchestrator.py             # Agent workflow coordinator
│   ├── tools/                      # Tool registry, schemas, implementations, executor
│   ├── retrieval/                  # Query parser & backend product retriever/card serializer
│   ├── llm/                        # Local Qwen loader & grounded response generator
│   └── logging/                    # Terminal + logs/agent.log logger
├── apps/
│   ├── api/                        # FastAPI backend & temporary JSON DB
│   │   ├── main.py                 # FastAPI app, lifespan model startup, /health, /chat
│   │   ├── schemas.py              # Pydantic request/response schemas
│   │   ├── dependencies.py         # Development X-Admin-Key header guard
│   │   ├── routes/                 # products, categories/store-config, cart routers
│   │   ├── services/               # atomic json_store, product_service, cart_service
│   │   ├── data/                   # Live JSON database (32 products, 11 categories, etc.)
│   │   └── tests/                  # Backend unittest suites
│   └── web/                        # Next.js 16 + TypeScript storefront & admin dashboard
├── datasets/                       # Separate 100-product AI experiment dataset
├── docs/                           # Environment setup reference notes
├── experiments/                    # Model download, GPU check, and MiniLM RAG prototypes
├── logs/                           # Runtime logs (ignored in Git)
├── models/                         # Local Hugging Face weights (gitignored except .gitkeep)
├── scripts/
│   └── download_models.py          # Automatic Hugging Face model downloader
├── package.json                    # Root npm run dev orchestration (concurrently)
└── requirements.txt                # Python runtime dependencies
```


# FoodVerse AI — Clean UI & Security-Hardened Full Stack

FoodVerse AI is a $0-cost multimodal food intelligence web application built with FastAPI, Pydantic v2, Google Gemini API, OpenCV, Supabase/Neon Postgres, and Next.js (PWA).

## Documentation

Download the [FoodVerse AI project documentation (PDF)](docs/FoodVerse%20AI%20Project%20Documentation.pdf), or view its [Markdown source](docs/FoodVerse%20AI%20Project%20Documentation.md). It covers the application, architecture, AI provider settings, security, setup, and live project screenshot.

For everyday app instructions, see the [simple user guide](guide.md).

## UI & UX Highlights
- **Clean Light-First Design System:** Soft Alabaster (`#F9FAFB`) background, Pure White (`#FFFFFF`) cards with crisp `#E5E7EB` borders, Warm Zest Orange (`#FF5A1F`) primary actions, and Fresh Basil Green (`#10B981`) health & veg indicators.
- **Responsive Laptop & Mobile Navigation:** Fixed left sidebar on desktop/laptop (`md:pl-64`) and thumb-friendly five-item bottom navigation on mobile.
- **AI-First Controls:** One-tap prompt chips, color-coded dietary & allergen badges, skeleton loading states, optimistic UI updates, and progressive disclosure drawers.
- **Security & DPDP Controls:** Backend-only API secrets, restricted CORS, JWT verification, per-user rate limiting, PII/GPS redaction, EXIF stripping, deterministic allergen guardrails, and DPDP consent + right-to-erasure controls.

## Quick Start

### Backend (Windows / Conda)

Open a PowerShell terminal in the project folder. If the `myenv` environment does not exist yet, create it once:

```bash
conda create -n myenv python=3.12 -y
```

Then start the API:

```bash
conda activate myenv
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Keep that terminal open. The API health check is at `http://localhost:8000/health`.

### Frontend

Open a second PowerShell terminal:

```bash
cd frontend
pnpm install
pnpm dev
```

Open `http://localhost:3000`. Set `NEXT_PUBLIC_API_URL=http://localhost:8000` in `frontend\.env.local` if the frontend is configured to use a different API address. Keep database and model credentials only in `backend\.env`.

### AI provider settings

Open **AI Settings** to add your own provider key and select separate vision and chat models—no admin token is needed. Click **Find free models**, select a catalog-verified model for each role, then choose **Save for this session**. Your selections and keys remain in that browser tab's session storage and are not written to shared server settings.

Strict free-only discovery is available when a provider's catalog can verify $0 pricing. OpenRouter currently provides that evidence; direct OpenAI, Anthropic, Gemini, and xAI catalogs may show no choices. Availability and rate limits can change. When an AI task runs, the selected model and only its relevant provider key are sent to the backend for that request. Use HTTPS in production; never paste keys into public or shared browsers.

AI provider keys are not backend environment variables for this session-based flow. Keep database and service-role credentials only in `backend\.env`. Older installations may still use the optional admin-managed settings as a default when a browser session has not selected its own models.

# FoodVerse AI — Clean UI & Security-Hardened Full Stack

FoodVerse AI is a $0-cost multimodal food intelligence web application built with FastAPI, Pydantic v2, Google Gemini API, OpenCV, Supabase/Neon Postgres, and Next.js (PWA).

## UI & UX Highlights
- **Clean Light-First Design System:** Soft Alabaster (`#F9FAFB`) background, Pure White (`#FFFFFF`) cards with crisp `#E5E7EB` borders, Warm Zest Orange (`#FF5A1F`) primary actions, and Fresh Basil Green (`#10B981`) health & veg indicators.
- **Responsive Laptop & Mobile Navigation:** Fixed left sidebar on desktop/laptop (`md:pl-64`) and thumb-friendly 4-tab bottom navigation bar (`min-h-[44px]`) on mobile.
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

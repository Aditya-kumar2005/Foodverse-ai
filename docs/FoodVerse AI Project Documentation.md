# FoodVerse AI

## Project Documentation

**Multimodal food intelligence for smarter meals, safer kitchens, and less waste**

FoodVerse AI is a responsive web application for scanning meals and food labels, checking produce freshness and kitchen hygiene, organizing a pantry, and creating guided recipes. Each browser session can provide its own AI provider keys and choose separate vision and chat models without an administrator token.

**Live application:** [foodverse-ai-healthbenefit.vercel.app](https://foodverse-ai-healthbenefit.vercel.app/)

> This document describes the current project source. The public deployment was checked while preparing this guide: its homepage is live, but `/settings/ai` returned 404. The AI settings page described below is present in the workspace source and must be deployed before it is available on the public site.

---

## Contents

1. [Project at a glance](#1-project-at-a-glance)
2. [User scenarios and capabilities](#2-user-scenarios-and-capabilities)
3. [Technology and architecture](#3-technology-and-architecture)
4. [Application pages and design](#4-application-pages-and-design)
5. [AI provider settings](#5-ai-provider-settings)
6. [Security and privacy](#6-security-and-privacy)
7. [Data and API overview](#7-data-and-api-overview)
8. [Local setup](#8-local-setup)
9. [Verification and operational notes](#9-verification-and-operational-notes)
10. [Conclusion](#10-conclusion)

## Live project

The following image is a screenshot of the deployed FoodVerse AI homepage.

![FoodVerse AI live homepage](./assets/foodverse-live-homepage.png)

*Live site: [FoodVerse AI](https://foodverse-ai-healthbenefit.vercel.app/)*

## 1. Project at a glance

FoodVerse AI brings food-related scanning and kitchen planning into one responsive Progressive Web Application. A user can submit a photo or text input, receive a structured result, and use pantry contents to plan what to cook next.

The application separates the user interface from inference and data services:

- **Frontend:** Next.js App Router, React, and TypeScript.
- **Backend:** FastAPI and Pydantic schemas for API validation.
- **AI:** Configurable vision and chat provider/model targets, with provider credentials kept on the backend.
- **Persistence:** Supabase PostgreSQL when configured; some development flows can operate without persistent storage.

### Project goals

- Make meal, package-label, freshness, and hygiene information easier to inspect.
- Help users turn pantry ingredients into recipes and guided cooking steps.
- Keep provider credentials out of browser-facing code.
- Apply input validation, privacy controls, and deterministic allergen checks around AI-generated results.

## 2. User scenarios and capabilities

| Scenario | What the application supports |
| --- | --- |
| Understand a meal | Scan a meal image for estimated calories, macronutrients, and ingredient details. |
| Check food packaging | Read a label and present nutritional and allergen information. |
| Manage ingredients | Review pantry items and use them as context for recipe generation. |
| Reduce food waste | Consider pantry ingredients and expiry information when planning meals. |
| Cook step by step | Follow recipe steps in a hands-free cooking view with timers. |
| Review freshness and hygiene | Request visual produce-freshness or kitchen-surface assessments. |
| Choose AI models | Configure different provider/model combinations for vision and text-based tasks in AI Settings. |

AI-produced nutrition and freshness results are estimates, not medical advice. Allergen warnings are designed as an additional safeguard; users should always verify package labels and food preparation conditions.

## 3. Technology and architecture

### Technology stack

| Layer | Technologies | Responsibility |
| --- | --- | --- |
| Web application | Next.js 15, React 19, TypeScript, Tailwind CSS | Responsive pages, navigation, scan workflows, pantry, cooking, and AI settings. |
| API | Python, FastAPI, Pydantic v2, Uvicorn | Request validation, application routing, and provider-independent service endpoints. |
| AI integration | Google Gemini, OpenAI-compatible APIs, Anthropic Messages API | Structured responses for supported vision and chat requests. |
| Image handling | Pillow, OpenCV | Image normalization and visual input processing. |
| Persistence and authentication | Supabase PostgreSQL, JWT | Application records and protected user/admin operations. |

### High-level request flow

```mermaid
flowchart LR
    U[User] --> W[Next.js web app]
    W -->|API request| A[FastAPI]
    A --> V[Validate and sanitize input]
    V --> R{Vision or text task?}
    R -->|Image| VM[Configured vision provider/model]
    R -->|Text| CM[Configured chat provider/model]
    VM --> S[Validate structured result]
    CM --> S
    S --> G[Apply application guardrails]
    G --> D[(Supabase or development memory)]
    G --> W
    ADM[Administrator] -->|Admin token| W
    W -->|AI settings API| A
    A --> C[Encrypted provider configuration]
    C --> D
```

The frontend communicates with the backend through a centralized API client. The backend selects the configured vision target for requests containing image data and the chat target for text-only requests. Provider responses are parsed into the application's Pydantic response models before being returned.

### Backend components

- `backend/app/main.py` creates the FastAPI application and mounts the feature routers.
- `backend/app/routers/` contains scan, pantry, recipe, privacy, and AI settings endpoints.
- `backend/app/agents/` contains domain-specific orchestration for food and recipe tasks.
- `backend/app/services/llm_client.py` routes inference to configured providers and validates structured responses.
- `backend/app/services/ai_settings_store.py` stores provider configuration in memory or encrypted Supabase storage.
- `backend/app/security/` contains authentication, rate limiting, sanitization, and allergen guard logic.
- `backend/database/schema.sql` defines application tables, indexes, and row-level security policies.

### Frontend components

- `frontend/src/app/` contains the home, dashboard, scan, pantry, cook, and AI settings routes.
- `frontend/src/components/AppNav.tsx` provides responsive navigation, including the AI Settings destination.
- `frontend/src/lib/api.ts` centralizes requests to the backend and the AI settings endpoints.

## 4. Application pages and design

The interface uses a light-first visual system: a soft gray background, white cards, orange primary actions, and green status indicators. The navigation adapts to screen size, with a desktop sidebar and a compact mobile bottom bar.

| Route | Purpose |
| --- | --- |
| `/` | Product landing page and shortcuts to scanning and the dashboard. |
| `/dashboard` | Meal history and nutrition summaries. |
| `/scan` | Image and text-driven food analysis workflows. |
| `/pantry` | Pantry inventory and recipe-generation entry point. |
| `/cook/[id]` | Recipe steps and cooking controls. |
| `/settings/ai` | Session-only provider keys and vision/chat model selection. |

### AI Settings page layout

The settings page includes:

1. **Personal provider keys:** enter keys for OpenRouter, OpenAI, Anthropic, Gemini, or xAI/Grok.
2. **Vision model:** choose a model for image inputs.
3. **Chat model:** choose a model for text-only inputs.
4. **Session save and clear:** keep or remove the choices for the current browser tab session.

There is no admin unlock. Settings and keys are stored in that tab's `sessionStorage`, not in the shared server database. For each AI task, the browser sends the selected role's provider, model, and key to the backend. Model lookup sends the OpenRouter key to the backend for verification and catalog retrieval.

## 5. AI provider settings

### Supported providers

| Provider | Free model discovery |
| --- | --- |
| OpenRouter | The model list is loaded dynamically and includes only models whose catalog reports zero pricing and the required input/output and structured-response capabilities. |
| OpenAI, Anthropic, Google Gemini, xAI/Grok | Keys can be entered, but strict free-only mode does not list models unless their catalog verifies zero pricing. Their current catalogs do not provide that evidence. |

Users configure the vision and chat roles independently. The application verifies an OpenRouter key, then provides separate lists filtered by image or text input. A model is checked against the free catalog again before inference; this prevents stale or manually supplied selections from being treated as verified. Catalog pricing is not a guarantee of uptime, quota, or future availability.

### Configuration lifecycle

1. A user opens `/settings/ai` and enters their own provider key.
2. `POST /api/ai-settings/models` verifies an OpenRouter key and returns free models for the selected role.
3. The user chooses separate vision and chat models and saves them in the current tab session.
4. Image and text inference requests include the appropriate session model settings. The backend verifies the selected model against a short-lived catalog cache before making the provider request.

The session model catalog endpoint is:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/ai-settings/models` | Verify an OpenRouter key and load verified free models for a vision or chat role. |

The browser sends session settings with the `X-FoodVerse-AI-Settings` header only to AI inference endpoints. The backend validates the structure and model selection, then uses the key for that request; it does not persist or return the key. A short-lived in-memory cache stores only a hash of the OpenRouter key and the verified model list. Existing admin-managed global settings remain an optional fallback for requests without personal session settings.

### Backend settings

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL for application data. |
| `SUPABASE_KEY` | Backend-only Supabase credential; never expose it in the frontend. |

The session-based AI settings page does not require `AI_SETTINGS_ADMIN_TOKEN` or `AI_SETTINGS_ENCRYPTION_KEY`. Those variables are only for legacy admin-managed settings. Keep all backend credentials in `backend\.env`; never place them in `NEXT_PUBLIC_*` variables.

## 6. Security and privacy

The project applies several safeguards around user input, AI requests, and provider configuration:

- **Session-scoped credentials:** user-provided provider keys live in the current browser tab's session storage and are not saved to shared server storage.
- **Request-scoped use:** only the selected role's key is sent to the backend for model lookup or inference; provider responses and errors do not include key values.
- **Legacy admin settings:** existing shared server settings remain encrypted when persisted and require the backend admin token.
- **Validated API models:** request schemas restrict supported providers and reject unexpected fields.
- **Image and text handling:** the existing security components are intended to strip image metadata, sanitize prompts and outputs, and apply request limits.
- **Allergen guardrails:** deterministic checks complement model-generated food analysis; AI output should not be treated as a substitute for checking ingredient labels.
- **Privacy controls:** consent and erase-related endpoints are part of the backend API. Review the active privacy notice and deployment configuration before production use.

For production, deploy behind HTTPS and ensure reverse proxies do not log the `X-FoodVerse-AI-Settings` header. Session storage is accessible to scripts running on the page, so protect the frontend against cross-site scripting and do not use shared or public browsers for private API keys.

## 7. Data and API overview

The SQL schema includes records for profiles, consent, meal logs, pantry items, saved recipes, scan cache, and AI provider settings.

| Table | Use |
| --- | --- |
| `profiles` | User preferences, dietary settings, and consent state. |
| `consent_records` | Consent history. |
| `meal_logs` | Persisted meal and scan results. |
| `pantry_items` | User pantry inventory and expiry details. |
| `saved_recipes` | Recipes retained for later use. |
| `scan_cache` | Reuse of previously processed image results where applicable. |
| `ai_provider_settings` | Encrypted singleton provider/model configuration. |

Principal application API groups include `/api/scan`, `/api/pantry`, `/api/recipes`, `/api/privacy`, and `/api/admin/ai-settings`. In local development, the FastAPI health endpoint is available at `GET /health`; the interactive API docs are available at `/docs` when the backend is not configured for production mode.

## 8. Local setup

### Prerequisites

- Windows PowerShell
- Conda with an environment named `myenv` (Python 3.12 recommended for this setup)
- Node.js and pnpm
- A Supabase project for persistent records and settings
- Provider API credentials for live AI inference

### 1. Initialize the database

In the Supabase SQL Editor, run `backend\database\schema.sql` to create the tables and policies. Re-run or apply an appropriate migration if the database already has an earlier schema.

### 2. Configure and run the backend

Create and activate the requested Conda environment if it does not already exist:

```powershell
conda create -n myenv python=3.12 -y
conda activate myenv
```

Install the backend packages with pip and start FastAPI:

```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Create `backend\.env` for database and authentication settings. Use private backend credentials only in this ignored local environment file. Provider keys for personal AI sessions are entered in the app rather than stored in this file.

The backend health check is `http://localhost:8000/health`.

### 3. Configure and run the frontend

In a second PowerShell terminal:

```powershell
cd frontend
pnpm install
pnpm dev
```

Open `http://localhost:3000`. If the backend uses another address, set `NEXT_PUBLIC_API_URL` in `frontend\.env.local`. Do not put private provider keys or a Supabase service-role key in the frontend environment.

## 9. Verification and operational notes

After startup:

1. Open the frontend and verify the home page and navigation render.
2. Confirm the API responds at `/health`.
3. Open `/settings/ai`; no admin token is required.
4. Enter an OpenRouter key and click **Find free models** for vision and chat.
5. Select a model for each role and click **Save for this session**.
6. Test an image scan and a text-only task. Free-model availability and rate limits are controlled by OpenRouter and may change.
7. Close the tab to end that browser session and clear its AI settings.

The public deployment URL is [https://foodverse-ai-healthbenefit.vercel.app/](https://foodverse-ai-healthbenefit.vercel.app/). During preparation of this document, the homepage loaded successfully. Its `/settings/ai` route returned 404, so deploy the current frontend and backend changes before relying on AI Settings in that deployment.

## 10. Conclusion

FoodVerse AI combines food scanning, pantry workflows, cooking assistance, and configurable AI providers in one application. Its architecture keeps model integrations behind the API and applies validation and privacy controls around stored settings and user requests. The local setup and verification steps in this guide provide a starting point for development; production deployments should additionally verify provider permissions, database policies, consent behavior, and secret management.

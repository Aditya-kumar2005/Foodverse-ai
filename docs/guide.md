# FoodVerse AI: Simple User Guide

FoodVerse AI helps you check food, keep track of ingredients, and get cooking ideas. You can use the main features without changing **AI Settings**.

**Open the app:** [FoodVerse AI](https://foodverse-ai-healthbenefit.vercel.app/)

## 1. Find your way around

Use the navigation menu:

- **Home** — start page and shortcuts.
- **Smart Scan** — check a meal, food label, produce, or kitchen surface.
- **Pantry & Chef** — list ingredients and get recipe ideas.
- **Cook Mode** — follow a saved recipe one step at a time.
- **AI Settings** — optional personal provider keys and model choices for your browser session.

On a phone, the navigation is along the bottom of the screen.

## 2. Scan food or a label

1. Open **Smart Scan**.
2. Choose what you want to check:
   - **Meal Macros** for estimated calories, protein, carbohydrates, and fat.
   - **Freshness** for produce condition and storage suggestions.
   - **Hygiene** for a visual kitchen-surface check.
   - **Food Label** for label details such as sugar, sodium, and possible allergens.
3. Check the allergy buttons. Tap any allergy that applies to you; a selected button says **Avoid**.
4. Choose or take a clear photo. JPEG, PNG, and WebP images up to 5 MB are supported.
5. Select **Analyze** and wait for the result to appear below.

Read the result and any safety warning. Food and nutrition results are AI estimates, not medical advice. Always check ingredient labels yourself, especially if you have an allergy.

## 3. Log a meal without a photo

On the **Smart Scan** page, use the meal entry area:

- Type what you ate and select **Log Meal**.
- Or choose a **Quick try** suggestion to submit it immediately.
- Or select **Mic**, allow microphone access, and say what you ate. If voice input is unavailable, type instead.

## 4. Add ingredients and get a recipe

1. Open **Pantry & Chef**.
2. Type an ingredient, or tap one of the popular ingredient suggestions.
3. Enter its quantity and, if you want, its **Best before** date.
4. Select **Add to Pantry**.
5. Add any other ingredients you have.
6. Select a quick recipe suggestion or **Generate Recipe from Pantry**.
7. Review the recipe and select **Start Hands-Free Cook Mode** to begin cooking.

## 5. Follow the recipe while cooking

In **Cook Mode**:

- Read the current step on screen.
- Select **Start Timer** when a step has a timer. You can pause it.
- Select **Next Step** to continue or **Previous** to go back.

If Cook Mode says there is no saved recipe, return to **Pantry & Chef**, generate a recipe, and allow saving when prompted.

## 6. See your recent activity

Open **Home** or **Dashboard** to review today’s nutrition summary and recent saved activity.

When asked about privacy, choose:

- **Allow saving** to keep meal logs, pantry items, and recipes in your account.
- **Use without saving** if you don’t want them saved.

You can still scan food if you choose not to save. Your dashboard history may be empty when saving is off.

## Do I need AI Settings?

Usually, no. You can use **AI Settings** to choose your own vision and chat models:

1. Open **AI Settings**; no admin token is required.
2. Paste your own OpenRouter API key.
3. Under **Vision model** and **Chat model**, choose **Find free models**.
4. Choose one verified free model for each role, then select **Save for this session**.
5. Run a scan or recipe. Your choices apply to this browser tab session; use **Clear session** or close the tab to remove them.

Free-only mode lists a model only when its catalog verifies $0 pricing. OpenRouter currently provides that evidence; other providers may show no available models. Only enter your own keys in a trusted browser connection using HTTPS. Keys are kept in this tab's session storage and sent to the backend for model lookup or the AI task you run.

## If something doesn’t work

- **The photo is rejected:** use a JPEG, PNG, or WebP image smaller than 5 MB.
- **The camera doesn’t open:** allow camera access in your browser, or choose an existing photo.
- **The microphone doesn’t work:** allow microphone access or type the meal.
- **A scan or recipe returns an error:** try again later. If it keeps happening, the app administrator may need to check the backend or AI provider setup.

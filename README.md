# Smart Tourism Planner for Sikkim and Himachal Pradesh

**Live site:** https://ai-driven-smart-tourism-recommendat.vercel.app (the first request can take about a minute while the free server wakes up)

## Run it locally

Backend (Python 3.10+), in one terminal:

```sh
cd backend
pip install -r requirements.txt
python app.py
```

Frontend (Node.js), in another terminal:

```sh
npm install
npm run dev
```

The frontend calls `http://localhost:5000`. Set `VITE_API_URL` to use another address.

The chatbot needs an API key from [Google Gemini](https://aistudio.google.com/apikey) or [Groq](https://console.groq.com/keys). Copy `.env.example` to `.env`, add one key and restart the backend. The first start downloads a small embedding model (about 90 MB); without it, the chatbot uses keyword search only.

## How the trip planner works

`POST /plan-trip` builds a day-by-day plan for Sikkim (from Gangtok) or Himachal Pradesh (from Manali). No place, price or opening time is made up by an LLM:

1. **Data:** `backend/data/sikkim.json` and `himachal.json` hold places, hours, fees, permits, roads and prices. Each value is marked `published` (with sources) or `estimate`.
2. **Search:** `backend/trip_planner.py` finds feasible stops for each day, then uses beam search to choose overnight bases and stops that suit the travel style and budget.
3. **Check:** `check_plan` re-verifies the finished plan (hours, closed days, permits, driving limits, totals). A plan that fails is never returned.

To add a state, write the same two data files for it (`<state>.json` and `<state>_guide.json`) and add it to `REGIONS` in `trip_planner.py` and `DESTINATIONS` in `src/lib/tripPlannerAPI.ts`.

Himachal's "published" values were read from search summaries of the linked pages, not from the pages themselves. Many of its driving times, hours and prices are our own estimates.

## How the chatbot works

`POST /chat` answers questions with retrieval-augmented generation (RAG) and tool calling:

1. **Knowledge base:** `backend/knowledge.py` turns the planner's data and the `backend/data/*_guide.json` files into short passages with sources.
2. **Search:** BM25 keyword search and MiniLM embeddings, merged with reciprocal rank fusion.
3. **Answer:** `backend/chatbot.py` gives the LLM the best passages. It can search again or call the trip planner.
4. **Sources:** the backend turns the passage numbers the LLM cites into links and drops numbers that don't exist. The prompt tells it to say "I don't know" when the passages don't answer the question.

### Search results

`python evals/evaluate.py` on 78 questions and 102 passages:

| Search | hit@1 | hit@3 | hit@5 | MRR |
|---|---|---|---|---|
| Keyword | 0.85 | 0.96 | 0.99 | 0.90 |
| Vector | 0.86 | 0.97 | 1.00 | 0.92 |
| Hybrid | 0.91 | 0.99 | 1.00 | 0.95 |

The questions were written by the same author as the passages, so expect lower scores on real users' questions. `python evals/evaluate.py --answers` scores the LLM's answers too.

## How the crowd predictor works

It compares each month with an average month, using visitor numbers for 2025 and 2026 as reported in the news (`backend/data/*_visitors.json`, with sources). Sikkim also uses a state report for the months the news leaves out. Weekends and holidays count as 15% busier.

- **Check:** the 2025 pattern, scaled for growth, predicts the months reported for 2026 with an average error of about 5% in both areas. For Kullu this leaves out July.
- **Himachal Pradesh:** only Kullu district (Manali, Solang, Naggar, Rohtang and Kasol). July to September 2025 is left out because floods kept visitors away. February, March and August to December are partly worked out from totals. We found no complete monthly numbers for Kangra (Dharamshala), Spiti or Shimla. The tourism department publishes a table for every district, but its site refused our downloads.
- **Limits:** the numbers cover a whole state or district, so every open place gets the same level on a date. No daily numbers are published, so the 15% and the limits between Low, Medium and High are our own choices. For Sikkim, July to October are the least certain: July to September 2025 is split from a yearly total, and October mixes a year with damaged roads with an older long-term average.

It used to be a machine learning model trained on `correct_2022.csv` to `correct_2025.csv`. That data looks generated: `python evals/check_crowd_data.py` shows that a model barely beats a constant guess (0.507 against 0.502), and that the place and month don't matter in it.

## Putting it online

The website runs on Vercel and the backend on [Render](https://render.com), which reads `render.yaml`.

1. In Render, choose **New > Blueprint**, pick this repository and enter your Gemini key when asked.
2. When it's live, open `https://<your-service>.onrender.com/health`. It should show `{"status":"ok"}`.
3. In the Vercel project settings, add the environment variable `VITE_API_URL` with the address from step 2, without `/health`. Then redeploy.

A free server sleeps after 15 quiet minutes and can take about a minute to wake up. The website wakes it as soon as someone opens a page.

The chat allows 8 questions a minute and 60 a day for each visitor, and 300 a day in total. Set `CHAT_DAILY_LIMIT` on Render to change the total.

## Tests

`pip install -r requirements-dev.txt && python -m pytest` in `backend`, and `npm test` for the frontend.

---

# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)

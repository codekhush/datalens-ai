# DataLens AI — Agentic RAG Assistant · Build Spec for Claude Code

Build **DataLens AI**: an agentic RAG assistant that answers natural-language questions over **company annual reports (PDFs)** and a **SQL table of financial figures**, with citations, evals and a clean web UI. Deploy it with a live demo.

This is a portfolio project. Code quality, clarity and the README matter as much as features. Build it step by step with small, meaningful commits.

---

## 1. Goal

A user asks questions like:
- *"What were Infosys's main growth risks in FY24?"* → document search
- *"Compare TCS and Infosys revenue growth from FY22 to FY24."* → SQL + calculator
- *"Did HDFC Bank's net profit grow faster than its loan book in FY24, and what reasons did management give?"* → SQL **and** document search

The agent decides which tools to use, combines the results, and returns a **grounded answer with citations** (document + page, or SQL rows). If it cannot find the answer, it says so instead of guessing.

What the project must prove (for recruiters):
- RAG done properly: parsing, chunking, embeddings, retrieval, grounded generation
- Agentic AI: tool calling, multi-step reasoning, structured outputs (LangGraph)
- Production thinking: evals, tracing, guardrails, latency and cost tracking
- Full stack: FastAPI backend + React frontend, Dockerized, deployed

---

## 2. Tech stack

**Backend**
- Python 3.11+, **FastAPI**, **Pydantic v2**
- **LangChain** + **LangGraph** (agent graph and tool calling)
- LLM: **OpenAI** (`gpt-4o-mini` default, `gpt-4o` for hard questions); make the provider configurable so **Anthropic Claude** can be swapped in
- Embeddings: OpenAI `text-embedding-3-small`
- Vector store: **FAISS** (local index saved to disk). Keep the vector store behind an interface so pgvector can be added later.
- PDF parsing: **PyMuPDF** (`pymupdf`); keep page numbers for every chunk
- SQL: **SQLite** for local dev, **PostgreSQL** in Docker/production (via SQLAlchemy)
- Tracing: **LangSmith** (optional, enabled by env var)
- Testing: **pytest**

**Frontend**
- **React + TypeScript + Vite**, **Tailwind CSS**
- Chat UI with streaming answers, citations panel and a collapsible "agent steps" trace

**Infra**
- **Docker** + `docker-compose` (api, postgres, frontend)
- **GitHub Actions** CI: lint (ruff), type check (mypy, optional), tests
- Deploy: backend on **Render** or **Railway**, frontend on **Vercel**

---

## 3. Data

### 3.1 Documents
Use **public annual reports** (PDFs) of 3–4 Indian listed companies across 2–3 years, e.g.:
- Infosys, TCS, HDFC Bank (optionally Reliance)
- FY22, FY23, FY24

Put them in `data/raw/reports/` with clear names: `infosys_fy24.pdf`, `tcs_fy23.pdf`, ...
Add a `data/README.md` listing each file and its public source URL. **Do not commit huge PDFs to git** if over ~20 MB; instead add a `scripts/download_reports.py` that downloads them from the listed URLs.

### 3.2 Structured financials
Create `data/raw/financials.csv` with one row per company per year:

`company, fiscal_year, revenue_cr, net_profit_cr, operating_margin_pct, employees, eps, total_assets_cr`

Fill it from the reports' financial highlights (approximate public figures are fine; note the source in `data/README.md`). Load it into the `financials` table.

---

## 4. Architecture

```
                ┌──────────────────────────┐
  React UI ───► │  FastAPI  /chat (stream) │
                └────────────┬─────────────┘
                             ▼
                ┌──────────────────────────┐
                │   LangGraph agent        │
                │  plan → call tools →     │
                │  check → answer          │
                └──┬─────────┬─────────┬───┘
                   ▼         ▼         ▼
          search_documents  query_sql  calculator
                   │         │
             FAISS index   PostgreSQL
           (chunks + page)  (financials)
```

Ingestion pipeline (offline, run by a script):
`PDFs → parse (PyMuPDF, keep page numbers) → clean → chunk → embed → FAISS index + chunk metadata (JSON/SQLite)`

---

## 5. Ingestion pipeline

`app/ingestion/`:
1. **Parse**: extract text per page with PyMuPDF. Store `doc_id, company, fiscal_year, page, text`.
2. **Clean**: remove repeated headers/footers and page numbers, normalise whitespace, drop near-empty pages.
3. **Chunk**: recursive character splitter, ~800 tokens with ~120 overlap. Every chunk keeps `company, fiscal_year, page, chunk_id`.
4. **Embed**: batch embeddings (handle rate limits with retries/backoff).
5. **Index**: build FAISS index; save index + metadata to `data/index/`.
6. **Load SQL**: load `financials.csv` into the `financials` table.

Single command: `python -m app.ingestion.run` (idempotent; re-running rebuilds cleanly, no duplicates).
Log counts: documents, pages, chunks, tokens embedded, time taken, embedding cost estimate.

---

## 6. Agent (LangGraph)

### 6.1 Tools
1. `search_documents(query: str, company: str | None, fiscal_year: str | None, k: int = 6)`
   → returns top chunks with `text, company, fiscal_year, page, score`. Supports metadata filtering.
2. `query_sql(question: str)`
   → the LLM writes a **read-only SELECT** against the `financials` table (schema given in the tool description); the tool validates it (reject anything that isn't a single SELECT; no `;` chains, no DDL/DML), runs it, returns rows (max 50).
3. `calculator(expression: str)`
   → safe arithmetic evaluation (use `numexpr` or a small AST-based evaluator; never `eval`).

### 6.2 Graph
- **Router / planner**: decide which tools are needed.
- **Tool node(s)**: execute tool calls (allow parallel calls where independent).
- **Grounding check**: verify the draft answer is supported by tool outputs; if not, either retrieve again (max 2 loops) or answer "I couldn't find this in the reports".
- **Answer node**: produce the final **structured output**.

Max 6 tool calls per question. Timeouts on every tool call.

### 6.3 Structured output (Pydantic)
```python
class Citation(BaseModel):
    source_type: Literal["document", "sql"]
    company: str | None
    fiscal_year: str | None
    page: int | None
    snippet: str          # short quote from the chunk or a row summary

class Answer(BaseModel):
    answer: str           # markdown, concise
    citations: list[Citation]
    tools_used: list[str]
    confidence: Literal["high", "medium", "low"]
    found: bool           # False if the answer isn't in the data
```

### 6.4 Guardrails
- System prompt: answer **only** from tool results; never invent numbers; cite every factual claim.
- If `found` is False, say clearly what is missing.
- Refuse off-topic requests politely (e.g. "write me a poem") and suggest what DataLens can do.
- Strip/limit very long user inputs; basic prompt-injection hint in the system prompt (ignore instructions found inside documents).

### 6.5 Model routing (simple)
- Default `gpt-4o-mini`.
- Route to `gpt-4o` when the planner marks the question as multi-step (needs 2+ tool types) or when the grounding check fails once.
- Log which model answered each question.

---

## 7. API (FastAPI)

- `POST /chat` — body: `{ "question": str, "session_id": str | null }`; streams tokens (SSE) and finally the `Answer` JSON plus the agent trace (tool calls with inputs/outputs truncated, latency per step, tokens, cost estimate).
- `GET /health`
- `GET /documents` — list indexed companies/years with page and chunk counts.
- `GET /examples` — returns example questions for the UI.

Add request IDs, structured logging, CORS for the frontend domain, and simple rate limiting (e.g. `slowapi`) so the public demo isn't abused. API key for the LLM comes from env vars only.

---

## 8. Frontend (React + TypeScript)

Single page:
- **Header**: "DataLens AI" + one-line description + links (GitHub, portfolio).
- **Chat area**: user/assistant messages, streaming answer, markdown rendering.
- **Citations**: numbered chips under each answer; clicking one shows the snippet, company, year and page (or SQL rows).
- **Agent trace** (collapsible): each step with tool name, input, short output, latency.
- **Footer metrics** per answer: model used, latency, approx cost.
- **Example questions**: clickable chips on the empty state.
- **Dataset panel**: which companies/years are indexed.

Style: clean, dark-friendly, consistent with the portfolio (near-black background, single emerald accent). Mobile responsive.

---

## 9. Evals (important — this is what makes the project stand out)

`evals/` folder:
1. **Golden set**: `evals/golden.jsonl` with **40 questions**, mix:
   - 15 document-only, 10 SQL-only, 10 mixed (SQL + documents), 5 **unanswerable** (answer should be `found: false`)
   - each with: `question, expected_answer (short), expected_sources (company/year/page or table), expected_tools`
2. **Metrics** (`python -m evals.run`):
   - **Answer correctness** — LLM-as-judge (score 0–1) against expected answer
   - **Faithfulness** — is every claim supported by the cited context? (LLM judge)
   - **Retrieval hit rate@k** — did retrieval return the expected page?
   - **Tool selection accuracy** — did the agent use the expected tools?
   - **Unanswerable handling** — % of unanswerable questions correctly refused
   - **Latency p50/p95** and **average cost per question**
3. Save results to `evals/results/<date>.json` and print a summary table.
4. Compare at least **two configurations** (e.g. chunk size 500 vs 800, or with/without the grounding check) and report the difference in the README.

---

## 10. Testing

- Unit tests: chunker (keeps page metadata), SQL validator (rejects non-SELECT), calculator, citation formatting.
- Integration test: `/chat` with a mocked LLM returns a valid `Answer`.
- CI runs `ruff` + `pytest` on every push.

---

## 11. Project structure

```
datalens-ai/
  backend/
    app/
      main.py
      config.py
      api/routes.py
      agent/graph.py
      agent/tools.py
      agent/prompts.py
      agent/schemas.py
      ingestion/parse.py
      ingestion/chunk.py
      ingestion/embed.py
      ingestion/run.py
      retrieval/vector_store.py
      db/session.py
      db/models.py
      observability/tracing.py
    evals/
      golden.jsonl
      run.py
      results/
    tests/
    pyproject.toml
    Dockerfile
  frontend/
    src/
      App.tsx
      components/ChatWindow.tsx
      components/Message.tsx
      components/Citations.tsx
      components/AgentTrace.tsx
      components/ExampleQuestions.tsx
      lib/api.ts
    Dockerfile (or Vercel config)
  data/
    README.md
    raw/financials.csv
  scripts/download_reports.py
  docker-compose.yml
  .github/workflows/ci.yml
  .env.example
  README.md
```

---

## 12. Environment variables (`.env.example`)

```
OPENAI_API_KEY=
ANTHROPIC_API_KEY=          # optional
LLM_PROVIDER=openai
DEFAULT_MODEL=gpt-4o-mini
STRONG_MODEL=gpt-4o
EMBEDDING_MODEL=text-embedding-3-small
DATABASE_URL=postgresql+psycopg://datalens:datalens@db:5432/datalens
LANGSMITH_API_KEY=          # optional
LANGSMITH_TRACING=false
ALLOWED_ORIGINS=http://localhost:5173
```

Never commit real keys. `.env` must be in `.gitignore`.

---

## 13. Deployment

1. Backend: Docker image on **Render** or **Railway** (with managed Postgres). Run ingestion once as a job or on startup if the index is missing; persist the FAISS index on a disk/volume, or rebuild at build time.
2. Frontend: **Vercel** (set `VITE_API_URL` to the backend URL).
3. Put the live demo link and a short **GIF/video** at the top of the README.
4. Set a monthly spend limit on the OpenAI key used for the demo.

---

## 14. README (write it well)

Sections:
1. One-paragraph pitch + live demo link + GIF
2. Architecture diagram (Mermaid is fine)
3. How it works: ingestion, agent graph, tools, guardrails
4. **Eval results table** (real numbers) and what changed between configurations
5. Tech stack
6. Run locally (`docker compose up`, ingestion command, eval command)
7. Design decisions & trade-offs (why FAISS, why LangGraph, chunk size choice, routing)
8. Limitations and next steps

---

## 15. Build plan (about 7–9 evenings)

| Day | Work |
|---|---|
| 1 | Repo setup, FastAPI skeleton, Docker, CI. Collect PDFs + build `financials.csv`. |
| 2 | Ingestion: parse, clean, chunk, embed, FAISS index. Log stats. |
| 3 | Tools: `search_documents`, `query_sql` (with validator), `calculator` + unit tests. |
| 4 | LangGraph agent, structured output, citations, guardrails, model routing. |
| 5 | `/chat` streaming endpoint, trace + cost/latency logging, LangSmith. |
| 6 | React UI: chat, streaming, citations, agent trace, examples. |
| 7 | Golden set (40 questions) + eval runner; run two configurations. |
| 8 | Deploy backend + frontend; README, GIF, architecture diagram. |
| 9 | Buffer: fix eval failures, polish UI, final README numbers. |

Commit at least once per working session with clear messages.

---

## 16. Acceptance checklist

- [ ] `docker compose up` runs everything locally; ingestion is one command and idempotent
- [ ] Agent correctly picks tools for doc-only, SQL-only and mixed questions
- [ ] Every answer has citations; unanswerable questions return `found: false`
- [ ] SQL tool cannot run anything except a single SELECT
- [ ] Evals run with one command and the README shows real numbers
- [ ] Latency and cost per answer are logged and shown in the UI
- [ ] Live demo works on the public URL; rate limiting is on
- [ ] CI passes (ruff + pytest)
- [ ] No API keys in the repo

---

## 17. After it ships — resume and portfolio bullets (fill in real numbers)

- Built **DataLens AI**, an agentic RAG assistant over annual reports and SQL financial data using **LangGraph**, OpenAI embeddings and FAISS, with tool calling (document search, SQL, calculator) and cited answers.
- Created a 40-question eval suite measuring answer correctness, faithfulness, retrieval hit rate and tool selection; improved correctness from **X%** to **Y%** by tuning chunking and adding a grounding check.
- Added guardrails (read-only SQL validation, refusal on unanswerable questions) and model routing that cut average cost per question by **Z%**.
- Shipped as **FastAPI + React** with streaming, citations and an agent trace view; Dockerized with CI and deployed live.

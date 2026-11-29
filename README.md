# ReverseTree

ReverseTree is a local learning app that builds a **reverse tree** for a topic: problem at the root, components below, primitives at the leaves. You climb with the same loop on every node — **Read**, **Revise**, **Reuse** — and an understanding bar tracks mastery, not page views.

Apache Cassandra ships as the curated reference tree. Other topics can be generated when an OpenRouter API key is configured.

## Prerequisites

- Node.js 20+ (ESM; project uses Vite 7, React 19, Express 5)
- npm
- Optional: [OpenRouter](https://openrouter.ai/) API key for generated topics, lessons, analogies, and freeform grading

## Quickstart

```sh
cp .env.example .env
npm install
npm test
npm run dev
```

Then open the Vite URL printed in the terminal (default `http://127.0.0.1:5173`).

**Verify**

1. Home loads with the Cassandra curated card.
2. Open Cassandra → tree → a leaf (for example Consistent hashing) → complete a Read check.
3. `GET /api/health` on the API port returns `{ "ok": true, "llm": false }` when no key is set.

Without `OPENROUTER_API_KEY`, curated Cassandra still works. Generation endpoints return **503**.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Concurrent Vite client + Express API (`tsx watch`) |
| `npm run build` | Typecheck client and server, then Vite production build |
| `npm start` | Serve API and `dist/` from one process (`0.0.0.0:$PORT`) |
| `npm test` | Vitest (`src/`, `shared/`, `server/`) |
| `npm run preview` | Vite preview of `dist/` only (API not included) |

## Configuration

Copy `.env.example` to `.env`. Never commit `.env`.

| Variable | Required | Default | Description |
| --- | :---: | --- | --- |
| `OPENROUTER_API_KEY` | No | empty | Enables LLM outline, lesson, analogy, and grade |
| `LLM_MODEL` | No | `openrouter/auto` | OpenRouter model id |
| `PORT` | No | `8787` | API listen port; bind address is `0.0.0.0` |
| `OPENROUTER_REFERER` | No | unset | Optional OpenRouter `HTTP-Referer` header |

Dev proxy: Vite forwards `/api` → `http://127.0.0.1:8787` (see `vite.config.ts`).

## How learning works

1. **Framing / diagnostic** — set known topics and baseline for a tree.
2. **Tree** — root → branches → leaves. `HAS_COMPONENT` edges draw structure; `REQUIRES_PRIMITIVE` edges gate unlocks.
3. **Read** — lesson + checkpoint. Marks the primitive as read.
4. **Revise** — spaced recall (intervals **1 / 3 / 7 / 14 / 30** days after successes). Due items collect under **Revise**.
5. **Reuse** — apply the idea (lab or freeform). Pass threshold: reuse score **≥ 0.7**.

A node counts as done when it is skipped, or when Read and at least one successful recall are recorded. Full mastery also needs Reuse ≥ 0.7. Progress is stored by `primitiveKey` so the same idea can transfer across topics.

## API

Base URL in production: same origin as the app. In development: Vite proxy or `http://127.0.0.1:8787`.

Mutating `/api/*` routes (non-GET) are rate-limited to **20 requests per IP per 60 seconds**. Exceeding the limit returns **429** with `Retry-After`.

| Method | Path | Body (summary) | Success | Common errors |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | — | `{ ok, llm }` | — |
| `POST` | `/api/topics` | `{ topic }` | `TopicTree` JSON | 400 validation, 429, 503 no LLM |
| `POST` | `/api/topics/:id/nodes/:nodeId` | `{ tree, knownTopics? }` | Node lesson | 400 (incl. tree id mismatch), 429, 503 |
| `POST` | `/api/analogy` | `{ topic, concept, knownTopics }` | Analogy payload | 400, 429, 503 |
| `POST` | `/api/grade` | `{ task, answer }` | Grade payload | 400, 429, 503 |

JSON bodies are capped at **256kb**. Generation failures that fail schema validation may retry once server-side, then return an error with details when available.

## Persistence

Browser `localStorage` only — no accounts or server-side user store.

| Key | Contents |
| --- | --- |
| `reversetree.profile.v1` | Known topics, text size, contrast, representation preference |
| `reversetree.topics.v1` | Generated trees and per-topic meta |
| `reversetree.primitives.v1` | Cross-topic mastery by `primitiveKey` |

Legacy `reversetree.cassandra.v1` migrates once on load.

## Layout

| Path | Role |
| --- | --- |
| `shared/` | Zod contracts and DAG validation shared by client and server |
| `src/` | React UI, mastery/progress domain, labs, local stores |
| `src/topics/cassandra.ts` | Curated Cassandra `TopicTree` |
| `server/` | Express app, OpenRouter client, prompts, rate limit |
| `server/prompts/` | Outline, lesson, analogy, and grade prompt builders |

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Generation buttons fail with 503 | Set `OPENROUTER_API_KEY` in `.env` and restart `npm run dev` |
| Client calls hang or 502 on `/api` | API not running; ensure concurrent `npm run dev` or start `npm run dev:server` |
| 429 Too many requests | Wait for the window (60s) or slow generation retries |
| Progress missing after browser clear | Expected — data lives only in `localStorage` |
| `npm test` fails after pull | Run `npm install`; tests need no API key |

## License

See [LICENSE](./LICENSE).

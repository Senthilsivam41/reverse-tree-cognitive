# ReverseTree

Learn any topic by climbing a reverse tree: start from the problem it solves, break it into components, then into primitives. Every node uses the same loop — **Read**, **Revise**, **Reuse** — and the progress bar measures understanding, not page visits.

The curated catalog includes Apache Cassandra and a guided [Liquid Clustering walkthrough](docs/liquid-clustering-learning-kit.md). You can generate other topics through the API.

## Run locally

```sh
cp .env.example .env
# optional: set OPENROUTER_API_KEY for topic generation
npm install
npm test
npm run dev
```

- Client: Vite on the usual local port, proxying `/api` to the server.
- Server: Express on `0.0.0.0:$PORT` (default `8787`).
- Production: `npm run build && npm start` serves `dist` from the same process.

Both curated topics work without `OPENROUTER_API_KEY`. Generation endpoints return `503` when the key is absent.

From Home or Explore, choose **Open Liquid Clustering**. Ask a seeded question or pick a topic directly, then use its Read check, Recall flashcards, and Reuse exercise. The brain display gives those stages 30, 30, and 40 points respectively. The file counts come from an illustrative fixture.

## Persistence

Browser `localStorage` only, no accounts:

| Key | Contents |
| --- | --- |
| `reversetree.profile.v1` | Known topics, text size, contrast, representation |
| `reversetree.topics.v1` | Generated trees, per-topic meta |
| `reversetree.primitives.v1` | Cross-topic mastery by `primitiveKey` |
| `reversetree.liquid-clustering.v1` | Liquid Clustering activity evidence and explored routes |

Legacy `reversetree.cassandra.v1` is migrated once on load.

## Architecture

- `shared/` — Zod contracts and DAG validation used by client and server.
- `src/topics/cassandra.ts` — curated TopicTree with lessons, recall, and reuse.
- `src/domain/mastery.ts` — read / revise / reuse math, spaced intervals, decay.
- `src/labs/registry.tsx` — sandboxes and diagrams keyed by `primitiveKey`.
- `server/` — OpenRouter-backed outline, lesson, analogy, and grade endpoints.

`HAS_COMPONENT` draws the tree. `REQUIRES_PRIMITIVE` gates unlocking. A node is done when it is skipped or when Read and at least one successful recall are recorded. Mastery also needs Reuse ≥ 0.7.

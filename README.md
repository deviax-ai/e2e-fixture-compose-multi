# compose-multi

docker-compose multi-service stack: web + worker + Postgres + Redis.
Phase 2 wildcard fixture for [Deviax](https://github.com/deviax-ai/aura_deploy)
— exercises the **complexity=multi-service** axis.

## Layout

```
docker-compose.yml
web/       # Express HTTP server, enqueues jobs to Redis
worker/    # background worker, pops Redis jobs, writes to Postgres
```

## Run locally

```sh
docker compose up --build
# web → http://localhost:3000
# POST /jobs {body:"..."} enqueues; worker prints "processed"
```

## What this fixture asks of the pipeline

The compose file describes 4 services. The pipeline is expected to:

1. Detect `docker-compose.yml`.
2. Decompose into separate k8s workloads:
   - `web` → Deployment + Service + Ingress
   - `worker` → Deployment (no Service — no inbound)
   - `postgres` → managed Postgres dep card (or in-cluster StatefulSet)
   - `redis` → managed Redis dep card (or in-cluster Deployment)
3. Wire DATABASE_URL + REDIS_URL via Secret across web + worker.

## Seeded vibe-problems

| File | Line | What's wrong |
|---|---|---|
| `docker-compose.yml` | 13 | `SESSION_SECRET` literal in compose env block |
| `web/server.js` | 7 | Same `SESSION_SECRET` literal as fallback |

## License

MIT.

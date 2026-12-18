# Rouge

Personal colour-science application (monorepo).

## Structure

```
apps/web              Next.js + TypeScript + Prisma
services/vision       Python 3.12 + FastAPI + MediaPipe
packages/shared-types Shared TypeScript types
docs                  Project documentation
```

## Prerequisites

- Node.js 20+
- Docker + Docker Compose
- Python 3.12 (for local vision development)

## Quick start

1. Copy environment files:

```bash
cp .env.example .env
cp .env.example apps/web/.env
```

2. Start PostgreSQL + vision:

```bash
docker compose up -d --build
```

3. Install JS deps and push schema:

```bash
npm install
npm run db:generate
npm run db:push
```

4. Start Next.js:

```bash
npm run dev:web
```

5. Open [http://localhost:3000/upload](http://localhost:3000/upload), upload a face photo, run face → colour → profile, then open **visualization**.

6. Add owned makeup at [http://localhost:3000/products](http://localhost:3000/products) (manual CIELAB + `measurementMethod`), rate shades, then explore `/analysis` and `/analysis/models`.

See `docs/products-and-ratings.md` and `docs/product-seed-template.json`.

## Vision service (local)

```bash
cd services/vision
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
bash scripts/download_face_landmarker.sh
uvicorn app.main:app --reload --port 8000
```

Endpoints:

- `GET /health`
- `POST /analyze/face` (multipart: `photoId` + `file`)
- `GET /analyses/{photo_id}`
- `POST /analyze/colour` (multipart: `photoId` + `file`; requires prior face analysis)
- `GET /colours/{photo_id}`
- `POST /analyze/profile` (form: `photoId`; requires prior colour analysis)
- `GET /profiles/{photo_id}`
- `GET /feature-registry`
- `POST /analyze/product-skin` (skin Lab + product Labs → deltas)
- `POST /analyze/correlations`
- `POST /analyze/predict` (Model 0 / 1 / 2)

## Tests

```bash
npm run test:web
npm run typecheck

cd services/vision && source .venv/bin/activate && pytest
```

## Out of scope so far

Warm/cool or seasonal classification, scraped catalogues, authentication, and
custom ML beyond MediaPipe + the simple rating baselines are not implemented.

Colour measurements are numerical CIELAB / LCh only — see `docs/colour-science.md`.
Personal product prediction is exploratory; small-n correlations are not “proven.”


# FuelEU Maritime — Compliance Dashboard

A full-stack compliance platform implementing the **FuelEU Maritime Regulation (EU) 2023/1805**, covering route management, GHG intensity comparison, compliance balance banking (Article 20), and fleet pooling (Article 21).

---

## What Changed In This Upgrade

This version intentionally moves away from the typical student dashboard look and reframes the product as a **FuelEU Compliance Command Center**:

- Routes tab redesigned into a fleet triage board with route detail and baseline confirmation
- Compare tab upgraded into a benchmark intelligence workspace with ranking + interpretation
- Banking tab now behaves like a ledger control room instead of a single-form demo
- Pooling tab redesigned as a pool builder with preview, validation and before/after allocation results
- Frontend keeps the hexagonal split while making the workflows feel closer to an internal operator tool

> Important: the current backend wiring still uses in-memory repositories by default. For final submission quality, replace that adapter with a real PostgreSQL persistence layer before claiming backend completeness.

---

## Architecture Overview

This project follows **Hexagonal Architecture** (Ports & Adapters / Clean Architecture).

```
┌─────────────────────────────────────────────────────────┐
│                        CORE                             │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   domain/   │  │ application/ │  │    ports/    │  │
│  │  entities   │←─│  use-cases   │──│  interfaces  │  │
│  │  formulas   │  │  services    │  │  (contracts) │  │
│  └─────────────┘  └──────────────┘  └──────────────┘  │
│              No framework dependencies                  │
└──────────────────────────┬──────────────────────────────┘
                           │ depends on ports (inversion)
┌──────────────────────────▼──────────────────────────────┐
│                      ADAPTERS                           │
│  ┌─────────────────────┐  ┌────────────────────────┐   │
│  │   Inbound (HTTP)    │  │  Outbound (Postgres /  │   │
│  │   Express routers   │  │   InMemory repos)      │   │
│  └─────────────────────┘  └────────────────────────┘   │
│                      INFRASTRUCTURE                     │
│           Express app factory · DB migrations           │
└─────────────────────────────────────────────────────────┘
```

**Key principle:** `core/` has zero dependencies on Express, React, or any external library. All framework coupling lives in `adapters/` and `infrastructure/`.

---

## Project Structure

```
fueleu/
├── backend/
│   └── src/
│       ├── core/
│       │   ├── domain/        # entities.ts, formulas.ts
│       │   ├── application/   # RouteService, ComplianceService, BankingService, PoolingService
│       │   └── ports/         # Repository & service interfaces
│       ├── adapters/
│       │   ├── inbound/http/  # Express route handlers
│       │   └── outbound/postgres/ # InMemory + Postgres repos
│       ├── infrastructure/
│       │   ├── db/            # seed-data.ts, migrations
│       │   └── server/        # app.ts (DI wiring)
│       └── __tests__/         # formulas.test.ts, api.test.ts
│
├── frontend/
│   └── src/
│       ├── core/
│       │   ├── domain/        # entities.ts (pure TS)
│       │   ├── application/   # usecases.ts (pure functions)
│       │   └── ports/         # IRoutePort, ICompliancePort, etc.
│       ├── adapters/
│       │   ├── infrastructure/# HttpAdapters.ts
│       │   └── ui/components/ # RoutesTab, CompareTab, BankingTab, PoolingTab
│       └── shared/            # components.tsx (Button, Card, Badge, etc.)
│
├── AGENT_WORKFLOW.md
├── README.md
└── REFLECTION.md
```

---

## Core Formulas

Based on **EU Regulation 2023/1805, Annex IV**:

```
Target GHG Intensity (2025) = 89.3368 gCO₂e/MJ
  (2% below the reference value of 91.16 gCO₂e/MJ)

Energy in Scope (MJ) = fuelConsumption (t) × 41,000 MJ/t

Compliance Balance (CB) = (Target − Actual GHG Intensity) × Energy in Scope
  Positive CB → Surplus (compliant)
  Negative CB → Deficit (non-compliant)

% Difference = ((comparison / baseline) − 1) × 100
```

---

## Setup & Run

### Prerequisites
- Node.js ≥ 18
- npm ≥ 9

### Backend

```bash
cd backend
npm install
npm run dev          # starts on http://localhost:3001
```

### Frontend

```bash
cd frontend
npm install
npm run dev          # starts on http://localhost:5173
```

The frontend proxies `/api/*` to `http://localhost:3001` via Vite config.

### Environment Variables

Backend `.env` (optional, uses in-memory by default):
```env
PORT=3001
DATABASE_URL=postgresql://user:pass@localhost:5432/fueleu
```

---

## Running Tests

### Backend

```bash
cd backend
npm test
# Runs: src/__tests__/formulas.test.ts + api.test.ts
```

Test coverage includes:
- All domain formula functions
- CB computation for all 5 seed routes
- All HTTP endpoints via Supertest
- Edge cases: negative CB banking, over-apply, invalid pool

### Frontend

```bash
cd frontend
npm test
# Runs: src/__tests__/domain.test.ts
```

---

## API Reference

### Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/routes` | List all routes |
| `POST` | `/routes/:id/baseline` | Set route as baseline |
| `GET` | `/routes/comparison` | Baseline vs all others |

### Compliance

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/compliance/cb?shipId=&year=` | Compute & store CB |
| `GET` | `/compliance/adjusted-cb?shipId=&year=` | CB + banked amounts |

### Banking (Article 20)

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| `GET` | `/banking/records?shipId=&year=` | — | Get bank entries |
| `POST` | `/banking/bank` | `{shipId, year}` | Bank positive CB |
| `POST` | `/banking/apply` | `{shipId, year, amount}` | Apply banked surplus |

### Pooling (Article 21)

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| `POST` | `/pools` | `{year, memberShipIds[]}` | Create compliance pool |

---

## Sample Requests

```bash
# Get all routes
curl http://localhost:3001/routes

# Compute CB for R001 in 2024
curl "http://localhost:3001/compliance/cb?shipId=R001&year=2024"
# Response: { "data": { "shipId": "R001", "year": 2024, "cbValue": -171066400, "isCompliant": false } }

# Bank surplus from R002
curl -X POST http://localhost:3001/banking/bank \
  -H "Content-Type: application/json" \
  -d '{"shipId":"R002","year":2024}'

# Create a pool
curl -X POST http://localhost:3001/pools \
  -H "Content-Type: application/json" \
  -d '{"year":2024,"memberShipIds":["R002","R001","R003"]}'
```

---

## Seed Data

| Route | Vessel | Fuel | Year | GHG (gCO₂e/MJ) | Compliant |
|-------|--------|------|------|-----------------|-----------|
| R001 | Container | HFO | 2024 | 91.0 | ❌ (baseline) |
| R002 | BulkCarrier | LNG | 2024 | 88.0 | ✅ |
| R003 | Tanker | MGO | 2024 | 93.5 | ❌ |
| R004 | RoRo | HFO | 2025 | 89.2 | ✅ |
| R005 | Container | LNG | 2025 | 90.5 | ❌ |

# DataPack

Dynamic data pipeline platform — admin definuje API endpointy na FE, externí systémy posílají data přes token, uživatelé si je vyzvedávají podle variant.

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript 5 (strict)
- **UI**: Mantine 8 + Tailwind CSS 4, dark industrial theme
- **State**: Zustand 5 — store volá API, žádné mocky
- **DB**: better-sqlite3 — jeden soubor `data.db`, JSON dokumenty, filtrování přes `json_extract()`
- **Icons**: @tabler/icons-react
- **Graph**: @xyflow/react

## Příkazy

```bash
npm run dev          # dev server (auto-vytvoří DB + seed při prvním startu)
npm run build        # production build
npm run lint         # ESLint
npm run db:reset     # smaže DB a restartuje dev (čistý seed)
```

## Struktura projektu

```
src/
├── app/
│   ├── api/
│   │   ├── ingest/[token]/    # POST = uložit data, GET = health check
│   │   ├── workflows/         # CRUD workflows
│   │   ├── workflows/[id]/data/  # GET = filtrovat data, POST = generovat
│   │   ├── data/[id]/consume/ # POST = lock (60min) nebo destroy
│   │   └── users/             # GET = seznam uživatelů
│   ├── admin/                 # Admin stránky (dataflow, scheduler, access)
│   └── user/                  # User stránky (dashboard, execute)
├── components/                # MainLayout, DashboardTiles
├── lib/
│   └── db.ts                  # SQLite singleton, auto-init schema + seed
├── store/
│   └── store.ts               # Zustand store s async API voláními
└── theme/
    └── theme.ts               # Mantine theme config
```

## Klíčové koncepty

### Tok dat

1. **Admin** vytvoří workflow na FE → dostane token + ingest endpoint
2. **Externí systém** pošle `POST /api/ingest/{token}` s libovolným JSON payloadem → uloží se do DB
3. **User** zadá hodnoty variant → systém páruje přes `json_extract()` na uložených datech

### DB schéma (SQLite, auto-init v `db.ts`)

- `users` — id, name, email, role, status
- `workflows` — id, name, token (unique), config (JSON blob s inputs/outputs/tags/trigger)
- `data_items` — id, workflow_id, data (JSON blob), locked_until

Config workflow je jeden JSON sloupec — žádné relační tabulky pro inputs/tags/outputs.

### Filtrování dat

`GET /api/workflows/{id}/data?key=value&key2=value2` — query params se mapují na `json_extract(data, '$.key') = 'value'`. Parametr `_unlocked=1` vrací jen nezamčené záznamy.

## Konvence

- Path alias: `@/*` → `./src/*`
- Všechny stránky jsou `'use client'`
- API routes používají Next.js Route Handlers (app router)
- CSS třídy: `.industrial-panel`, `.industrial-panel-active`, `.industrial-panel-hover`, `.mono-text`
- Monospace fonty: JetBrains Mono, Space Grotesk
- Accent barva: `#00add0` (cyan)
- Jazyk UI: čeština (labels, descriptions), kód v angličtině

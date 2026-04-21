# Earthquake Alert App

## Overview

A real-time seismic monitoring dashboard that fetches live earthquake data from USGS, shows user location, provides severity-based alerts, and uses AI to analyze seismic patterns.

## Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Express 5 (API server)
- **Data Source**: USGS Earthquake API (live, no DB needed)
- **AI**: OpenAI via Replit AI Integrations (for seismic analysis)
- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **API codegen**: Orval (from OpenAPI spec in `lib/api-spec/openapi.yaml`)
- **Build**: esbuild (API server), Vite (frontend)

## Artifacts

- `artifacts/earthquake-alert` — React frontend (serves at `/`)
- `artifacts/api-server` — Express API (serves at `/api`)

## Key Features

- Live USGS earthquake feed with filtering (magnitude, time period)
- User geolocation detection for nearby alerts
- SVG world map with plotted earthquake epicenters
- Severity-coded alerts: RED (M7+), ORANGE (M6+), YELLOW (M5+), GREEN (<M5)
- Tsunami warning detection and prominence
- AI-powered seismic pattern analysis using OpenAI
- Statistics charts (events per day, peak magnitude) using Recharts

## Pages

- `/` — Dashboard (live feed, stats, alerts, AI CTA)
- `/map` — SVG world map view
- `/alerts` — Alert history sorted by severity
- `/analysis` — AI analysis with configurable parameters
- `/stats` — Charts and statistics

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec

## Environment Variables

- `AI_INTEGRATIONS_OPENAI_BASE_URL` — Replit AI proxy URL (auto-set)
- `AI_INTEGRATIONS_OPENAI_API_KEY` — Replit AI key (auto-set)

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
- Push notifications (Web Notifications API + Service Worker) triggered when a quake matches user's magnitude/distance thresholds
- In-app alert banner (fixed top, red, auto-dismisses in 30s) for matching earthquakes
- Settings page (`/settings`): magnitude threshold (M3-M6), distance threshold (50/100/200km), notification/sound/vibration toggles, alert history (last 20), notification permission request
- Alert preferences stored in localStorage via `AlertPreferencesContext` — shared across all components
- Smart dedup: each earthquake ID only triggers one notification (seen IDs stored in localStorage)
- `public/sw.js` service worker handles notification click → opens map or emergency contacts
- Interactive Leaflet world map with react-leaflet (dark CARTO tiles, color-coded CircleMarkers, zoom/pan, popups)
- World Map / Nearby Map toggle — nearby mode filters to 100km radius, draws Circle overlay, shows danger banner for M5+ within 50km
- Severity-coded alerts: RED (M7+), ORANGE (M6+), YELLOW (M5+), GREEN (<M5)
- Tsunami warning detection and prominence
- AI-powered seismic pattern analysis using OpenAI (responses in user's selected language)
- Statistics charts (events per day, peak magnitude) using Recharts
- Full i18n system with 10 languages (en, es, fr, ar, zh, pt, ru, ja, de, hi), localStorage persistence, RTL support
- 🔦 Flashlight/Torch button using Web Torch API (device camera torch)
- Emergency Contacts manager with localStorage storage, call buttons, and alert integration
- Firebase Realtime Database chat system:
  - User registration (name + email, no password, stored in localStorage + RTDB)
  - Online/offline presence tracking via `onDisconnect` + serverTimestamp
  - Real-time 1:1 messaging with sorted room IDs (`${userId}_${userId}`)
  - Typing indicators with 2-second debounce
  - GPS location sharing with haversine distance + bearing calculation
  - Location messages with "View on map" link

## Pages

- `/` — Dashboard (live feed, stats, alerts, AI CTA, flashlight button)
- `/map` — SVG world map view
- `/alerts` — Alert history sorted by severity
- `/analysis` — AI analysis with configurable parameters (responds in selected language)
- `/stats` — Charts and statistics
- `/emergency` — Emergency Contacts manager with call/call-all functionality
- `/morse` — Morse Chat: DOT/DASH input, real-time code+translation display, torch flashing, quick messages (SOS/HELP/YES/NO), message history, code chart
- `/chat` — User list with online/offline indicators; click any user to open chat room
- `/chat/:userId` — 1:1 chat room with real-time messages, typing indicator, location sharing

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec

## Environment Variables

- `AI_INTEGRATIONS_OPENAI_BASE_URL` — Replit AI proxy URL (auto-set)
- `AI_INTEGRATIONS_OPENAI_API_KEY` — Replit AI key (auto-set)
- `VITE_FIREBASE_API_KEY` — Firebase project API key (shared env)
- `VITE_FIREBASE_AUTH_DOMAIN` — Firebase auth domain (shared env)
- `VITE_FIREBASE_DATABASE_URL` — Firebase Realtime Database URL (shared env)
- `VITE_FIREBASE_PROJECT_ID` — Firebase project ID: quake-watcher (shared env)
- `VITE_FIREBASE_STORAGE_BUCKET` — Firebase storage bucket (shared env)
- `VITE_FIREBASE_MESSAGING_SENDER_ID` — Firebase messaging sender ID (shared env)
- `VITE_FIREBASE_APP_ID` — Firebase app ID (shared env)

# Sill

A gentle pause before the feed. Sill steps in when you open Instagram, YouTube or TikTok,
shows a small ink-wash scene for ~10 seconds, and lets you change your mind without shame.

## Layout

| Path | What |
| --- | --- |
| `packages/core` | Threshold and Wave rules; local event store. No network. |
| `packages/scenes` | Scene catalog and picker (time of day, season, rotation). |
| `packages/ui` | Threshold screen and living scenes (React), shared by the apps. |
| `apps/web` | Web app (Vite + React + TypeScript). |
| `apps/extension` | Browser extension, Manifest V3: the Threshold before Instagram, YouTube and TikTok. |
| `apps/api` | FastAPI: serves scene packs. Never receives anything about a person. |
| `content` | Scenes and small worlds as data. |

## Principles

- Everything about urges, feeds and habits stays on the device. No accounts, no trackers.
- "I changed my mind" is always one tap away.
- Less, not zero. No streaks, no shame.

## Develop

```sh
pnpm install
pnpm test          # TypeScript packages
pnpm dev           # web app on http://localhost:5173/?feed=instagram
cd apps/api && uv sync && uv run pytest
```

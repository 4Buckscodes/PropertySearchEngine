# Deployment Guide

## Web Application (`apps/web` → Vercel)
- **Framework Preset**: Next.js
- **Root Directory**: `apps/web`
- **Install Command**: `npm install`
- **Build Command**: `npm run build`
- **Environment Variables**: Copy keys from `.env.example` into Vercel Project Settings.

## Database (Neon PostgreSQL)
1. Create a Neon project and copy pooled (`DATABASE_URL`) and direct (`DATABASE_URL_UNPOOLED`) connection strings.
2. Run Drizzle migrations: `npm run db:migrate`.

## Background Worker (`apps/worker`)
- Deploy `apps/worker/src/jobs/search-pipeline.ts` behind Inngest or Trigger.dev so multi-source searches execute asynchronously with retries and dead-letter handling.

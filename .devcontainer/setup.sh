#!/usr/bin/env bash
# Runs once when the Codespace is created: install, create tables, load content.
set -euo pipefail

[ -f .env ] || cp .env.example .env

corepack enable
corepack install
pnpm install

# Wait for PostgreSQL
for i in $(seq 1 30); do
  node -e "const {Client}=require('pg');const c=new Client({connectionString:process.env.DATABASE_URL||'postgresql://lingo:lingo@localhost:5432/lingo'});c.connect().then(()=>c.end()).then(()=>process.exit(0)).catch(()=>process.exit(1))" && break
  echo "Waiting for database … ($i)"; sleep 2
done

# Download free word lists (needs internet; the app also works without them)
pnpm content:import || echo "Import skipped – only content/lessons.csv is loaded."

pnpm db:setup

# Booksing Server

A Node.js and TypeScript API server using Express and PostgreSQL.

## Requirements

- Node.js 20 or later
- PostgreSQL

## Setup (Git Bash)

```bash
npm install
cp .env.example .env
```

Update `DATABASE_URL` in `.env` to match your PostgreSQL database, then start
the development server:

```bash
npm run dev
```

The server listens on port `3000` by default. Available checks:

- `GET /health` — API liveness
- `GET /health/db` — PostgreSQL connectivity

## Production build

```bash
npm run build
npm start
```

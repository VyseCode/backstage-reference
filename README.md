# Backstage Reference

A fictional, local-first internal developer portal inspired by Spotify Backstage. It includes a searchable software catalog, component metadata and ownership, a dependency graph, TechDocs metadata, API definitions, scorecards, safe template previews, and a recent activity feed.

## Run locally

Requirements: Node.js 22+ and a local MongoDB server.

```bash
npm install
cp .env.example .env.local
npm run seed
npm run dev
```

Open [http://127.0.0.1:4047](http://127.0.0.1:4047). The default connection is `mongodb://127.0.0.1:27017/backstage_ref`.

The seed script uses only upserts and is safe to run repeatedly. It does not delete or reset collections. Set `MONGODB_URI` to use another local MongoDB URI.

## Developer workflows

- Search, filter, and browse components, APIs, owners, tags, and lifecycles.
- Register a service and edit its owner, description, lifecycle, system, tags, and dependency references.
- Inspect component relationships and navigate the dependency graph.
- Read and edit per-entity TechDocs text and API definition metadata.
- Review example scorecard checks and the activity timeline.
- Preview a fixed software-template preset and optionally add its metadata to the local catalog.

## Scaffolder safety

Template previews are illustrative and deterministic. The app does not execute template tasks, shell commands, generated code, or user-provided text. It does not write scaffold files, create repositories, deploy services, or connect to external systems. The optional “Create local catalog entry” action writes only a catalog record to the configured MongoDB database.

This is a fictional demo with no authentication. Keep it bound to loopback and use synthetic information only.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run seed
npm run smoke
```

`npm run smoke` expects the app at `127.0.0.1:4047` and Google Chrome at `/usr/bin/google-chrome` (override with `CHROME_BIN`). It creates isolated temporary records, verifies persistence across reloads, then removes only those smoke-test records.

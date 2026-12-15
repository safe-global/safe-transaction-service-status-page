# Safe Transaction Service Status Page

![license](https://img.shields.io/github/license/safe-global/safe-transaction-service-status-page)

[![Github actions](https://github.com/safe-global/safe-transaction-service-status-page/actions/workflows/node.yml/badge.svg)](https://github.com/safe-global/safe-transaction-service-status-page/actions/workflows/node.yml)

Show indexing status for Safe Transaction Services.
![image](https://github.com/safe-global/safe-transaction-service-status-page/assets/6909403/0c0a4f6f-961e-4107-bd1d-50f6742866b6)

## Requirements

- Node.js 24 (see `.nvmrc`)
- pnpm 10, enabled with `corepack enable` (the version is pinned in `package.json`)

New package versions are only installed after they are 7 days old (`minimumReleaseAge` in `pnpm-workspace.yaml`).

## Install

```bash
pnpm install
```

## Available Scripts

### `pnpm dev`

Runs the app in development mode on [http://localhost:5173](http://localhost:5173).

### `pnpm test`

Runs the tests once. Use `pnpm test:watch` for watch mode and `pnpm test:coverage` for a coverage report.

### `pnpm lint` and `pnpm format`

Run ESLint and Prettier.

### `pnpm build`

Type checks and builds the app for production to the `build` folder. `pnpm preview` serves that build locally.

<div align="center">

<img src="public/icon-192.png" alt="DataClear icon" width="80">

# DataClear

**Clear data. Clear decisions.**  
A private CSV quality desk for analysts, students and everyday spreadsheet users.

</div>

**[Open the live demo](https://dataclear-zeta.vercel.app/)**

## Preview

![Desktop example audit using synthetic records](docs/02-audit.png)

*Actual desktop workspace using synthetic records.*

| Mobile audit | Empty workspace |
| --- | --- |
| <img src="docs/03-mobile.png" alt="Mobile sample audit" width="320"> | ![Empty workspace](docs/01-overview.png) |

## What it solves

A spreadsheet export may look fine yet contain inconsistent quoting, incomplete rows, duplicates or mixed types. DataClear reads a UTF-8 file or pasted table entirely inside the browser, checks these common problems, and produces a value-free report. Unlike sharing a sample of the original spreadsheet, the anonymous JSON and Markdown exports describe only counts and positions.

## Who it is for

| Audience | What to do with DataClear |
| --- | --- |
| Data analysts | Review raw exports before downstream reporting and identify common structural problems. |
| Students and educators | Practice dataset inspection with the fictional sample, understand mixed types, and spot malformed records. |
| Spreadsheet users and operations teams | Check shared CSV or TSV exports and hand off issue counts and positions without exposing source values or labels. |

## Try a complete audit

1. Open the live demo and click **Try sample data**, or choose a local UTF-8 CSV/TSV file.
2. Select the delimiter/header setting if needed and run the audit.
3. Inspect duplicate rows, missing cells, width mismatches and mixed-type findings; reveal local data only when you choose.
4. Download a value-free JSON or Markdown report for follow-up, then clear the workspace when finished.

DataClear reports issues; it does not automatically repair source data or guarantee that all sensitive identifiers have been discovered.

## Features

- Comma, semicolon and tab separators; optional first-row labels.
- RFC-style quoting, embedded line breaks, escaped quote handling and explicit malformed-record diagnostics.
- Record counts, exact duplicate detection, blank cells, header issues, width mismatches, simple type profiles and potential identifier flags.
- Default-masked record preview; explicit reveal, clear and invalidation after edits.
- Anonymous downloads with column positions and record line numbers only, never the source filename, field labels or cell values.
- Responsive workspace, real file input, accessible labels, keyboard navigation and installable offline web-app shell.

## Quick start

Requires Node.js 20+ and Python 3; no application dependencies, paid API or database.

```bash
npm test
npm run build
npm run preview
```

Open `http://localhost:4171`, load a file or click **Try sample data**, inspect the findings, and export either report format. Vercel recognizes the included build command and `dist` output as a static deployment.

## Architecture

```mermaid
flowchart LR
  A[Local CSV or pasted text] --> B[Bounded parser]
  B --> C[Quality rules]
  C --> D[Masked local preview]
  C --> E[Value-free JSON/Markdown]
  F[Service worker] --> G[App shell only]
```

`public/model.mjs` implements the parser and audit rules independently of the browser. `public/app.mjs` controls the local form, safe text rendering, masked preview and downloads. The service worker caches only static app assets; it never stores uploaded files, report data or cell values.

## Verification

This is a freshly reconstructed release, not a bit-for-bit copy of a prior workspace. 33 model tests pass; the dependency-free static build succeeds. Tests cover quote/record boundaries, UTF-8 BOM, row width, empty cells, duplicate/header checks, limits, value-free exports and malformed input.

The production bundle passed 31 actual Chromium browser assertions: sample metrics, real file import and size rejection, masked preview, hostile-markup rendering, actual JSON/Markdown downloads checked for missing source values and labels, reset/invalidation, private-data lifetime, cold offline audit and 320/390/768 px layouts without document overflow. The screenshots above were captured from this actual build using synthetic input. Reproduce with `npm run preview` plus `python tests/browser.py` after installing Playwright's Chromium, or set `CHROMIUM_EXECUTABLE`.
 
The public production demo returned HTTP 200; all nine static assets matched the tested local build byte-for-byte. A fresh browser context verified the sample audit and actual redacted JSON download on the live site. The offline flow was verified locally; physical-device installation and public cold-offline behavior remain unverified. Three automated axe scans found zero WCAG rule violations (empty, populated, mobile); this is not a full accessibility certification.

## Privacy and limitations

No uploads, accounts, telemetry, API keys, storage of input, or payment service. Clear removes the working table and report from the current tab; reloading resets it. Exports can still reveal the structure of a dataset and issue positions, so review their contents before sharing.

The size limit is 2 MiB, with no more than 20,000 data records and 250 fields. Type and identifier indicators are heuristic, not proof of personal-data discovery or anonymization. Width and malformed records are excluded from field-count statistics; exact duplicate rows are counted among correctly parsed rows. This is a lightweight audit workbench, not a replacement for SQL validation or compliance review.

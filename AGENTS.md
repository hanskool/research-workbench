# Research Workbench

## Run and verify
- Python 3.10+ and Node 22+; Poppler (`pdftotext`) is needed for AI passage extraction.
- `npm run setup`, `npm run build`, then `python3 local_server.py`.
- The app is at `http://127.0.0.1:8732/Literaturdatenbank.html`.
- `npm test` checks the AI backend and PDF quote matching without API charges.
- To inspect with disposable state, run `python3 local_server.py --port 8733 --data-dir /tmp/research-workbench-test`.
- Never run `build_database.py` for ordinary UI work: it regenerates curated catalog data from historical inputs.

## Architecture
- `hero-ui/src`: React frontend. `components/ui`: ReUI/shadcn Radix primitives; `components/reui.jsx`: compatibility adapters.
- `local_server.py`: loopback-only API and static file allowlist.
- `paper_ai.py`: paper-scoped conversations, exact source checks and models.
- `credential_store.py`: native macOS Keychain. No keys in client code or project files.
- `Recherche-Daten.json`, `Kapitelstruktur.json`, `Produktrecherche-2026-11-28.json`: checked-in research catalog, not user annotations.
- `Meine Bibliothek/`: private PDFs, notes, AI history and Notion settings; ignored by Git.

## Design contract
- The active visual reference is Figma `i49HK8iwJc3su8jKmkSupg`, page `143:1979`, frame `143:2482`.
- `reference-tokens.css` and `reference-theme.css` own the current visual language and load last.
- White/neutral gray surfaces, Inter Display, muted lavender accents, 10px controls and 18px panels. Do not revert to blue/teal Attio defaults.
- Earlier style files still contain layout and behaviour rules. Refactor carefully rather than deleting them wholesale.
- Preserve readable text, keyboard focus, reduced motion and dark mode. Keep research summaries visible in list rows.

## Data and security invariants
- Never commit, print or expose credentials, personal notes, uploaded PDFs, transcripts, chat histories or backups.
- Do not add a credential to a `VITE_` variable. Keys must stay server-side.
- Keep Host/Origin checks, write-request session token and static file allowlist intact.
- Never test destructive edits, AI submissions or Notion sync against the user's live state. Use an isolated `--data-dir`.
- Do not upload a paper to an AI service automatically. AI requests follow explicit user interaction in the app.
- Preserve PDF hashes, normalized quote validation, rectangular highlights and reviewed citation cards.
- Rating and reading-status changes must not reorder or remove the current row immediately.
- Save feedback must not resize or blink the paper title.

## Repository scope
This repository contains the literature application and its research catalog. The separate participant study app and thesis source files are not included. Do not expand publication scope without a user request.

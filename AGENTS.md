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
- Current reference: authenticated Attio Home, task dialog and chat inspected in Safari on 2026-12-02. The earlier Figma frame `143:2482` is historical layout context.
- `reference-tokens.css` and `reference-theme.css` own the current visual language and load last.
- Latest user override: Inter (variable font), 20px/24px headings at 600 weight and -0.4px tracking; 16px titles, 14px UI/body, 12px metadata. Category ink/fill/line triplets follow the supplied Attio screenshots, with 1px category outlines and shared semantic icons (`CategoryChip.jsx`).
- White content, near-white sidebar, neutral selection, 1px gray outlines, 8px controls and 12px panels. Blue (`--ref-accent`) is reserved for actions, focus and selected controls; category colors remain separate. Values are visual adaptations, not extracted Attio source tokens.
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

## Designsystem maintenance

- Agentation is lazy-loaded only in Vite development or explicit `feedback` mode. `npm run build:feedback` publishes that local preview; standard `npm run build` must exclude it. The local MCP endpoint is `http://127.0.0.1:4747`; no external webhook. Keep `useHashLocation` and the portal inside open Radix dialogs. `npm run test:feedback` uses isolated port 4748 and memory storage; rebuild with `npm run build:feedback` afterwards to restore the normal endpoint.
- For an Agentation review, read pending annotations first. When asked to watch, call `agentation_watch_annotations` in bounded loops (50-second timeout, 2-second batch). Only handle this project's annotations. Read the thread, acknowledge actionable work, implement and verify (including browser inspection for visual changes), then resolve with a summary. Leave questions or unverified work open. Stop on user cancellation or inactivity timeout; never claim an idle chat keeps working. If native MCP tools are not yet loaded, `npm run feedback:pending` / `npm run feedback:watch` use the same MCP protocol. `node hero-ui/scripts/feedback.mjs acknowledge ID`, `reply ID MESSAGE`, and `resolve ID SUMMARY` support status updates. Start `npm run feedback:server` if the server is absent.
- `#design-system` documents the current CSS variables, read directly from `reference-tokens.css`; do not maintain a second value table.
- `#storybook` is a custom component workbench, not the Storybook npm framework. It uses synthetic, in-memory state and must never call library write APIs or AI services.
- Shared application patterns: `components/PublicationRow.jsx`, `components/PaperComposer.jsx`, `CitationProposal.jsx`, `components/AddPaperDialog.jsx`, `components/SectionTabs.jsx`, `components/AIConnectionDialog.jsx`. Change these once for app and stories.
- Control dimensions: compact actions/ratings 32px; sidebar navigation 34px with a 3px gap, segmented items 28px, standard 36px, large/search 40px; keep content-based row/title buttons auto-height. Prefer semantic tokens over new literal values.
- `npm run test:ui` builds and runs Playwright against its own port 8736 and a fresh temporary data directory. Install the browser with `cd hero-ui && npx playwright install chromium` first. Existing `npm test` and `npm run check:repository` remain required.

- Reader has four shadowed tabs (Überblick, Textstellen, Chat, Paperdetails) above author/title, with a full-width divider. The composer remains visible below the overview; switching tabs preserves draft/history/model. Textstellen owns saved passages and quote drafts; Paperdetails contains a bibliographic table. Overview summary, findings and relevance default to catalog values via `paperOverview.js`; explicit personal edits (including empty text) take precedence and appear in publication rows too. Never persist defaults just by opening a paper.
- Schnell-Scan is an explicit, paid-provider action from the PDF top-right toolbar. Cache the verified passages per paper/PDF hash in private KI-Schnellscans.json, include them in backup/restore, and never scan on upload, model changes or visibility toggles. Yellow scan rectangles are separate from user annotations and recomputed from the PDF text layer on zoom. Test with synthetic PDFs and mocked provider responses only.
- The 2026-12-02 15:21 adjustment lightens the 15:04 category swatches in light mode: mix fill with 80% white, line with 67% white (10% stronger than the initial 30% pigment mix) and ink with 5% white; preserve the dark palette. The 15:04 swatches supersede prior estimates. The PNG has an Apple RGB ICC profile: CSS colors were converted to sRGB before sampling fill/line/ink. Do not copy raw encoded pixel values as CSS.
- The connection dialog must return keyboard focus to its initiating control and never submit a key or AI request automatically.

- Publication rows show at most five category tags, counting own-research status. Keep the active topic visible first; additional topics remain in the overflow popover. Primary and chapter/topic navigation share 20px icon/index slots, 8px internal gaps, 13px/20px labels and 34px minimum row height.

## Research-start demo and chapter editing
- `#start` is the explicit first-run demo. `ResearchStart.jsx` simulates planning, source access, optional ChatGPT Deep Research / Consensus, progress and an eight-paper example library. No real search, authentication or provider access is implemented by this flow. Keep the demo label visible and never ask for passwords in simulated connection dialogs.
- Draft onboarding state is isolated in `sessionStorage` (`research-workbench-onboarding-demo-v1`). The demo `App` must not import or write library state, upload files, restore backups or configure providers. Navigation inside its results stays in `#start`; leaving through the existing-library link deliberately exits the demo.
- Custom chapter definitions and renamed chapter titles are stored under the private annotation key `workspace:chapters`. Default definitions remain in `Kapitelstruktur.json`. Add in the sidebar; double-click a chapter or its heading to rename. Assignment continues through Reader.
- Latest category adjustment: light-mode fill pigment 26%, outline pigment 42.9% (30% more than the preceding 20% / 33%). Dark colors unchanged. Switches use a +1px optical vertical offset; preserve containment.
- Products have no secondary sidebar. Removed products use reversible `archived` annotations and can be restored via “Entfernte anzeigen”. Keep product stages visible.

## Add-paper flow
- Check duplicates before upload or AI calls using normalized title, DOI, original URL and the current uploaded PDF SHA. A match opens the existing Reader (including archived papers) without overwriting it. `/api/paper` also checks the catalog and private papers under the state lock to prevent concurrent duplicate inserts.
- The add dialog collects metadata and an optional PDF, not handwritten summaries, relevance, findings or topics. Its submit action explicitly describes PDF-text transmission to the configured OpenAI API. A new paper with a PDF is enriched through `/api/ai/overview`; missing access/PDF or provider failure leaves a visible pending state and a retry action in Reader. Never invent content to fill missing AI output.
- Generated metadata and overview live on the private paper; personal annotation overrides remain intact. Accept only overview output with original-text-matching supporting passages and allowlisted topic IDs (maximum five). Cache by PDF SHA. Test with mocked providers, never actual research PDFs.
- The upload zone has its own “Datei-Upload” label and centered picker. Dark-mode Öffnen uses a light gray fill without an outline; Archivieren is neutral at rest and red only on hover.

- Research start now uses a single conversation/plan view with an anchored bottom composer and three compact progress steps. Queries are directly editable; criteria, sources and optional integrations are disclosures. Keep the existing Attio tokens and visible demo status. New-research actions must reset the session draft even from the demo result route; direct reload preserves the draft. Criteria are only planned, not applied to example results.

- Latest refinement: empty research start centers one short question and the composer, with only two compact example prompts. Steps appear after topic submission; the composer then anchors at the bottom. Reader tabs use a 4px gap and retain their 34px height; other SectionTabs keep their own spacing.

- Latest user adjustment: replace start examples with local chat-file import (TXT/MD/JSON/HTML, 2 MB, editable first-message/text-start topic proposal). Planning has four separate steps: queries, criteria, sources/access, optional research. Keep Back/Next visible in the dock; show larger three-stage progress with bottom breathing room. Remove the top demo-results banner, retain a quiet example-library label in the sidebar. Reader details are left at 38%, PDF right at 62%, using a new split preference key; 10px tab gaps, 18px paper title and 32px back button.

- Latest user revision: planning uses one shared accordion card with at most one section open, and the search action inside its footer. Search progress is a centered animation with clearly simulated paper/portal counts. Reader has only Überblick, Textstellen, Paperdetails tabs; typing opens the conversation temporarily, X returns to the previous tab preserving draft/history/model. Composer stays available in all three views with 40px bottom spacing. User messages use a subtle blue fill and 20px corners except 6px top-right. Keep the 38:62 details/PDF split.

- Chapter rows have no visible rename pencil. Double-click or F2 opens inline rename; remove the reserved pencil space so publication counts align at the right edge.

- Reader refinement: overview textareas always grow to their full content, including border-box padding/borders and after split resizing; scroll the containing page. Remove routine save status and successful PDF-upload banners, retain visible failures. Bibliographic rows use 6px vertical padding; chat settings icon 16px; disabled send stays visibly tinted with a stronger arrow.

## Current Paper/evidence contract (supersedes earlier Reader layouts)
- Only Paper and Details tabs. Paper shows the actual assigned/default chapter, a collapsed original abstract and saved evidence cards. Never call a catalog summary an abstract. `/api/abstract/:id` extracts an explicitly delimited section locally without a provider call.
- Composer always submits `mode: search, ephemeral: true`. New searches neither load old conversations nor persist new chat turns. Closing clears unaccepted proposals; accepted highlights persist with question, English paraphrase, original quote, relation and PDF hash. Preserve old private chat files/backups.
- All evidence cards stay expanded. Source quotations are shown in the PDF, not repeated in cards. Acceptance still requires a verified original match and current PDF geometry. Dismiss is a neutral action, reversible during the temporary search. No-result and clarification responses are valid; no invented evidence.
- Workbench branch uses `WORKBENCH_TOOLS=true` in appEdition.js. Daily branch uses false, removes three sidebar destinations and guards direct hashes. Shared library functionality is otherwise identical. Do not publish private state or generated builds.

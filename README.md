# Research Workbench

A local workspace for reading papers, collecting evidence and writing a thesis. Built around a curated HCI literature catalog, a continuous PDF reader and source-grounded paper conversations.

## What is included

- Literature, authors, search queries, publication sources and product research.
- Personal ratings, summaries, intended use and archived papers.
- A resizable PDF / notes workspace with text highlights and linked thoughts.
- Paper-specific AI chat, selectable available models and citation suggestions to review before saving.
- Optional Notion mirroring and repeatable BibLaTeX / LaTeX exports.
- The catalog and its research provenance. Personal notes, uploaded PDFs, API credentials and backups are deliberately excluded.

This is the literature application. The separate participant-study application and thesis documents remain outside this repository.

## Start locally

Use Node.js 22+ and Python 3.10+. Create a Python environment:

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
npm run setup
npm run build
npm start
```

Open **http://127.0.0.1:8732/Literaturdatenbank.html**. The production build is generated locally rather than checked into Git. After frontend edits, run `npm run build` again and refresh the browser.

For AI source extraction, install Poppler (`brew install poppler` on macOS, `apt-get install poppler-utils` on Debian/Ubuntu). The frontend can display PDFs without Poppler; paper AI needs its `pdftotext` command.

On macOS, `Bibliothek starten.command` is also available after the initial setup/build.

## Working in Codex

Open the cloned repository as a Codex project. `AGENTS.md` describes the architecture, checks, design reference and data boundaries. A Codex cloud environment can install the dependencies above, build and test the app. It does **not** inherit this computer's PDFs, notes, Notion connection or Keychain.

The current credential implementation uses **macOS Keychain**. AI authentication on a Linux/cloud machine requires a separate server-side credential implementation; a GitHub push alone does not provide API access. The non-AI app and offline tests run without a key. The server intentionally binds to `127.0.0.1`; this is not a public deployment.

## Private data and API access

`Meine Bibliothek/` holds local annotations, PDF versions, AI conversations and optional Notion connection settings. This directory and backups are ignored. OpenAI keys are stored in native macOS Keychain, not in Git or the browser bundle. The Keychain account is tied to the absolute data-directory path, so a separate clone may require entering the key again.

AI requests send the selected paper's extracted text and relevant conversation to the configured OpenAI service. This is triggered by the user. Notion mirroring is optional and requires a separate connection. A fresh clone starts without personal state or either connection.

Use **Daten sichern** in the app to create a private backup. A GitHub repository is a backup of the application and catalog, **not** a backup of the user's notes/PDFs. Never add those backup files to Git.

## Tests and isolated previews

```sh
npm test
python3 local_server.py --port 8733 --data-dir /tmp/research-workbench-preview
```

Tests use fixtures and do not call a paid AI API. A disposable data directory keeps preview interactions separate from the real library.

For a custom LaTeX destination:

```sh
python3 local_server.py --latex-dir /path/to/thesis
```

By default, exports go to the sibling `Masterarbeit LaTeX` directory. Generated literature files are replaced; authored thesis chapters are not.

## Design reference

The active visual direction comes from [the supplied Figma reference](https://www.figma.com/design/i49HK8iwJc3su8jKmkSupg/reference?node-id=143-1979), specifically the Workflows frame `143:2482`.

`hero-ui/src/reference-tokens.css` records the values and their origin: white surfaces, neutral grays, Inter Display, lavender `#A179DA`, 10px control corners and 18px card/composer corners. The Figma file exposes two bound variables (`gray/700`, `gray/100`); other values are taken from explicit node styles. Dark mode and darker action text are adaptations for this application, not additional Figma variables.

Accessible Radix behaviour remains in place while the visual layer and base component sizing follow the reference. Earlier CSS contains layout rules and is gradually superseded by `reference-theme.css`.

## Research and third-party material

Catalog summaries are working aids. Check methods, findings and quotations in the original paper before citing. Citations, preview links and bibliographic metadata retain their provenance. External product previews can change or become unavailable.

See `THIRD_PARTY.md` for fonts, PDF.js and component provenance. No license to republish third-party papers or product imagery is granted by this repository.

### Gedanken mit dem Paper abgleichen

In der Detailansicht lassen sich Zusammenfassung und Verwendungszweck direkt im Text bearbeiten. „Im Chat prüfen“ an einer Belegkarte hängt diesen Gedanken sichtbar an die nächste Frage an. Erst „Nachricht senden“ übermittelt die Frage und ihren Kontext. Der Server prüft PDF-Version, Seite und Originalpassage; eigene Gedanken gelten dabei nicht als Paperbefund. Vorschläge erscheinen als prüfbare Karten mit PDF-Markierung. Nach Übernehmen oder Verwerfen folgt die nächste offene Fundstelle. Antworten bleiben standardmäßig kurz; ausführliche Erläuterungen sind auf Nachfrage möglich.

# Research Workbench

A local workspace for reading papers, collecting evidence and writing a thesis. Built around a curated HCI literature catalog, a continuous PDF reader and source-grounded evidence review.

## What is included

- Literature, authors, search queries, publication sources and product research.
- Personal ratings, summaries, intended use and archived papers.
- A resizable PDF / notes workspace with text highlights and linked thoughts.
- Paper-specific evidence searches, selectable available models and citation suggestions to review before saving.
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

AI requests send the selected paper's extracted text and current question to the configured OpenAI service. This is triggered by the user. Notion mirroring is optional and requires a separate connection. A fresh clone starts without personal state or either connection.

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

The current visual reference is the authenticated Attio application (Home, task dialog and chat), inspected in Safari on 2026-12-02. The earlier [Figma reference](https://www.figma.com/design/i49HK8iwJc3su8jKmkSupg/reference?node-id=143-1979) remains historical layout context.

`hero-ui/src/reference-tokens.css` is the source of truth. White content, near-white sidebar, neutral selections, 1px gray outlines and blue primary actions follow the live reference. These are visual adaptations, not extracted Attio source tokens. Inter headings use 20/24px, 600 weight and -0.4px tracking; titles use 16/24px, UI text 14/20px and metadata 12/16px. Eight category ink/fill/line triplets follow the user's screenshots; their dark-mode variants are adapted for this application. Controls use 28/32/36/40px heights and 8px radii, with 12px panels and composers.

The library and component workbench share `AddPaperDialog`: required title, source metadata, optional PDF and expandable classification/notes. Submission and validation stay with the caller; the workbench uses only in-memory data. Citation cards separate source quote, relation, editable AI draft and verified PDF location. Acceptance still requires the matched location and a non-empty draft. The composer grows with its contents and keeps model options and send action inside one border.

Pattern research: [Attio chat](https://attio.com/help/reference/attio-ai/ask-attio/chat-with-ask-attio), [prompt input](https://elements.ai-sdk.dev/components/prompt-input), [inline citations](https://elements.ai-sdk.dev/components/inline-citation), and [Radix Dialog accessibility](https://www.radix-ui.com/primitives/docs/components/dialog). These informed composition and behaviour; no additional component library was installed.

Accessible Radix behaviour remains in place while the visual layer and base component sizing follow the reference. Earlier CSS contains layout rules and is gradually superseded by `reference-theme.css`.

## Research and third-party material

Catalog summaries are working aids. Check methods, findings and quotations in the original paper before citing. Citations, preview links and bibliographic metadata retain their provenance. External product previews can change or become unavailable.

See `THIRD_PARTY.md` for fonts, PDF.js and component provenance. No license to republish third-party papers or product imagery is granted by this repository.

### Gedanken mit dem Paper abgleichen

In der Detailansicht lassen sich Zusammenfassung und Verwendungszweck direkt im Text bearbeiten. „Im Chat prüfen“ an einer Belegkarte hängt diesen Gedanken sichtbar an die nächste Frage an. Erst „Nachricht senden“ übermittelt die Frage und ihren Kontext. Der Server prüft PDF-Version, Seite und Originalpassage; eigene Gedanken gelten dabei nicht als Paperbefund. Vorschläge erscheinen als prüfbare Karten mit PDF-Markierung. Nach Übernehmen oder Verwerfen folgt die nächste offene Fundstelle. Antworten bleiben standardmäßig kurz; ausführliche Erläuterungen sind auf Nachfrage möglich.

## Designsystem und Custom Storybook

### Visuelles Feedback mit Agentation

`npm run build:feedback` erstellt die lokale Anwendung mit Agentation. Danach den lokalen Server wie gewohnt starten und die Seite neu laden. Die Toolbar ist unten rechts in Bibliothek, Designsystem und Komponentenansicht verfügbar.

1. Auf das Agentation-Symbol klicken (alternativ `⌘⇧F` / `Ctrl+Shift+F`).
2. Ein Element anklicken, Änderung beschreiben und mit **Add** speichern.
3. **Add** synchronisiert den Kommentar automatisch zum lokalen Agentation-Server. In einem aktiven Codex-Watch-Modus wird er automatisch abgeholt und nach der Umsetzung als erledigt markiert.
4. Den Feedback-Modus über das Kreuz schließen, um die Anwendung wieder normal zu bedienen.

Kommentare werden nach URL einschließlich Hash getrennt gespeichert. Die Toolbar verbindet sich mit `http://127.0.0.1:4747`; es ist kein externer Webhook konfiguriert. Der MCP-Server speichert lokal unter `~/.agentation/store.db`. Agentation ist für Desktop-Browser vorgesehen. **Copy feedback** bleibt als Fallback verfügbar. Dokumentation: https://www.agentation.com/mcp.

Die lokale Codex-Konfiguration startet den registrierten MCP-Server beim Verbinden. Bei Bedarf separat: `npm run feedback:server`. Nach einer neuen MCP-Registrierung die MCP-Verbindung oder Codex neu starten. Für den aktuellen Chat gibt es bereits eine Bridge: `npm run feedback:pending` liest Kommentare, `npm run feedback:watch` wartet bis zu 50 Sekunden auf neue. In Codex „Agentation beobachten“ schreiben; der Agent verarbeitet die Kommentare während des aktiven Watch-Modus. Eine gespeicherte Anmerkung startet keinen ruhenden Chat von selbst.

Für andere Installationen den Server mit `codex mcp add agentation -- node /ABSOLUTER/PROJEKTPFAD/hero-ui/node_modules/agentation-mcp/dist/cli.js server --host 127.0.0.1 --port 4747` registrieren. Die App-Adresse muss vom Server zugelassen sein; lokal sind die Ports 8732, 8735 und 5173 konfiguriert. `VITE_AGENTATION_ENDPOINT` überschreibt den Browser-Endpunkt beim Build. Die Tests verwenden ausschließlich Port 4748 und einen flüchtigen Speicher.

`npm run build` entfernt die Toolbar wieder vollständig aus dem erzeugten HTML. Im Vite-Entwicklungsserver ist sie ebenfalls aktiv. `npm run test:feedback` prüft Kopieren, Routentrennung, Dialogbedienung und den echten Browser–MCP–Browser-Ablauf sowie die bestehenden UI-Tests. Danach für die normale Feedback-Vorschau erneut `npm run build:feedback` ausführen.

Der gezielte npm-Override für `agentation-mcp > zod` verwendet die gepatchte Version ab 4.6.6. Die verwendeten MCP-Aufrufe werden mit dieser Version getestet; den Override bei Updates anhand von Audit und Integrationstest neu prüfen.

### Ansichten und Komponenten

Nach `npm run build` stehen drei Ansichten im selben lokalen Build bereit:

- Anwendung: `http://127.0.0.1:8732/Literaturdatenbank.html`
- Tokens: `http://127.0.0.1:8732/Literaturdatenbank.html#design-system`
- Komponenten: `http://127.0.0.1:8732/Literaturdatenbank.html#storybook`

Die Kategorien verwenden acht Farbtriplets für Icon/Text, Hintergrund und Kontur sowie gemeinsame Icons in `CategoryChip.jsx`. Die Bibliotheksnavigation verlinkt beide Designansichten. Unter **Daten & Verbindungen** liegen Notion, LaTeX-Export und Sicherungen.

Die Token-Seite liest Namen und aktive Werte direkt aus `hero-ui/src/reference-tokens.css`. Suche filtert nach Namen oder Wert; ein Klick kopiert `var(--token-name)`. Hell/Dunkel wechselt die tatsächlich verwendeten Farben. Die Semantik für ReUI/Radix bleibt erhalten. Inter verwendet 20/24px für Seitenüberschriften, 16/24px für Titel, 14/22px für längeren Lesetext und 12/16px für Metadaten. Controls sind je nach Kontext 28/32/36/40px hoch. Kategoriefarben folgen den Attio-Screenshots; neutrale Flächen, blaue Aktionen und 8/12px-Radien folgen der live geprüften Anwendung.

Das Custom Storybook ist eine lokale React-Ansicht mit acht Stories: Buttons, Eingaben, Auswahl, Themen/Status, Publikationszeile, Chat-Eingabe, Belegkarte und Dialog. Es bietet Varianten, Größen, deaktivierte Zustände, begrenzbare Vorschau-Breiten, Reset und ein Interaktionsprotokoll. Die Breiten begrenzen die Vorschaufläche; echte Browser-Breakpoints werden zusätzlich durch die UI-Tests geprüft. Beispieldaten sind synthetisch und bleiben im Komponenten-State. Es werden weder Bibliotheksnotizen gespeichert noch KI-Anfragen ausgelöst.

`PublicationRow.jsx`, `PaperComposer.jsx` und `CitationProposal.jsx` werden direkt von Anwendung und Storybook verwendet. Interaktionslogik und API-Aufrufe bleiben in den jeweiligen Anwendungscontainern. Neue gemeinsame Komponenten sollten ebenfalls in beiden Ansichten verwendet werden.

### UI-Prüfung

Einmalig den Testbrowser installieren:

```sh
cd hero-ui
npx playwright install chromium
cd ..
npm run test:ui
```

Der Befehl baut die Anwendung und startet einen eigenen Server auf Port 8736 mit einem neu erzeugten temporären Datenverzeichnis. Die Tests prüfen Theme-Werte, Tastaturbedienung, Dialogfokus, Chat-Eingabe, Belegprüfung, stabile Listen und Layouts bei 390, 768 und 1440px in beiden Themes. Ein bereits laufender Server auf diesem Port wird nicht wiederverwendet. Optional lässt sich ein vorhandener Chromium über `PLAYWRIGHT_CHROMIUM_EXECUTABLE` auswählen.

### Publication detail refinement (2026-12-02)

The reader follows the authenticated Attio company-record navigation with subtle raised active tabs. The overview contains chapter assignment and editable summary, findings, relevance and questions. Quoted passages have their own Textstellen tab. The chat includes a bottom composer, model/effort selection and an explicit connection dialog. Paper metadata and citation guidance live in the Paperdetails tab; zoom tools remain on the PDF.

Sidebar navigation shares a 34px minimum height and 3px item spacing. Reading/chapter toggles retain a visible outline. The autosave helper is lighter with tighter line spacing. Category swatches were sampled from the user's 15:04 image after converting its embedded Apple RGB profile to sRGB; the token page exposes the resulting fill/line/ink values.

Validation includes keyboard tab switching, connection-dialog focus return, mocked model changes and conversation resumption, narrow reader layouts and a synthetic PDF overlay test. These tests use disposable local data and do not send papers to AI services.


### Reader and Schnell-Scan (2026-12-02, updated)

The reader has **Paper** and **Details** tabs. Paper contains the actual chapter selection, a three-line expandable original abstract and accepted evidence cards. The abstract is read locally from a clearly delimited abstract section in the uploaded PDF; absent or ambiguous abstracts are shown as missing, never replaced with an AI summary. Details contains bibliography and PDF metadata.

The input always searches for evidence. A temporary results view shows expanded cards with a support/qualification/contradiction/neutral label, an editable English paraphrase, the original question and a PDF page link. Accept is enabled only after the original quote has been located in the current PDF. Accepted cards persist on the Paper screen, including their original quote and provenance for exports. Dismiss is neutral and reversible while the search is open. Closing the search discards its draft and unaccepted suggestions; new searches do not use or save chat history. Older saved conversations remain in private backups but are not loaded into this interface. Empty results and clarifying questions are legitimate responses.

To use **Schnell-Scan**, upload a searchable PDF, connect OpenAI and choose a model in the chat settings, then click **Schnell-Scan → Schnell-Scan starten** at the top-right of the PDF. Starting explicitly sends the extracted PDF text to OpenAI under the existing API configuration. The result selects original passages about contributions, methods, results and limitations. Only source-verified quotes are saved; layout matches appear as yellow overlays. The popup provides page links and a visibility switch. Scans are a reading aid, not a completeness guarantee; figures are not analyzed.

Results persist privately in `Meine Bibliothek/KI-Schnellscans.json`, keyed by paper and PDF hash, and are included in backup/restore. Reopening, changing the model or toggling highlights reuses the saved result. A changed PDF needs a new explicit scan. OCR-less and oversized PDFs fail before provider submission; empty or unverifiable results can be retried. Restart the local Python server after updating to register `/api/ai/scan`.

### Recherche-Erststart als Demo

Öffne `http://127.0.0.1:8732/Literaturdatenbank.html#start` oder wähle **Recherche starten** unten in der Sidebar. Thema im zentralen Eingabefeld beschreiben → Suchaufträge → Auswahlkriterien → Quellen & Zugänge → zusätzliche Recherche → **Recherche starten** → **Ergebnisse ansehen**. Der Plan liegt in einer gemeinsamen Karte; maximal ein Bereich ist aufgeklappt. Der Start-Button liegt im Kartenfuß. Eine zentrale Suchanimation mit ausdrücklich simulierten Paper- und Portalzählern ersetzt die technische Fortschrittsliste. Nach dem ersten Thema liegt die Eingabe unten; dort ergänzt du Suchaufträge oder Kriterien; Enter sendet, Shift + Enter fügt einen Zeilenumbruch ein. Die Vorschau zeigt acht vorhandene Katalogeinträge als Beispieldaten, keine frisch recherchierten Ergebnisse.

Die Anbindung von Datenbanken, ChatGPT Deep Research und Consensus MCP wird ausschließlich simuliert. Es werden weder Anmeldedaten abgefragt noch echte Rechercheaufträge versendet. Der Entwurf bleibt für den aktuellen Browser-Tab erhalten. **Neue Recherche** (oder **Recherche starten** in der Ergebnis-Sidebar) öffnet einen leeren Entwurf und setzt nur die Demo zurück; die bestehende Bibliothek bleibt unverändert.

Kapitel lassen sich unten in der Kapitel-Sidebar hinzufügen sowie per Doppelklick auf Kapitelname oder Überschrift umbenennen. Im Paper unter Überblick → Kapitel ist die Zuweisung möglich. Diese Änderungen werden mit den privaten Bibliotheksdaten gespeichert. Produkte können über **Entfernen** ausgeblendet und über **Entfernte anzeigen → Wiederherstellen** zurückgeholt werden.

### Paper hinzufügen und automatisch einordnen

Beim Speichern wird zuerst nach vorhandenem Titel, DOI, Original-Link oder derselben hochgeladenen PDF gesucht. Ein Treffer öffnet den bestehenden Eintrag, auch im Archiv. Neue Einträge benötigen keine manuell ausgefüllte Einordnung: Mit PDF und verbundener OpenAI-API werden Kurzüberblick, Kerngedanken, Relevanz und Themen generiert. Der Dialog weist auf die Übertragung des PDF-Texts beim Speichern hin.

Ohne PDF oder KI-Verbindung bleibt das Paper gespeichert und die Einordnung offen. Ergänze die PDF und verbinde die KI über die Chat-Einstellungen; anschließend kannst du unter Überblick **KI-Einordnung starten** wählen. Das gilt auch nach einem fehlgeschlagenen Anbieteraufruf. Eigene Notizen und Bewertungen werden nicht von der KI erzeugt oder überschrieben. Nach einem Backend-Update den Python-Server neu starten.

Chat-Import: Über **Chat importieren** lassen sich TXT-, Markdown-, JSON- und HTML-Dateien bis 2 MB lokal lesen. Claude- und ChatGPT-JSON-Verläufe bieten bei mehreren Chats eine Auswahl; Gemini-Verläufe können als HTML oder Text eingelesen werden. ZIP-Dateien vorher entpacken. Die erste Nutzernachricht bzw. der Textanfang wird als bearbeitbarer Themenvorschlag angeboten, nicht als KI-Zusammenfassung des ganzen Chats. Es findet kein Upload an einen Server statt.

Der Reader zeigt Details links (38 %) und das Paper rechts (62 %). Der Trenner bleibt per Maus und Tastatur einstellbar; Doppelklick oder Enter setzt das Verhältnis zurück.


### Two application variants

- `feature/paper-evidence-workbench`: complete application, including Recherche starten, Designsystem and Komponenten.
- `daily/paper-evidence`: the same paper/evidence/library functionality without those three destinations. Its sidebar keeps dark mode and Daten & Verbindungen. The edition is selected by `hero-ui/src/appEdition.js`; hidden workbench hashes fall back to the library.

After switching branches, run `npm run setup` if dependencies changed, then `npm run build`. Start with `Bibliothek starten.command`. Restart the Python server after backend changes; both variants use the same private `Meine Bibliothek` directory when run from the same checkout. No private PDFs, notes, keys, chats or generated builds are included in Git.

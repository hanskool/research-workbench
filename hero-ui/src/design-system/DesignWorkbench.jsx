import React, { useEffect, useLayoutEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Layers,
  Palette,
  RotateCcw,
  Sun,
  Moon,
  BookOpen,
  SlidersHorizontal,
} from "lucide-react";
import {
  Button,
  TextField,
  Label,
  Input,
  TextArea,
  Select,
  ListBox,
  Switch,
  ToggleButtonGroup,
  ToggleButton,
} from "../components/reui.jsx";
import SearchField from "../SearchField.jsx";
import PublicationRow from "../components/PublicationRow.jsx";
import CategoryChip, { categoryTones } from "../components/CategoryChip.jsx";
import AddPaperDialog from "../components/AddPaperDialog.jsx";
import SectionTabs from "../components/SectionTabs.jsx";
import PaperComposer from "../components/PaperComposer.jsx";
import CitationProposal from "../CitationProposal.jsx";
import tokenSource from "../reference-tokens.css?raw";
import "./workbench.css";

const stories = [
  [
    "buttons",
    "Buttons",
    "Aktionen mit klarer Gewichtung.",
    "components/reui.jsx → ui/button.tsx",
  ],
  [
    "fields",
    "Eingabefelder",
    "Suche, Texteingabe und Validierung.",
    "SearchField.jsx · components/reui.jsx",
  ],
  [
    "selection",
    "Auswahl",
    "Dropdowns, Segmente und Schalter.",
    "components/reui.jsx → Radix UI",
  ],
  [
    "tags",
    "Themen & Status",
    "Leise Farbakzente für die Einordnung.",
    "components/CategoryChip.jsx",
  ],
  [
    "publication",
    "Publikationszeile",
    "Lesen, bewerten und Notizen festhalten.",
    "components/PublicationRow.jsx",
  ],
  [
    "composer",
    "Chat-Eingabe",
    "Eine Frage formulieren und absenden.",
    "components/PaperComposer.jsx",
  ],
  [
    "citation",
    "Belegkarte",
    "Fundstelle prüfen, übernehmen oder verwerfen.",
    "CitationProposal.jsx",
  ],
  [
    "dialog",
    "Dialog",
    "Eine Quelle aufnehmen, ohne den Lesefluss zu verlieren.",
    "components/AddPaperDialog.jsx → Radix Dialog",
  ],
];
const tokenGroups = [
  [
    "palette",
    "Farben",
    "Neutrale Flächen, feine Konturen und Blau für Aktionen und Fokus.",
    (n) =>
      /^--ref-(white|paper$|control$|line|ink|text$|label|muted|accent|action|selection|overlay|helper|orange|green|blue|danger)/.test(
        n,
      ),
  ],
  [
    "categories",
    "Kategoriefarben",
    "Aus der Attio-Referenz: jeweils Icon/Text, Hintergrund und Kontur. Dunkle Varianten sind angepasst.",
    (n) => /^--ref-category-.*-(ink|fill|line)$/.test(n),
  ],
  [
    "type",
    "Typografie",
    "Inter: Überschriften 20/24, Titel 16/24, Oberfläche 14/20 und Metadaten 12/16.",
    (n) => /^--font-|^--ref-(text-|leading|tracking|weight)/.test(n),
  ],
  [
    "space",
    "Abstände",
    "Ein 4px-Raster vom Icon-Abstand bis zum Seitenrand.",
    (n) => n.startsWith("--ref-space"),
  ],
  [
    "geometry",
    "Größen & Radien",
    "32 / 36 / 40px für kompakte, normale und große Bedienelemente.",
    (n) =>
      /^--ref-(radius|control-|icon|sidebar|content|notes|nav-|border-width|divider-width|category-(icon|border))/.test(
        n,
      ),
  ],
  [
    "motion",
    "Tiefe & Bewegung",
    "Dezente Schatten, sichtbarer Tastaturfokus und reduzierte Bewegung.",
    (n) => /^--ref-(shadow|focus|duration|ease|layer)/.test(n),
  ],
];
const tokenNames = [
  ...new Set([...tokenSource.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])),
];
const samplePaper = {
  id: "storybook-paper",
  year: 2026,
  kind: "Demonstration",
  venue: "Research Workbench",
  title: "Wie Menschen persönliche KI-Modelle verstehen und korrigieren",
  authors: "Beispielpublikation · nur für die Komponentenansicht",
  summary:
    "Diese Beispieldaten zeigen, wie ein längerer Kurzüberblick in der Literaturliste lesbar bleibt. Zusammenfassung, Erkenntnisse und eigene Notizen haben jeweils einen klaren Platz.",
  relevance:
    "Das Beispiel zeigt eine Einordnung für das Kapitel zur Gestaltung von Feedback-Interfaces.",
  insights: [
    "Erkenntnisse bleiben direkt in der Liste sichtbar.",
    "Eine Bewertung verändert die Position der Zeile nicht.",
  ],
  evidence:
    "Synthetische Inhalte für die Designprüfung. Keine wissenschaftliche Quelle.",
  publicationSource: { label: "Beispiel" },
  citations: null,
};
const topics = [
  { id: 1, name: "Persönliche KI-Modelle" },
  { id: 8, name: "Feedback und Kontrolle" },
];

function Choice({ label, value, onChange, options, disabled = false }) {
  return (
    <Select value={value} onChange={onChange} disabled={disabled}>
      <Label>{label}</Label>
      <Select.Trigger>
        <Select.Value />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {options.map(([id, text]) => (
            <ListBox.Item key={id} id={id} textValue={text} />
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
function CheckSwitch({ label, checked, onChange, disabled = false }) {
  return (
    <Switch isSelected={checked} onChange={onChange} disabled={disabled}>
      <Switch.Content>
        <Switch.Control />
        <Label>{label}</Label>
      </Switch.Content>
    </Switch>
  );
}
function Tokens({ theme }) {
  const [query, setQuery] = useState(""),
    [copied, setCopied] = useState(""),
    [values, setValues] = useState({});
  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    setValues(
      Object.fromEntries(
        tokenNames.map((n) => [n, css.getPropertyValue(n).trim()]),
      ),
    );
  }, [theme]);
  async function copy(name) {
    try {
      await navigator.clipboard.writeText(`var(${name})`);
      setCopied(name + " kopiert");
    } catch {
      setCopied(
        "Kopieren nicht möglich. Der Tokenname lässt sich direkt markieren.",
      );
    }
  }
  const visible = (n) =>
    !query || `${n} ${values[n]}`.toLowerCase().includes(query.toLowerCase());
  return (
    <>
      <header className="ds-page-header">
        <div>
          <div className="ds-eyebrow">Research Workbench / Foundations</div>
          <h1>Design-Tokens</h1>
          <p>
            Die Werte, aus denen sich die Oberfläche zusammensetzt. Direkt aus
            dem aktiven Theme – in Hell und Dunkel.
          </p>
        </div>
        <span className="ds-version">Attio / 02</span>
      </header>
      <div className="ds-principles">
        <div>
          <Palette />
          <h2>Ruhige Flächen</h2>
          <p>Neutrale Auswahlflächen, helle Konturen und gezielte Farbakzente.</p>
        </div>
        <div>
          <BookOpen />
          <h2>Raum zum Lesen</h2>
          <p>Inter in abgestuften Größen, mit 14px Lesetext und klarer Hierarchie.</p>
        </div>
        <div>
          <SlidersHorizontal />
          <h2>Greifbare Controls</h2>
          <p>Definierte Größen mit sichtbaren Fokus- und Auswahlzuständen.</p>
        </div>
      </div>
      <div className="ds-token-toolbar">
        <SearchField
          label="Tokens durchsuchen"
          placeholder="Token oder Wert suchen …"
          value={query}
          onChange={setQuery}
        />
        <span>
          {tokenGroups.reduce(
            (count, g) =>
              count + tokenNames.filter((n) => g[3](n) && visible(n)).length,
            0,
          )}{" "}
          Tokens
        </span>
      </div>
      {tokenGroups.map(([id, label, description, match]) => {
        const names = tokenNames.filter((n) => match(n) && visible(n));
        return (
          names.length > 0 && (
            <section className="ds-token-section" key={id} id={id}>
              <div className="ds-section-heading">
                <h2>{label}</h2>
                <p>{description}</p>
              </div>
              <div className={"ds-token-grid ds-token-grid--" + id}>
                {names.map((name) => (
                  <button
                    type="button"
                    className="ds-token"
                    key={name}
                    onClick={() => copy(name)}
                    aria-label={name + " kopieren"}
                  >
                    {(id === "palette" || id === "categories") ? (
                      <span
                        className="ds-swatch"
                        style={{ background: `var(${name})` }}
                      />
                    ) : id === "space" ? (
                      <span className="ds-space-sample">
                        <i style={{ width: `var(${name})` }} />
                      </span>
                    ) : id === "type" ? (
                      <span
                        className="ds-type-sample"
                        style={
                          name.startsWith("--ref-text-")
                            ? { fontSize: `var(${name})` }
                            : name.startsWith("--font-")
                              ? { fontFamily: `var(${name})` }
                              : name.startsWith("--ref-weight-")
                                ? { fontWeight: `var(${name})` }
                                : {}
                        }
                      >
                        Ag <span>0123</span>
                      </span>
                    ) : id === "geometry" ? (
                      <span
                        className="ds-geometry-sample"
                        style={
                          name.includes("radius")
                            ? { borderRadius: `var(${name})` }
                            : name.includes("control-")
                              ? { height: `var(${name})` }
                              : {}
                        }
                      />
                    ) : (
                      <span
                        className="ds-motion-sample"
                        style={
                          name.includes("shadow") || name.includes("focus")
                            ? { boxShadow: `var(${name})` }
                            : {}
                        }
                      />
                    )}
                    <span className="ds-token-name">
                      {name}
                      <Copy size={13} />
                    </span>
                    <code>{values[name]}</code>
                  </button>
                ))}
              </div>
            </section>
          )
        );
      })}
      {!tokenNames.some(
        (n) => tokenGroups.some((g) => g[3](n)) && visible(n),
      ) && (
        <div className="ds-empty">
          Keine passenden Tokens.{" "}
          <Button variant="ghost" onPress={() => setQuery("")}>
            Suche zurücksetzen
          </Button>
        </div>
      )}
      <p className="ds-copy-status" role="status">
        {copied}
      </p>
      <aside className="ds-source-note">
        <strong>Herkunft & Anwendung</strong>
        <p>
          Farben, Größen und Inter-Typografie orientieren sich an der geöffneten Attio-Anwendung. Kategoriefarben folgen deiner Bildreferenz. Frühere Layoutreferenz: {" "}
          <a
            href="https://www.figma.com/design/i49HK8iwJc3su8jKmkSupg/reference?node-id=143-2482"
            target="_blank"
            rel="noreferrer"
          >
            Figma-Referenz <ArrowUpRight size={13} />
          </a>
          . Dark Mode und Lesetextabstände sind Anpassungen für diese Anwendung. Die CSS-Datei ist die Quelle; diese Seite liest ihre
          Werte automatisch.
        </p>
        <code>hero-ui/src/reference-tokens.css</code>
      </aside>
    </>
  );
}

function Story({ id, variant, size, disabled, log }) {
  const [query, setQuery] = useState(""),
    [text, setText] = useState(""),
    [selected, setSelected] = useState("related"),
    [checked, setChecked] = useState(false),
    [tab, setTab] = useState("notes"),
    [modal, setModal] = useState(false);
  const [annotation, setAnnotation] = useState({}),
    [archived, setArchived] = useState(false);
  const [mode, setMode] = useState("auto"),
    [sent, setSent] = useState(""),
    [context, setContext] = useState(true),
    [composerBusy, setComposerBusy] = useState(false);
  const [open, setOpen] = useState(true),
    [draft, setDraft] = useState(
      "Correction mechanisms need to be visible and understandable; providing control alone does not ensure understanding.",
    ),
    [decision, setDecision] = useState("pending"),
    [located, setLocated] = useState(true);
  function submit(e) {
    e.preventDefault();
    if (!text.trim() || composerBusy) return;
    setSent(text);
    setText("");
    log("Nachricht lokal abgesendet");
  }
  if (id === "buttons")
    return (
      <div className="ds-demo-stack">
        <div className="ds-demo-line">
          <Button
            variant={variant}
            size={size}
            isDisabled={disabled}
            onPress={() => log("Änderungen gespeichert (Demo)")}
          >
            <Check size={16} />
            Änderungen speichern
          </Button>
          <Button
            variant="secondary"
            size={size}
            isDisabled={disabled}
            onPress={() => log("Auswahl exportiert")}
          >
            Exportieren
            <ArrowUpRight size={16} />
          </Button>
          <Button
            variant="ghost"
            size={size}
            isDisabled={disabled}
            onPress={() => log("Abgebrochen")}
          >
            Abbrechen
          </Button>
        </div>
        <div className="ds-demo-line">
          <Button
            variant="destructive"
            isDisabled={disabled}
            onPress={() => log("Demo-Aktion: entfernen")}
          >
            Entfernen
          </Button>
          <Button isDisabled>Deaktiviert</Button>
          <Button isDisabled aria-busy="true">
            Wird gespeichert …
          </Button>
          <Button
            size="icon"
            variant="secondary"
            aria-label="Kopieren"
            onPress={() => log("Kopieren geklickt")}
          >
            <Copy size={18} />
          </Button>
        </div>
        <p className="ds-demo-hint">
          Hover, gedrückt und Tastaturfokus lassen sich direkt ausprobieren. Tab
          springt nur zu bedienbaren Elementen.
        </p>
      </div>
    );
  if (id === "fields")
    return (
      <div className="ds-form-demo">
        <SearchField
          label="Beispielsuche"
          placeholder="Paper durchsuchen …"
          value={query}
          onChange={(value) => {
            setQuery(value);
            log(value ? "Suche geändert" : "Suche geleert");
          }}
        />
        <TextField value={text} onChange={setText}>
          <Label>Titel</Label>
          <Input disabled={disabled} placeholder="Titel der Publikation" />
        </TextField>
        <TextField>
          <Label>DOI</Label>
          <Input
            defaultValue="10.123"
            aria-invalid="true"
            aria-describedby="ds-doi-error"
          />
          <span id="ds-doi-error" className="ds-field-error">
            Bitte eine vollständige DOI eingeben.
          </span>
        </TextField>
        <TextField>
          <Label>Deaktiviertes Feld</Label>
          <Input
            value="Automatisch aus der Quelle übernommen"
            disabled
            readOnly
          />
        </TextField>
        <TextField>
          <Label>Eigene Notizen</Label>
          <TextArea
            disabled={disabled}
            placeholder="Gedanken, Zitate, offene Fragen …"
          />
        </TextField>
      </div>
    );
  if (id === "selection")
    return (
      <div className="ds-form-demo">
        <Choice
          label="Kapitel"
          value={selected}
          onChange={(v) => {
            setSelected(v);
            log("Kapitel: " + v);
          }}
          disabled={disabled}
          options={[
            ["related", "Forschungsstand"],
            ["methods", "Studienmethodik"],
            ["discussion", "Diskussion"],
          ]}
        />
        <ToggleButtonGroup
          aria-label="Ansicht wählen"
          selectedKeys={new Set([tab])}
          onSelectionChange={(keys) => {
            setTab([...keys][0]);
            log("Ansicht: " + [...keys][0]);
          }}
        >
          <ToggleButton id="notes" disabled={disabled}>
            Paper
          </ToggleButton>
          <ToggleButton id="details" disabled={disabled}>
            Details
          </ToggleButton>
        </ToggleButtonGroup>
        <div>
          <SectionTabs idPrefix="demo" label="Detailansicht" value={tab} onChange={setTab} items={[{id:"notes",label:"Paper"},{id:"details",label:"Details"}]} />
          <div className="ds-tab-panel" role="tabpanel" id="demo-panel-notes" aria-labelledby="demo-tab-notes" hidden={tab!=="notes"}>Original-Abstract und übernommene Fundstellen.</div>
          <div className="ds-tab-panel" role="tabpanel" id="demo-panel-details" aria-labelledby="demo-tab-details" hidden={tab!=="details"}>Bibliografische Angaben, PDF-Version und Literaturangabe.</div>
        </div>
        <CheckSwitch
          label="Bereits evaluiert"
          checked={checked}
          disabled={disabled}
          onChange={(v) => {
            setChecked(v);
            log(v ? "Evaluiert aktiviert" : "Evaluiert deaktiviert");
          }}
        />
        <p className="ds-demo-hint">
          Dropdown mit Pfeiltasten bedienen; Enter wählt, Escape schließt.
          Segmente lassen sich mit den Pfeiltasten wechseln.
        </p>
      </div>
    );
  if (id === "tags")
    return (
      <div className="ds-demo-stack">
        <div className="tags">
          {categoryTones.map(({ tone, label }) => <CategoryChip key={tone} tone={tone}>{label}</CategoryChip>)}
          <CategoryChip ownResearch>Von mir recherchiert</CategoryChip>
        </div>
        <div className="ds-demo-line">
          <span className="personal-score rated">4 / 5</span>
          <span className="ds-status-success">
            <Check size={14} />
            Übernommen
          </span>
          <span className="ds-field-error">Speichern fehlgeschlagen</span>
        </div>
      </div>
    );
  if (id === "publication")
    return (
      <section className="publication-table">
        <PublicationRow
          paper={samplePaper}
          annotation={annotation}
          rating={annotation.rating ?? 4}
          isReviewed={annotation.reviewed}
          isArchived={archived}
          topics={topics}
          topicIds={[1, 8]}
          onSave={(v) => {
            setAnnotation((a) => ({ ...a, ...v }));
            log("Geändert: " + Object.keys(v).join(", "));
          }}
          onOpen={() => log("Publikation öffnen (Demo)")}
          onArchive={() => {
            setArchived((v) => !v);
            log(archived ? "Wiederhergestellt" : "Archiviert");
          }}
        />
      </section>
    );
  if (id === "composer")
    return (
      <div className="ds-demo-stack">
        <div className="ds-demo-line">
          <CheckSwitch
            label="Gedanken anhängen"
            checked={context}
            onChange={setContext}
          />
          <CheckSwitch
            label="Ladezustand"
            checked={composerBusy}
            onChange={setComposerBusy}
          />
        </div>
        <div className="paper-ai ds-composer-demo">
          <PaperComposer
            question={text}
            onChange={setText}
            mode={mode}
            onModeChange={(v) => {
              setMode(v);
              log("Anfragetyp: " + v);
            }}
            onSubmit={submit}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                submit(e);
              }
            }}
            onSettings={() => log("KI-Einstellungen öffnen (Demo)")}
            onClearContext={() => {
              setContext(false);
              log("Kontext entfernt");
            }}
            noteContext={
              context
                ? {
                    label: "Gedanke 1",
                    page: 4,
                    comment: "Wie lassen sich persönliche Modelle korrigieren?",
                  }
                : null
            }
            meta={{}}
            status={{ configured: true, model: "demo" }}
            modelOptions={[["demo", "Demo-Modell"]]}
            changeModel={() => {}}
            busy={composerBusy}
            loading={disabled}
          />
        </div>
        <p className="ds-demo-hint">
          Enter sendet, Shift + Enter fügt eine Zeile ein. Diese Demo nutzt
          keinen KI-Dienst.
        </p>
        {sent && (
          <p className="ds-local-result" role="status">
            <Check size={16} />
            Lokal abgesendet: {sent}
          </p>
        )}
      </div>
    );
  if (id === "citation")
    return (
      <div className="ds-demo-stack">
        <CheckSwitch
          label="Fundstelle im PDF gefunden"
          checked={located}
          onChange={setLocated}
        />
        <CitationProposal
          item={{
            id: "demo",
            index: 1,
            page: 4,
            relation: "qualifies",
            question: "Does correcting a model make its changes understandable?",
            review: decision,
            quote:
              "Beispielpassage: Die Möglichkeit, ein Modell zu korrigieren, bedeutet noch nicht, dass die Änderung für Menschen nachvollziehbar ist.",
          }}
          open={open}
          onOpen={(v) => {
            setOpen(v);
            log("Originalstelle im PDF anzeigen");
          }}
          location={
            located
              ? { id: "demo", rects: [{}] }
              : { id: "demo", error: "Keine passende Textstelle gefunden." }
          }
          draft={draft}
          onDraft={setDraft}
          onAccept={() => {
            setDecision("accepted");
            log("Beleg übernommen");
          }}
          onDismiss={() => {
            setDecision("dismissed");
            log("Beleg verworfen");
          }}
          onRestore={() => {
            setDecision("pending");
            log("Beleg erneut prüfen");
          }}
          accepted={decision === "accepted"}
          busy={disabled}
        />
        <p className="ds-demo-hint">
          Übernehmen ist erst möglich, wenn die Fundstelle gefunden und ein
          Gedanke eingetragen wurde.
        </p>
      </div>
    );
  return (
    <div className="ds-demo-stack">
      <AddPaperDialog
        open={modal}
        onOpenChange={value => { setModal(value); log(value ? "Dialog geöffnet" : "Dialog geschlossen"); }}
        disabled={disabled}
        topics={topics}
        onSubmit={event => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setSent(String(data.get("title")));
          setModal(false);
          log("Paper lokal bestätigt: " + data.get("title"));
        }}
      />
      {sent && <p className="ds-local-result" role="status"><Check size={16} />Lokal bestätigt: {sent}</p>}

      <p className="ds-demo-hint">
        Der echte Dialog zum Hinzufügen einer Publikation. Die Demo speichert nur lokal im Arbeitsspeicher. Escape schließt; der Fokus kehrt zum Auslöser zurück.
      </p>
    </div>
  );
}

function Storybook({ hash }) {
  const requested = hash.split("/")[1];
  const current = stories.find((s) => s[0] === requested) || stories[0];
  const [variant, setVariant] = useState("primary"),
    [size, setSize] = useState("default"),
    [disabled, setDisabled] = useState(false),
    [width, setWidth] = useState("full"),
    [revision, setRevision] = useState(0),
    [events, setEvents] = useState([]);
  useEffect(() => {
    setEvents([]);
    setVariant("primary");
    setSize("default");
    setDisabled(false);
  }, [current[0]]);
  function log(message) {
    setEvents((list) => [message, ...list].slice(0, 5));
  }
  function reset() {
    setRevision((v) => v + 1);
    setEvents([]);
    setDisabled(false);
    setVariant("primary");
    setSize("default");
  }
  return (
    <>
      <header className="ds-page-header">
        <div>
          <div className="ds-eyebrow">
            Research Workbench / Custom Storybook
          </div>
          <h1>Komponenten in Aktion.</h1>
          <p>
            Die echten Bausteine der Anwendung. Ausprobieren, Zustände wechseln
            und das Verhalten vergleichen.
          </p>
        </div>
        <span className="ds-version">{stories.length} Stories</span>
      </header>
      <nav className="ds-story-nav" aria-label="Komponenten auswählen">
        {stories.map(([id, title]) => (
          <a
            key={id}
            href={"#storybook/" + id}
            aria-current={current[0] === id ? "page" : undefined}
          >
            {title}
          </a>
        ))}
      </nav>
      <section className="ds-story">
        <div className="ds-story-heading">
          <div>
            <h2>{current[1]}</h2>
            <p>{current[2]}</p>
          </div>
          <Button variant="ghost" size="sm" onPress={reset}>
            <RotateCcw size={15} />
            Zurücksetzen
          </Button>
        </div>
        <div className="ds-story-controls">
          {current[0] === "buttons" && (
            <>
              <Choice
                label="Variante"
                value={variant}
                onChange={setVariant}
                options={[
                  ["primary", "Primär"],
                  ["secondary", "Kontur"],
                  ["ghost", "Dezent"],
                  ["destructive", "Destruktiv"],
                ]}
              />
              <Choice
                label="Größe"
                value={size}
                onChange={setSize}
                options={[
                  ["sm", "Kompakt · 32"],
                  ["default", "Standard · 36"],
                  ["lg", "Groß · 40"],
                ]}
              />
            </>
          )}
          <Choice
            label="Vorschau-Breite"
            value={width}
            onChange={setWidth}
            options={[
              ["full", "Verfügbarer Platz"],
              ["768", "768px"],
              ["390", "390px"],
            ]}
          />
          {!["tags", "publication"].includes(current[0]) && (
            <CheckSwitch
              label="Deaktiviert"
              checked={disabled}
              onChange={setDisabled}
            />
          )}
        </div>
        <div className="ds-stage" data-width={width}>
          <div
            className="ds-stage-inner"
            style={{ maxWidth: width === "full" ? "100%" : width + "px" }}
          >
            <Story
              key={current[0] + "-" + revision}
              id={current[0]}
              variant={variant}
              size={size}
              disabled={disabled}
              log={log}
            />
          </div>
        </div>
        <div className="ds-story-footer">
          <code>{current[3]}</code>
          <span>Lokale Demo · kein Speichern in der Bibliothek</span>
        </div>
      </section>
      <section className="ds-events" aria-label="Interaktionsprotokoll">
        <div className="ds-section-heading">
          <h2>Interaktionen</h2>
          <p>Was die Komponente gerade ausgelöst hat.</p>
        </div>
        <ol aria-live="polite">
          {events.length ? (
            events.map((event, i) => (
              <li key={i}>
                <span>{String(events.length - i).padStart(2, "0")}</span>
                {event}
              </li>
            ))
          ) : (
            <li className="ds-events-empty">
              Noch keine Interaktion. Probiere die Komponente oben aus.
            </li>
          )}
        </ol>
      </section>
    </>
  );
}

export default function DesignWorkbench({ hash }) {
  const [theme, setTheme] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("masterarbeit-theme")) || "light";
    } catch {
      return "light";
    }
  });
  const isStories = hash.startsWith("#storybook");
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("masterarbeit-theme", JSON.stringify(theme));
    } catch {}
  }, [theme]);
  useEffect(() => {
    document.title = isStories
      ? "Komponenten · Research Workbench"
      : "Designsystem · Research Workbench";
    window.scrollTo(0, 0);
    return () => {
      document.title = "Research Workbench";
    };
  }, [isStories]);
  return (
    <div className={"ds-workbench " + theme}>
      <a
        className="skip-link"
        href="#ds-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("ds-content")?.focus();
        }}
      >
        Zum Inhalt springen
      </a>
      <aside className="ds-sidebar">
        <a className="ds-back" href="#literatur">
          <ArrowLeft size={16} />
          Zur Bibliothek
        </a>
        <div className="ds-brand">
          <span className="ds-brand-mark">
            <Layers size={23} />
          </span>
          <strong>
            Research Workbench<small>Designsystem</small>
          </strong>
        </div>
        <nav aria-label="Designsystem">
          <a
            href="#design-system"
            aria-current={!isStories ? "page" : undefined}
          >
            <Palette size={18} />
            Foundations
          </a>
          <a href="#storybook" aria-current={isStories ? "page" : undefined}>
            <Layers size={18} />
            Komponenten<span>08</span>
          </a>
        </nav>
        <div className="ds-sidebar-note">
          <span>Referenzbasiert.</span>
          <p>Ein gemeinsames System für Literatur, Notizen und Gespräche.</p>
        </div>
        <div className="ds-sidebar-bottom">
          <Button
            variant="secondary"
            onPress={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
          >
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}{" "}
            {theme === "light" ? "Dunkle Ansicht" : "Helle Ansicht"}
          </Button>
          <small>Inter · Attio-Kategoriefarben</small>
        </div>
      </aside>
      <main id="ds-content" tabIndex={-1}>
        {isStories ? <Storybook hash={hash} /> : <Tokens theme={theme} />}
      </main>
    </div>
  );
}

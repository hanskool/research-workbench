import React from "react";
import {paperOverview} from "../paperOverview.js";
import {Popover,PopoverTrigger,PopoverContent} from "./ui/popover";
import CategoryChip from "./CategoryChip.jsx";
import { ArrowUpRight } from "lucide-react";
import { Button, TextField, TextArea, Label, Switch } from "./reui.jsx";
const safe = (u) => {
  try {
    const url = new URL(u);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
};
export default function PublicationRow({
  paper: p,
  annotation = {},
  rating,
  isReviewed = false,
  thoughts = [],
  isArchived = false,
  topicIds = [],
  topics = [],
  topic = "",
  server = false,
  onSave,
  onOpen,
  onArchive,
}) {
  const overview=paperOverview(p,annotation);
  const orderedTopics = [...new Set(topicIds)].sort((a,b) => Number(+topic===b)-Number(+topic===a));
  const visibleTopics = orderedTopics.slice(0, p.userResearch ? 4 : 5);
  const extraTopics = orderedTopics.slice(visibleTopics.length);
  return (
    <article className="paper">
      <div className="paper-content">
        <div className="meta">
          <div className="publication-source">
            <span>{p.publicationSource?.label || p.venue || "Quelle noch offen"}</span>
            {p.publicationSource?.type === "Preprint-Plattform" && <span>Preprint</span>}
          </div>
          <span>{[p.year, p.kind, p.venue].filter(Boolean).join(" · ")}</span>
        </div>
        <h2>
          <Button
            id={"paper-title-" + p.id}
            className="paper-title-link"
            variant="ghost"
            onPress={() => onOpen()}
          >
            {p.title}
          </Button>
        </h2>
        <p className="authors">{p.authors}</p>
        <div className="tags">
          {p.userResearch && (
            <CategoryChip ownResearch>
              Von mir recherchiert
            </CategoryChip>
          )}
          {visibleTopics.map((id) => (
            <CategoryChip
              key={id}
              topicId={id}
              className={+topic === id ? 'is-current-topic' : ''}
            >
              {topics.find((t) => t.id === id)?.name}
            </CategoryChip>
          ))}
          {extraTopics.length>0&&<Popover><PopoverTrigger asChild><Button variant="ghost" size="sm" className="tags-overflow" aria-label={`${extraTopics.length} weitere Themen für ${p.title}`}>+ {extraTopics.length} weitere</Button></PopoverTrigger><PopoverContent align="start" className="tags-overflow-popover"><h3>Weitere Themen</h3><div className="tags">{extraTopics.map(id=><CategoryChip key={id} topicId={id}>{topics.find(t=>t.id===id)?.name}</CategoryChip>)}</div></PopoverContent></Popover>}
        </div>
        {p.overviewStatus==='pending'&&<p className="overview-pending-summary">KI-Einordnung noch offen. Öffne das Paper, um PDF und KI-Verbindung zu ergänzen.</p>}
        <div className="reading-grid">
          <section>
            <h3>Kurzüberblick</h3>
            <p>{overview.summary}</p>
            <h3>Relevanz für meine Arbeit</h3>
            <p>{overview.relevance}</p>
          </section>
          <section>
            <h3>Kerngedanken & Ergebnisse</h3>
            <ul>
              {overview.insights.split('\n').filter(x=>x.trim()).map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          </section>
        </div>
        <p className="evidence publication-source-summary"><span>{p.publicationSource?.label||p.venue||'Quelle offen'}</span>{safe(p.url)&&<a href={safe(p.url)} target="_blank" rel="noreferrer">Originalquelle ↗</a>}{safe(p.evidenceUrl)&&p.evidenceUrl!==p.url&&<a href={safe(p.evidenceUrl)} target="_blank" rel="noreferrer">Quelle ↗</a>}</p>
      </div>
      <div className="paper-notes">
        <div className="rating-heading">
          <h3>Deine Wertung</h3>

        </div>
        <div className="ratings">
          {[1, 2, 3, 4, 5].map((n) => (
            <Button
              key={n}
              size="sm"
              variant={rating === n ? "primary" : "secondary"}
              aria-label={n + " von 5 für " + p.title}
              aria-pressed={rating === n}
              onPress={() =>
                onSave({ rating: annotation.rating === n ? null : n })
              }
            >
              {n}
            </Button>
          ))}
        </div>
        <div className="metrics publication-citations">
          <div>
            <span>Zitationen</span>
            <strong>
              {safe(p.citationUrl) ? <a
                className="citation-count-link"
                href={safe(p.citationUrl)} target="_blank" rel="noreferrer"
                aria-label={`${p.citations == null ? "Zitationen" : p.citations + " Zitationen"} bei ${p.citationSource || "der Quelle"} öffnen`}
                title={[p.citationSource, p.citationDate].filter(Boolean).join(" · ")}
              >
                {p.citations == null ? "Unbekannt" : p.citations.toLocaleString("de-DE")}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a> : <>
              {p.citations == null
                ? "Unbekannt"
                : p.citations.toLocaleString("de-DE")}
              </>}
            </strong>
          </div>
        </div>
        <Switch
          className="review-toggle"
          size="sm"
          isSelected={isReviewed}
          onChange={(value) => onSave({ reviewed: value })}
          aria-label={"Paper evaluiert: " + p.title}
        >
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            <Label>Bereits evaluiert</Label>
          </Switch.Content>
        </Switch>
        {thoughts.length > 0 && (
          <Button
            className="thought-activity"
            variant="ghost"
            size="sm"
            onPress={() => onOpen()}
          >{`${thoughts.length} ${thoughts.length === 1 ? "Gedanke" : "Gedanken"} · PDF-S. ${[...new Set(thoughts.map((h) => h.page))].sort((a, b) => a - b).join(", ")}`}</Button>
        )}
        <TextField
          value={annotation.note || ""}
          onChange={(v) => onSave({ note: v })}
        >
          <Label>Deine offenen Fragen</Label>
          <TextArea rows={4} placeholder="Deine offenen Fragen …" />
        </TextField>
        <small>
          {server
            ? "Wird automatisch im Projektordner gespeichert."
            : "Wird automatisch in diesem Browser gespeichert."}
        </small>
        <div className="paper-row-actions">
          <Button
            className={isArchived ? "restore-action" : "archive-action"}
            variant="ghost"
            size="sm"
            onPress={() => onArchive()}
            aria-label={
              (isArchived ? "Wiederherstellen: " : "Archivieren: ") + p.title
            }
          >
            {isArchived ? "Wiederherstellen" : "Archivieren"}
          </Button>
          <Button
            className="open-paper-action"
            size="sm"
            onPress={() => onOpen()}
            aria-label={"Öffnen: " + p.title}
          >
            Öffnen
          </Button>
        </div>
      </div>
    </article>
  );
}

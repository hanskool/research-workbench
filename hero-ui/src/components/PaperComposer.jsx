import React, { useLayoutEffect, useRef } from "react";
import { Button, TextField, TextArea, Select, ListBox } from "./reui.jsx";
import {
  ArrowUp,
  Settings2,
  MessageSquare,
  X,
  LoaderCircle,
} from "lucide-react";
const reasoning = (id) => /^(gpt-[56]|o[134])/.test(id || "");
function Choice({ label, value, onChange, options, disabled, className = "" }) {
  return (
    <Select
      className={"ai-choice " + className}
      value={value}
      onChange={onChange}
      disabled={disabled}
    >
      <Select.Trigger aria-label={label}>
        <Select.Value />
      </Select.Trigger>
      <Select.Popover className="ai-choice-popover">
        <ListBox>
          {options.map(([id, text]) => (
            <ListBox.Item key={id} id={id} textValue={text} />
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

export default function PaperComposer({
  question,
  onChange,
  onSubmit,
  onKeyDown,
  onSettings,
  onClearContext,
  noteContext,
  composerInput,
  busy = false,
  loading = false,
  server = true,
  connecting = false,
  meta,
  status,
  modelOptions = [],
  changeModel,
}) {
  const localInput = useRef(null);
  useLayoutEffect(() => {
    const input = localInput.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 180)}px`;
  }, [question]);
  return (
    <form className="paper-ai-composer" onSubmit={onSubmit}>
      {noteContext && (
        <div className="ai-context-chip">
          <MessageSquare size={14} />
          <span title={noteContext.comment}>
            {noteContext.label} · PDF-S. {noteContext.page}
            <small>{noteContext.comment || "Markierte Textstelle"}</small>
          </span>
          <Button
            variant="ghost"
            size="sm"
            onPress={() => onClearContext()}
            aria-label="Gedanken aus der Anfrage entfernen"
          >
            <X size={14} />
          </Button>
        </div>
      )}
      <TextField
        value={question}
        onChange={onChange}
        aria-label="Fundstellen suchen"
      >
        <TextArea
          ref={(node) => {
            localInput.current = node;
            if (typeof composerInput === "function") composerInput(node);
            else if (composerInput) composerInput.current = node;
          }}
          rows={2}
          maxLength={6000}
          disabled={busy || loading || !server}
          placeholder="Welche Aussage oder Frage möchtest du im Paper prüfen?"
          onKeyDown={onKeyDown}
        />
      </TextField>
      <div className="paper-ai-composer-tools">
        <div className="paper-ai-options">
          <span className="evidence-composer-label">Fundstellen</span>
          {!status?.configured && <Button variant="secondary" size="sm" className="model-connect-choice" onPress={onSettings} isDisabled={!server||busy}>Modell wählen</Button>}
          {status?.configured && (
            <Choice
              label="KI-Modell"
              value={status.model}
              onChange={changeModel}
              options={modelOptions}
              disabled={busy || connecting}
            />
          )}
          {status?.configured && reasoning(status.model) && (
            <Choice
              label="Denkaufwand"
              value={status.effort || "medium"}
              onChange={(value) => changeModel(status.model, value)}
              options={[
                ["low", "Niedrig"],
                ["medium", "Mittel"],
                ["high", "Hoch"],
              ]}
              disabled={busy || connecting}
            />
          )}
        </div>
        <div className="paper-ai-send">
          <Button
            variant="ghost"
            size="sm"
            onPress={onSettings}
            isDisabled={!server || busy}
            aria-label="KI-Einstellungen"
          >
            <Settings2 size={16} />
          </Button>
          <Button
            type="submit"
            className="paper-ai-submit"
            isDisabled={
              busy ||
              connecting ||
              loading ||
              !server ||
              !question.trim() ||
              (!meta && status?.configured)
            }
            aria-label="Nachricht senden"
            title={busy ? "Antwort wird erstellt" : "Nachricht senden · Enter"}
            aria-busy={busy}
          >
            {busy ? (
              <LoaderCircle size={17} className="ai-spinning" />
            ) : (
              <ArrowUp size={18} />
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}

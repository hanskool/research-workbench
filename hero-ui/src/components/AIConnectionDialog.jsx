import React from "react";
import { Settings2 } from "lucide-react";
import { Modal, Button, TextField, Label, Input, Select, ListBox } from "./reui.jsx";

export default function AIConnectionDialog({ open, onOpenChange, status, secret, onSecret, onSubmit, onDisconnect, busy, error, models = [], onModel, returnFocusRef }) {
  return <Modal isOpen={open} onOpenChange={value => { if (!busy) { onOpenChange(value); if (!value) onSecret(""); } }}>
    <Modal.Backdrop><Modal.Container><Modal.Dialog className="ai-connection-dialog" onCloseAutoFocus={event => { if (returnFocusRef?.current?.isConnected) { event.preventDefault(); returnFocusRef.current.focus(); } }} aria-describedby="ai-connection-description">
      <Modal.CloseTrigger aria-label="KI-Einstellungen schließen" disabled={busy} />
      <Modal.Header><Modal.Heading><Settings2 size={16} />{status?.configured ? "KI-Einstellungen" : "KI für Fundstellen verbinden"}</Modal.Heading></Modal.Header>
      <form onSubmit={onSubmit}>
        <Modal.Body>
          <p id="ai-connection-description">Verbinde dein OpenAI-Konto, um Fragen zum Paper zu stellen und Fundstellen im Original zu prüfen.</p>
          {error && <p className="paper-entry-error" role="alert">{error}</p>}
          <TextField value={secret} onChange={onSecret}><Label>OpenAI-API-Schlüssel</Label><Input autoFocus type="password" autoComplete="off" disabled={busy} placeholder={status?.configured ? "Gespeichert · leer lassen zum Beibehalten" : "sk-…"} /></TextField>
          {status?.configured && <Select value={status.model} onChange={onModel} disabled={busy}><Label>Modell</Label><Select.Trigger><Select.Value /></Select.Trigger><Select.Popover><ListBox>{models.map(([id,label]) => <ListBox.Item key={id} id={id} textValue={label} />)}</ListBox></Select.Popover></Select>}
          <p className="ai-connection-privacy">Dein Schlüssel liegt im macOS-Schlüsselbund. Erst beim Absenden werden PDF-Text und Gespräch an OpenAI gesendet. Die Abrechnung erfolgt über dein API-Konto.</p>
        </Modal.Body>
        <Modal.Footer>
          {status?.configured && <Button className="ai-disconnect" variant="ghost" size="sm" onPress={onDisconnect} isDisabled={busy}>Zugang entfernen</Button>}
          <Button variant="secondary" size="sm" onPress={() => { onOpenChange(false); onSecret(""); }} isDisabled={busy}>Abbrechen</Button>
          <Button type="submit" size="sm" isDisabled={busy || (!secret && !status?.configured)}>{busy ? "Verbindet …" : status?.configured ? "Speichern" : "Verbinden"}</Button>
        </Modal.Footer>
      </form>
    </Modal.Dialog></Modal.Container></Modal.Backdrop>
  </Modal>;
}

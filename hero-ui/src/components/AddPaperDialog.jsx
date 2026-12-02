import React,{useState,useEffect,useId} from "react";
import { Plus, FileText, Upload } from "lucide-react";
import { Button, Modal, TextField, Label, Input } from "./reui.jsx";

/** Same form in the library and workbench; persistence belongs to the caller. */
export default function AddPaperDialog({ open, onOpenChange, onSubmit, topics = [], busy = false, error = "", disabled = false }) {
  const [filename,setFilename]=useState('');const uploadId=useId();
  useEffect(()=>{if(!open)setFilename('')},[open]);
  return (
    <Modal isOpen={open} onOpenChange={(value) => { if (!busy) onOpenChange(value); }}>
      <Button className="add-paper-action" size="sm" isDisabled={disabled}><Plus size={16} />Paper hinzufügen</Button>
      <Modal.Backdrop><Modal.Container>
        <Modal.Dialog className="add-paper-dialog" aria-describedby="add-paper-description">
          <Modal.CloseTrigger aria-label="Dialog schließen" disabled={busy} />
          <Modal.Header><Modal.Heading><FileText size={16} />Paper hinzufügen</Modal.Heading></Modal.Header>
          <form onSubmit={onSubmit} className="paper-entry-form" aria-busy={busy}>
            <Modal.Body>
              <p id="add-paper-description">Vorhandene Paper öffnen wir direkt, ohne einen zweiten Eintrag.</p>
              {error && <p className="paper-entry-error" role="alert">{error}</p>}
              <TextField name="title" isRequired><Label>Titel <span className="field-required">*</span></Label><Input autoFocus required placeholder="Titel der Publikation" disabled={busy} /></TextField>
              <div className="paper-entry-grid">
                <TextField name="authors"><Label>Autoren</Label><Input placeholder="Namen mit ; trennen" disabled={busy} /></TextField>
                <TextField name="year"><Label>Jahr</Label><Input type="number" placeholder="2026" disabled={busy} /></TextField>
                <TextField name="doi"><Label>DOI</Label><Input placeholder="10.1145/…" disabled={busy} /></TextField>
                <TextField name="url"><Label>Link</Label><Input type="url" placeholder="https://…" disabled={busy} /></TextField>
              </div>
              <div className="paper-entry-file-section"><label className="label" htmlFor={uploadId}>Datei-Upload</label><label className="paper-entry-upload" htmlFor={uploadId}><Upload size={24} aria-hidden="true"/><strong>{filename||'PDF anhängen'}</strong><small>Optional · PDF · maximal 30 MB</small><span className="paper-upload-pick">Datei auswählen</span><input id={uploadId} type="file" name="pdf" accept="application/pdf,.pdf" disabled={busy} onChange={e=>setFilename(e.target.files?.[0]?.name||'')} /></label></div>

            </Modal.Body>
            <Modal.Footer><p className="paper-entry-ai-hint">Mit PDF und verbundener KI wird beim Speichern der PDF-Text zur Einordnung an OpenAI gesendet. Andernfalls bleibt die Einordnung offen.</p><Button variant="secondary" size="sm" isDisabled={busy} onPress={() => onOpenChange(false)}>Abbrechen</Button><Button type="submit" size="sm" isDisabled={busy}>{busy ? "Prüft & ordnet ein …" : "Paper speichern"}</Button></Modal.Footer>
          </form>
        </Modal.Dialog>
      </Modal.Container></Modal.Backdrop>
    </Modal>
  );
}

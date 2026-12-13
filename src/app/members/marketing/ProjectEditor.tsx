"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Btn, Field, Input, Modal, Select, TextArea } from "@/components/members/ui";
import { loadDetails, type ProjectChanges, type ProjectDetails, type TrackerDeliverable, type TrackerOptions, type TrackerProject, type TrackerWrite } from "@/lib/members/tracker";
import DeliverableRow from "./DeliverableRow";
import DetailFields from "./DetailFields";

const BLANK_DELIVERABLE = { title: "", assignedTo: "", due: "" };

export default function ProjectEditor({ project, deliverables, options, deliverableStatuses, canEdit, onSave, onClose }: {
  project: TrackerProject;
  deliverables: TrackerDeliverable[];
  options: TrackerOptions;
  deliverableStatuses: string[];
  canEdit: boolean;
  onSave: (write: TrackerWrite) => Promise<void>;
  onClose: () => void;
}) {
  const [edits, setEdits] = useState<ProjectChanges>({});
  const [draft, setDraft] = useState(BLANK_DELIVERABLE);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null);

  const [showDetails, setShowDetails] = useState(false);
  const [details, setDetails] = useState<ProjectDetails | null>(null);
  const [detailsFailed, setDetailsFailed] = useState(false);
  const { tab, business, version } = project;

  useEffect(() => {
    if (!showDetails) return;
    let current = true;
    setDetailsFailed(false);
    loadDetails(tab, business).then(
      (loaded) => { if (current) setDetails(loaded.fields); },
      () => { if (current) setDetailsFailed(true); },
    );
    return () => { current = false; };
  }, [showDetails, tab, business, version]);

  const saved: ProjectChanges = { ...details, status: project.status, overseer: project.overseer, nextStep: project.nextStep };
  const set = (field: keyof ProjectChanges, value: string) => setEdits((current) => ({ ...current, [field]: value }));
  const changes = Object.fromEntries(Object.entries(edits).filter(([field, value]) =>
    field === "note" || field === "checkIn" ? value.trim() : value !== saved[field as keyof ProjectChanges],
  )) as ProjectChanges;

  const run = async (write: TrackerWrite, done: string, after: () => void) => {
    setBusy(true);
    setMessage(null);
    try {
      await onSave(write);
      after();
      setMessage({ text: done, failed: false });
    } catch (caught) {
      setMessage({ text: caught instanceof Error ? caught.message : "Nothing was saved.", failed: true });
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run({ action: "update", tab: project.tab, business: project.business, version: project.version, changes }, "Saved to the sheet.", () => setEdits({}));
  };

  const addDeliverable = () =>
    void run({ action: "addDeliverable", business: project.business, ...draft }, "Deliverable added.", () => setDraft(BLANK_DELIVERABLE));

  return (
    <Modal open onClose={onClose} title={project.business}>
      <div className="space-y-5">
        <p className="text-xs text-white/60">
          {[project.focus, project.owner && `Owner: ${project.owner}`, project.students.length && `Students: ${project.students.join(", ")}`].filter(Boolean).join(" · ")}
          {project.wants && <span className="mt-1 block">{project.wants}</span>}
        </p>
        {message && <p role={message.failed ? "alert" : "status"} className={`text-xs ${message.failed ? "text-red-400" : "text-green-400"}`}>{message.text}</p>}

        <form onSubmit={submit}>
          <fieldset disabled={!canEdit || busy} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Status">
                <Select value={edits.status ?? project.status} onChange={(event) => set("status", event.target.value)}>
                  {!project.status && <option value="">— Select —</option>}
                  {options.status.map((status) => <option key={status} value={status}>{status}</option>)}
                </Select>
              </Field>
              {project.hasOverseer && (
                <Field label="Overseer">
                  <Select value={edits.overseer ?? project.overseer} onChange={(event) => set("overseer", event.target.value)} options={options.overseer} emptyLabel="No overseer" />
                </Field>
              )}
            </div>
            <Field label="Next step">
              <Input maxLength={500} value={edits.nextStep ?? project.nextStep} onChange={(event) => set("nextStep", event.target.value)} />
            </Field>
            <Field label="Add a note">
              <TextArea rows={2} maxLength={2000} placeholder="What happened? Today's date is added for you." value={edits.note ?? ""} onChange={(event) => set("note", event.target.value)} />
            </Field>
            {project.checkInLabel && (
              <Field label={project.checkInLabel}>
                <TextArea rows={2} maxLength={2000} placeholder={project.checkIn || "How is it going this week?"} value={edits.checkIn ?? ""} onChange={(event) => set("checkIn", event.target.value)} />
              </Field>
            )}
            <Btn type="button" size="sm" aria-expanded={showDetails} onClick={() => setShowDetails((shown) => !shown)}>Contacts and details</Btn>
            {showDetails && (details
              ? <DetailFields keys={options.details} values={{ ...details, ...edits }} onChange={set} />
              : <p role={detailsFailed ? "alert" : "status"} className="text-xs text-white/60">{detailsFailed ? "The details didn't load. Close this section and open it again." : "Loading…"}</p>)}
            <div><Btn type="submit" variant="primary" disabled={Object.keys(changes).length === 0}>{busy ? "Saving…" : "Save"}</Btn></div>
          </fieldset>
        </form>

        <section aria-label="Deliverables" className="border-t border-white/8 pt-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/60">Deliverables</h3>
          {deliverables.length === 0 && <p className="text-xs text-white/45">None yet.</p>}
          <ul className="space-y-2">
            {deliverables.map((item) => (
              <DeliverableRow
                key={Object.values(item).join("|")}
                item={item}
                students={project.students}
                statuses={deliverableStatuses}
                disabled={!canEdit || busy}
                onSave={(next, expected, after) => void run({ action: "updateDeliverable", id: item.id, ...next, expected }, "Deliverable updated.", after)}
              />
            ))}
          </ul>
          {canEdit && (
            <fieldset disabled={busy} className="mt-3 grid gap-2 sm:grid-cols-[2fr_1.2fr_1fr_auto]">
              <Input aria-label="New deliverable" placeholder="New deliverable" maxLength={300} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
              <Select aria-label="Assigned to" value={draft.assignedTo} onChange={(event) => setDraft({ ...draft, assignedTo: event.target.value })} options={project.students} emptyLabel="Assign to" />
              <Input aria-label="Due date" type="date" value={draft.due} onChange={(event) => setDraft({ ...draft, due: event.target.value })} />
              <Btn type="button" disabled={!draft.title.trim()} onClick={addDeliverable}>Add</Btn>
            </fieldset>
          )}
        </section>

        <section aria-label="Notes" className="border-t border-white/8 pt-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/60">Notes</h3>
          {project.notes.length === 0 ? <p className="text-xs text-white/45">None yet.</p> : (
            <ul className="max-h-52 space-y-1 overflow-y-auto text-xs text-white/70">
              {[...project.notes].reverse().map((note, index) => <li key={`${index}-${note}`}>{note}</li>)}
            </ul>
          )}
        </section>
      </div>
    </Modal>
  );
}

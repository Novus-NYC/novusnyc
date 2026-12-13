"use client";

import { useState, type FormEvent } from "react";
import { Btn, Field, Input, Modal, Select, TextArea } from "@/components/members/ui";
import type { Lead, ProjectChanges, TrackerOptions, TrackerWrite } from "@/lib/members/tracker";
import DetailFields from "./DetailFields";

export default function AddProject({ options, start, onSave, onClose }: {
  options: Record<string, TrackerOptions>;
  start?: { business: string; fields: Omit<ProjectChanges, "checkIn">; lead: Lead };
  onSave: (write: TrackerWrite) => Promise<void>;
  onClose: () => void;
}) {
  const tabs = Object.keys(options);
  const [tab, setTab] = useState(tabs[0]);
  const [business, setBusiness] = useState(start?.business ?? "");
  const [fields, setFields] = useState<Omit<ProjectChanges, "checkIn">>(start?.fields ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const option = options[tab];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const allowed: string[] = ["status", "nextStep", "note", ...(option.overseer.length ? ["overseer"] : []), ...option.details];
    const kept = Object.fromEntries(Object.entries(fields).filter(([key, value]) => allowed.includes(key) && value?.trim()));
    try {
      await onSave({ action: "addProject", tab, business, fields: kept, ...(start && { lead: start.lead }) });
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Nothing was saved.");
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={start ? "Make it a project" : "Add a project"}>
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="space-y-4">
          {start && <p className="text-xs text-white/60">This moves the lead out of Open Leads. Its notes come with it.</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Business" required>
              <Input required maxLength={300} value={business} onChange={(event) => setBusiness(event.target.value)} />
            </Field>
            <Field label="Tab in the sheet">
              <Select value={tab} onChange={(event) => setTab(event.target.value)}>
                {tabs.map((name) => <option key={name} value={name}>{name}</option>)}
              </Select>
            </Field>
            <Field label="Status" required>
              <Select required value={fields.status ?? ""} onChange={(event) => setFields({ ...fields, status: event.target.value })} options={option.status} />
            </Field>
            {option.overseer.length > 0 && (
              <Field label="Overseer">
                <Select value={fields.overseer ?? ""} onChange={(event) => setFields({ ...fields, overseer: event.target.value })} options={option.overseer} emptyLabel="No overseer" />
              </Field>
            )}
          </div>
          <DetailFields keys={option.details} values={fields} onChange={(key, value) => setFields({ ...fields, [key]: value })} />
          <Field label="Next step">
            <Input maxLength={500} value={fields.nextStep ?? ""} onChange={(event) => setFields({ ...fields, nextStep: event.target.value })} />
          </Field>
          <Field label={start ? "Add a note" : "First note"}>
            <TextArea rows={2} maxLength={2000} placeholder="What happened? Today's date is added for you." value={fields.note ?? ""} onChange={(event) => setFields({ ...fields, note: event.target.value })} />
          </Field>
          {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
          <Btn type="submit" variant="primary">{busy ? "Adding…" : "Add to the sheet"}</Btn>
        </fieldset>
      </form>
    </Modal>
  );
}

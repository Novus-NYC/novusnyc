"use client";

import { useState } from "react";
import { Btn, Field, Input, Select } from "@/components/members/ui";
import { isOverdue, type DeliverableFields, type TrackerDeliverable } from "@/lib/members/tracker";

export default function DeliverableRow({ item, students, statuses, disabled, onSave }: {
  item: TrackerDeliverable;
  students: string[];
  statuses: string[];
  disabled: boolean;
  onSave: (next: DeliverableFields, expected: DeliverableFields, after: () => void) => void;
}) {
  const [draft, setDraft] = useState<{ next: DeliverableFields; from: DeliverableFields } | null>(null);
  const current: DeliverableFields = { title: item.title, assignedTo: item.assignedTo, due: item.due, status: item.status, link: item.link };
  const people = [...new Set([...students, item.assignedTo])].filter(Boolean);
  const change = (patch: Partial<DeliverableFields>) => setDraft((open) => open && { ...open, next: { ...open.next, ...patch } });

  return (
    <li>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 text-xs text-white/80">
          {item.link ? <a href={item.link} target="_blank" rel="noopener noreferrer" className="underline">{item.title}</a> : item.title}
          <p className={`text-[11px] ${isOverdue(item, new Date()) ? "text-red-400" : "text-white/45"}`}>
            {[item.assignedTo, item.due && `due ${item.due}`].filter(Boolean).join(" · ") || "Unassigned"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="w-32">
            <Select aria-label={`Status of ${item.title}`} disabled={disabled || !!draft} value={item.status} onChange={(event) => onSave({ ...current, status: event.target.value }, current, () => undefined)}>
              {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
            </Select>
          </div>
          <Btn type="button" size="sm" variant="ghost" disabled={disabled} aria-expanded={!!draft} onClick={() => setDraft(draft ? null : { next: current, from: current })}>
            {draft ? "Cancel" : "Edit"}
          </Btn>
        </div>
      </div>
      {draft && (
        <fieldset disabled={disabled} className="mt-2 grid gap-3 rounded-lg border border-white/10 p-3 sm:grid-cols-2">
          <Field label="Deliverable"><Input maxLength={300} value={draft.next.title} onChange={(event) => change({ title: event.target.value })} /></Field>
          <Field label="Link"><Input type="url" maxLength={1000} placeholder="https://" value={draft.next.link} onChange={(event) => change({ link: event.target.value })} /></Field>
          <Field label="Assigned to"><Select value={draft.next.assignedTo} onChange={(event) => change({ assignedTo: event.target.value })} options={people} emptyLabel="Nobody" /></Field>
          <Field label="Due"><Input type="date" value={draft.next.due} onChange={(event) => change({ due: event.target.value })} /></Field>
          <div><Btn type="button" size="sm" variant="primary" disabled={!draft.next.title.trim()} onClick={() => onSave(draft.next, draft.from, () => setDraft(null))}>Save deliverable</Btn></div>
        </fieldset>
      )}
    </li>
  );
}

"use client";

import { useState } from "react";
import { Btn } from "@/components/members/ui";
import type { TrackerChange, TrackerWrite } from "@/lib/members/tracker";

export default function RecentChanges({ changes, canUndo, nameOf = (record) => record, onSave }: {
  changes: TrackerChange[];
  canUndo: boolean;
  nameOf?: (record: string) => string;
  onSave: (write: TrackerWrite) => Promise<void>;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const undo = async (id: string) => {
    setNote("");
    setBusy(true);
    try {
      await onSave({ action: "undo", id });
      setNote("Change undone.");
    } catch (caught) {
      setNote(caught instanceof Error ? caught.message : "That change wasn't undone.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Recent changes" className="mb-5 rounded-xl border border-white/10 bg-[#13161D] p-4">
      {note && <p role="status" className="mb-2 text-xs text-white/70">{note}</p>}
      {changes.length === 0 ? <p className="text-xs text-white/45">No changes from the portal yet.</p> : (
        <ul className="space-y-1.5">
          {changes.map((change) => (
            <li key={change.id} className="flex flex-wrap items-center gap-x-3 text-xs text-white/70">
              <span className="text-white/45">{change.when}</span>
              <span>{change.who} · {change.field} · {nameOf(change.record)}</span>
              {change.undone ? <span className="text-white/40">Undone</span>
                : canUndo && change.field !== "Added" && <Btn size="sm" variant="ghost" disabled={busy} onClick={() => void undo(change.id)}>Undo</Btn>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

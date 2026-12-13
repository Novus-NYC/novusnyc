"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { Btn, Field, Input, LoadError, Modal, Select, SkeletonRows, TextArea, useConfirm } from "@/components/members/ui";
import { loadRow, type SheetCells, type SheetColumn, type SheetList, type TrackerWrite } from "@/lib/members/tracker";

const LONG = 60;

function CellInput({ column, value, long, listId, onChange, ...field }: {
  column: SheetColumn;
  value: string;
  long: boolean;
  listId: string;
  onChange: (value: string) => void;
  required?: boolean;
  id?: string;
}) {
  if (column.fixed) return <Select {...field} value={value} onChange={(event) => onChange(event.target.value)} options={column.options} emptyLabel="Blank" />;
  if (long) {
    return <TextArea {...field} rows={3} maxLength={2000} value={value} onChange={(event) => onChange(event.target.value)} />;
  }
  return (
    <>
      <Input {...field} maxLength={column.name === "Number" ? 40 : 2000} list={column.options.length ? listId : undefined} value={value} onChange={(event) => onChange(event.target.value)} />
      {column.options.length > 0 && <datalist id={listId}>{column.options.map((option) => <option key={option} value={option} />)}</datalist>}
    </>
  );
}

export default function RowEditor({ list, rowKey, columns, canEdit, onSave, onClose, onStartProject }: {
  list: SheetList;
  rowKey: string | null;
  columns: SheetColumn[];
  canEdit: boolean;
  onSave: (write: TrackerWrite) => Promise<void>;
  onClose: () => void;
  onStartProject: (row: { version: string; cells: SheetCells }) => Promise<void>;
}) {
  const [row, setRow] = useState<{ version: string; cells: SheetCells } | null>(rowKey === null ? { version: "", cells: {} } : null);
  const [edits, setEdits] = useState<SheetCells>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const { ask, Dialog } = useConfirm();
  const ids = useId();

  useEffect(() => {
    if (rowKey === null) return;
    let current = true;
    setFailed(false);
    loadRow(list.tab, rowKey).then(
      (loaded) => { if (current) setRow(loaded); },
      () => { if (current) setFailed(true); },
    );
    return () => { current = false; };
  }, [attempt, list.tab, rowKey]);

  const keyColumn = columns[0].name;
  const hasNotes = columns.some((column) => column.name === "Notes");
  const changed = Object.fromEntries(Object.entries(edits).filter(([name, value]) => value.trim() !== (row?.cells[name] ?? "")));
  const ready = Object.keys(changed).length > 0 || note.trim().length > 0;

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await work();
    } catch (caught) {
      setMessage({ text: caught instanceof Error ? caught.message : "Nothing was saved.", failed: true });
      setAttempt((count) => count + 1);
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!row || !ready) return;
    void run(async () => {
      await onSave(rowKey === null
        ? { action: "addRow", tab: list.tab, cells: changed, note }
        : { action: "updateRow", tab: list.tab, key: rowKey, version: row.version, cells: changed, note });
      onClose();
    });
  };

  const remove = () => {
    if (!row || rowKey === null) return;
    ask(async () => {
      await onSave({ action: "removeRow", tab: list.tab, key: rowKey, version: row.version });
      onClose();
    }, `This takes ${rowKey} out of the ${list.tab} tab in the sheet. You can put it back from Recent changes.`);
  };

  return (
    <>
      <Modal open onClose={onClose} title={rowKey ?? `Add a ${list.one}`}>
        {!row && (failed
          ? <LoadError message="This row didn't load." onRetry={() => setAttempt((count) => count + 1)} />
          : <SkeletonRows rows={4} cols={2} />)}
        {row && (
          <form onSubmit={submit}>
            <fieldset disabled={!canEdit || busy} className="space-y-4">
              {message && <p role={message.failed ? "alert" : "status"} className={`text-xs ${message.failed ? "text-red-400" : "text-green-400"}`}>{message.text}</p>}
              <div className="grid gap-4 sm:grid-cols-2">
                {columns.filter((column) => column.name !== "Notes").map((column, index) => (
                  <Field key={column.name} label={column.name} required={column.name === keyColumn}>
                    <CellInput
                      column={column} listId={`${ids}-${index}`} required={column.name === keyColumn}
                      long={(row.cells[column.name] ?? "").includes("\n") || (row.cells[column.name] ?? "").length > LONG}
                      value={edits[column.name] ?? row.cells[column.name] ?? ""}
                      onChange={(value) => setEdits((open) => ({ ...open, [column.name]: value }))}
                    />
                  </Field>
                ))}
              </div>
              {hasNotes && (
                <Field label="Add a note">
                  <TextArea rows={2} maxLength={2000} placeholder="What happened? Today's date is added for you." value={note} onChange={(event) => setNote(event.target.value)} />
                </Field>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Btn type="submit" variant="primary" disabled={!ready}>{busy ? "Saving…" : rowKey === null ? "Add to the sheet" : "Save"}</Btn>
                {rowKey !== null && list.slug === "leads" && <Btn type="button" disabled={ready} onClick={() => void run(() => onStartProject(row))}>Make it a project</Btn>}
                {rowKey !== null && <Btn type="button" variant="ghost" onClick={remove}>Remove</Btn>}
              </div>
            </fieldset>
            {row.cells.Notes && (
              <section aria-label="Notes" className="mt-5 border-t border-white/8 pt-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/60">Notes</h3>
                <ul className="max-h-52 space-y-1 overflow-y-auto text-xs text-white/70">
                  {row.cells.Notes.split("\n").filter(Boolean).reverse().map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}
                </ul>
              </section>
            )}
          </form>
        )}
      </Modal>
      <Dialog />
    </>
  );
}

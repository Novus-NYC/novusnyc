"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import MembersLayout from "@/components/members/MembersLayout";
import { Badge, Btn, Empty, LoadError, PageHeader, SearchBar, Select, SkeletonRows, StatCard, TableToolbar } from "@/components/members/ui";
import { useAuth } from "@/lib/members/authContext";
import {
  CLOSED_STATUSES, isOverdue, lastTouch, loadTracker, projectAlerts, TrackerError, writeTracker,
  type TrackerData, type TrackerProject, type TrackerWrite,
} from "@/lib/members/tracker";
import AddProject from "./AddProject";
import ProjectEditor from "./ProjectEditor";

type View = "attention" | "open" | "closed";

const VIEWS: { key: View; label: string }[] = [
  { key: "attention", label: "Needs attention" },
  { key: "open", label: "All open" },
  { key: "closed", label: "Closed or paused" },
];

const REFRESH_MS = 15_000;

const projectKey = (project: TrackerProject) => `${project.tab}/${project.business}/${project.row}`;

export default function MarketingProjectsPage() {
  const { authRole, loading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<TrackerData | null>(null);
  const [error, setError] = useState<TrackerError | null>(null);
  const [view, setView] = useState<View>("attention");
  const [overseer, setOverseer] = useState("");
  const [focus, setFocus] = useState("");
  const [search, setSearch] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [showChanges, setShowChanges] = useState(false);
  const [undoNote, setUndoNote] = useState("");
  const [adding, setAdding] = useState(false);
  const [loadedAt, setLoadedAt] = useState<Date | null>(null);
  const turn = useRef(0);
  const waiting = useRef(false);

  const allowed = authRole === "owner" || authRole === "admin";

  useEffect(() => {
    if (!loading && !allowed) router.replace("/members/me");
  }, [allowed, loading, router]);

  // Only the newest request counts, so a slow background check can't put back
  // what a save has just replaced.
  const refresh = useCallback(async () => {
    const mine = ++turn.current;
    waiting.current = true;
    try {
      const loaded = await loadTracker();
      if (mine !== turn.current) return;
      setData(loaded);
      setLoadedAt(new Date());
      setError(null);
    } catch (caught) {
      if (mine === turn.current) setError(caught instanceof TrackerError ? caught : new TrackerError("failed"));
    } finally {
      if (mine === turn.current) waiting.current = false;
    }
  }, []);

  useEffect(() => {
    if (allowed) void refresh();
  }, [allowed, refresh]);

  // Paused while a form is open: the row's version has to stay the one the
  // person is looking at, or the sheet can't tell their edit is out of date.
  const paused = !allowed || adding || openKey !== null;
  useEffect(() => {
    if (paused) return;
    const check = () => {
      if (document.visibilityState === "visible" && !waiting.current) void refresh();
    };
    const timer = setInterval(check, REFRESH_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [paused, refresh]);

  // A refused edit still reloads, so whoever gets "someone changed this" is
  // looking at the version that beat them.
  const save = useCallback(async (write: TrackerWrite) => {
    try {
      await writeTracker(write);
    } finally {
      await refresh();
    }
  }, [refresh]);

  const rows = useMemo(() => {
    const today = new Date();
    return (data?.projects ?? []).map((project) => {
      const deliverables = (data?.deliverables ?? []).filter((item) => item.business === project.business);
      return { project, deliverables, touched: lastTouch(project, today), alerts: projectAlerts(project, deliverables, today) };
    });
  }, [data]);

  const open = rows.filter((row) => !CLOSED_STATUSES.includes(row.project.status));
  const term = search.trim().toLowerCase();
  const visible = rows
    .filter(({ project, alerts }) => {
      const closed = CLOSED_STATUSES.includes(project.status);
      if (view === "closed" ? !closed : closed) return false;
      if (view === "attention" && alerts.length === 0) return false;
      if (overseer && (overseer === "none" ? project.overseer : project.overseer !== overseer)) return false;
      if (focus && project.focus !== focus) return false;
      return !term || [project.business, project.owner, ...project.students].some((text) => text.toLowerCase().includes(term));
    })
    .sort((a, b) => b.alerts.length - a.alerts.length || a.project.business.localeCompare(b.project.business));

  const overseers = [...new Set(Object.values(data?.options ?? {}).flatMap((option) => option.overseer))];
  const focuses = [...new Set(rows.map((row) => row.project.focus))].sort();
  const overdue = (data?.deliverables ?? []).filter((item) => isOverdue(item, new Date())).length;
  const selected = rows.find((row) => projectKey(row.project) === openKey) ?? null;

  const undo = async (id: string) => {
    setUndoNote("");
    try {
      await save({ action: "undo", id });
      setUndoNote("Change undone.");
    } catch (caught) {
      setUndoNote(caught instanceof Error ? caught.message : "That change wasn't undone.");
    }
  };

  if (loading || !allowed) return null;

  return (
    <MembersLayout>
      <PageHeader
        title="Marketing Projects"
        subtitle={data?.canWrite ? "Live from the team's tracker sheet. Changes here are saved to the sheet." : "Live from the team's tracker sheet."}
        action={data && (
          <div className="flex flex-wrap items-center gap-2">
            {loadedAt && <span className="text-[11px] text-white/45">Checked {loadedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" })}</span>}
            {data.canWrite && data.ready && <Btn size="sm" variant="primary" onClick={() => setAdding(true)}>Add project</Btn>}
            <Btn size="sm" onClick={() => setShowChanges((shown) => !shown)} aria-expanded={showChanges}>Recent changes</Btn>
            <a href={data.sheetUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center rounded-lg border border-white/10 bg-white/8 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/14">
              Open the sheet
            </a>
          </div>
        )}
      />

      {error && !data && (error.code === "not_connected" ? (
        <Empty message="The tracker isn't connected to the portal yet. Setup steps are in tools/tracker/README.md." />
      ) : <LoadError message={error.message} onRetry={() => void refresh()} />)}
      {error && data && <p role="alert" className="mb-3 text-xs text-red-400">{error.message} You&apos;re looking at an older copy.</p>}
      {!error && !data && <SkeletonRows rows={6} cols={5} />}

      {data && (
        <>
          {(!data.canWrite || !data.ready) && (
            <p className="mb-4 rounded-lg border border-yellow-500/30 bg-yellow-500/5 px-3 py-2 text-xs text-white/70">
              {data.canWrite ? "Editing starts once the Deliverables and Change log tabs are added to the sheet." : "View only for now. Make changes in the sheet."}
            </p>
          )}

          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Open projects" value={open.length} color="text-[#8B5E48]" />
            <StatCard label="Needs attention" value={open.filter((row) => row.alerts.length > 0).length} color="text-amber-700" />
            <StatCard label="Check-ins missing" value={open.filter((row) => row.alerts.includes("Check-in missing")).length} color="text-violet-700" />
            <StatCard label="Overdue deliverables" value={overdue} color={overdue ? "text-red-600" : "text-emerald-700"} />
          </div>

          {showChanges && (
            <section aria-label="Recent changes" className="mb-5 rounded-xl border border-white/10 bg-[#13161D] p-4">
              {undoNote && <p role="status" className="mb-2 text-xs text-white/70">{undoNote}</p>}
              {data.changes.length === 0 ? <p className="text-xs text-white/45">No changes from the portal yet.</p> : (
                <ul className="space-y-1.5">
                  {data.changes.map((change) => (
                    <li key={change.id} className="flex flex-wrap items-center gap-x-3 text-xs text-white/70">
                      <span className="text-white/45">{change.when}</span>
                      <span>{change.who} · {change.field} · {data.deliverables.find((item) => item.id === change.record)?.title ?? change.record}</span>
                      {change.undone ? <span className="text-white/40">Undone</span>
                        : data.canWrite && change.field !== "Added" && <Btn size="sm" variant="ghost" onClick={() => void undo(change.id)}>Undo</Btn>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <TableToolbar>
            <div role="group" aria-label="Show" className="flex flex-wrap gap-1.5">
              {VIEWS.map((item) => (
                <Btn key={item.key} size="sm" variant={view === item.key ? "primary" : "secondary"} aria-pressed={view === item.key} onClick={() => setView(item.key)}>
                  {item.label}
                </Btn>
              ))}
            </div>
            <div className="w-40">
              <Select aria-label="Overseer" value={overseer} onChange={(event) => setOverseer(event.target.value)}>
                <option value="">All overseers</option>
                {overseers.map((name) => <option key={name} value={name}>{name}</option>)}
                <option value="none">No overseer</option>
              </Select>
            </div>
            <div className="w-44">
              <Select aria-label="Focus" value={focus} onChange={(event) => setFocus(event.target.value)}>
                <option value="">All focus areas</option>
                {focuses.map((name) => <option key={name} value={name}>{name}</option>)}
              </Select>
            </div>
            <SearchBar value={search} onChange={setSearch} placeholder="Business, owner or student" />
          </TableToolbar>

          {visible.length === 0 ? <Empty message={view === "attention" ? "Nothing needs attention here." : "No projects match."} /> : (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full min-w-[860px] text-left">
                <thead>
                  <tr className="border-b border-white/8 bg-[#1C1F26]">
                    {["Business", "Flags", "Students", "Overseer", "Status", "Next step", "Deliverables", "Last note"].map((heading) => (
                      <th key={heading} className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-white/45">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map(({ project, deliverables, touched, alerts }) => (
                    <tr key={projectKey(project)} className="border-b border-white/5 align-top hover:bg-white/[0.03]">
                      <td className="px-3 py-2.5">
                        <button type="button" onClick={() => setOpenKey(projectKey(project))} className="text-left text-xs font-semibold text-white hover:underline">
                          {project.business}
                        </button>
                        <p className="text-[11px] text-white/45">{project.focus}</p>
                      </td>
                      <td className="px-3 py-2.5 text-[11px] font-medium text-amber-700">{alerts.join(" · ") || <span className="text-white/25">—</span>}</td>
                      <td className="px-3 py-2.5 text-[11px] text-white/70">{project.students.join(", ") || <span className="text-white/25">—</span>}</td>
                      <td className="px-3 py-2.5 text-[11px] text-white/70">{project.overseer || <span className="text-white/25">—</span>}</td>
                      <td className="px-3 py-2.5">{project.status ? <Badge label={project.status} /> : <span className="text-white/25">—</span>}</td>
                      <td className="max-w-56 px-3 py-2.5 text-[11px] text-white/70">{project.nextStep || <span className="text-white/25">—</span>}</td>
                      <td className="px-3 py-2.5 text-[11px] tabular-nums text-white/70">
                        {deliverables.length ? `${deliverables.filter((item) => item.status === "Done").length} of ${deliverables.length} done` : <span className="text-white/25">—</span>}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[11px] text-white/70">
                        {touched ? touched.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : <span className="text-white/25">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {adding && <AddProject options={data.options} onSave={save} onClose={() => setAdding(false)} />}
          {selected && (
            <ProjectEditor
              key={openKey}
              project={selected.project}
              deliverables={selected.deliverables}
              options={data.options[selected.project.tab]}
              deliverableStatuses={data.deliverableStatuses}
              canEdit={data.canWrite && data.ready}
              onSave={save}
              onClose={() => setOpenKey(null)}
            />
          )}
        </>
      )}
    </MembersLayout>
  );
}

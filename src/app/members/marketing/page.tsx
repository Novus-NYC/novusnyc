"use client";

import { useMemo, useState } from "react";
import MembersLayout from "@/components/members/MembersLayout";
import { Badge, Btn, Empty, SearchBar, Select, StatCard, TableToolbar } from "@/components/members/ui";
import {
  CLOSED_STATUSES, isOverdue, lastTouch, loadTracker, projectAlerts, type TrackerProject,
} from "@/lib/members/tracker";
import AddProject from "./AddProject";
import ProjectEditor from "./ProjectEditor";
import RecentChanges from "./RecentChanges";
import SheetHeader from "./SheetHeader";
import { useSheetFeed } from "./useSheetFeed";

type View = "attention" | "open" | "closed";

const VIEWS: { key: View; label: string }[] = [
  { key: "attention", label: "Needs attention" },
  { key: "open", label: "All open" },
  { key: "closed", label: "Closed or paused" },
];

const load = () => loadTracker();
const projectKey = (project: TrackerProject) => `${project.tab}/${project.business}/${project.row}`;

export default function MarketingProjectsPage() {
  const [view, setView] = useState<View>("attention");
  const [overseer, setOverseer] = useState("");
  const [focus, setFocus] = useState("");
  const [search, setSearch] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [showChanges, setShowChanges] = useState(false);
  const [adding, setAdding] = useState(false);
  const { allowed, data, error, loadedAt, refresh, save } = useSheetFeed(load, adding || openKey !== null);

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

  if (!allowed) return null;

  return (
    <MembersLayout>
      <SheetHeader
        title="Marketing Projects" data={data} error={error} loadedAt={loadedAt} addLabel="Add project" showChanges={showChanges}
        onAdd={() => setAdding(true)} onToggleChanges={() => setShowChanges((shown) => !shown)} onRetry={() => void refresh()}
      />

      {data && (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Open projects" value={open.length} color="text-[#8B5E48]" />
            <StatCard label="Needs attention" value={open.filter((row) => row.alerts.length > 0).length} color="text-amber-700" />
            <StatCard label="Check-ins missing" value={open.filter((row) => row.alerts.includes("Check-in missing")).length} color="text-violet-700" />
            <StatCard label="Overdue deliverables" value={overdue} color={overdue ? "text-red-600" : "text-emerald-700"} />
          </div>

          {showChanges && (
            <RecentChanges
              changes={data.changes} canUndo={data.canWrite} onSave={save}
              nameOf={(record) => data.deliverables.find((item) => item.id === record)?.title ?? record}
            />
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

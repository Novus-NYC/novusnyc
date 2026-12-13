"use client";

import { useCallback, useState } from "react";
import MembersLayout from "@/components/members/MembersLayout";
import { Badge, Empty, SearchBar, Select, TableToolbar } from "@/components/members/ui";
import { loadTable, loadTracker, SHEET_LISTS, type Lead, type ProjectChanges, type SheetCells, type TrackerOptions } from "@/lib/members/tracker";
import AddProject from "../AddProject";
import RecentChanges from "../RecentChanges";
import RowEditor from "../RowEditor";
import SheetHeader from "../SheetHeader";
import { useSheetFeed } from "../useSheetFeed";

const BLANK = "(blank)";
const BADGES = ["Status", "Priority"];

export default function SheetListPage({ slug }: { slug: string }) {
  const list = SHEET_LISTS.find((item) => item.slug === slug) ?? SHEET_LISTS[0];
  const [editing, setEditing] = useState<{ key: string | null } | null>(null);
  const [project, setProject] = useState<{ options: Record<string, TrackerOptions>; start: { business: string; fields: Omit<ProjectChanges, "checkIn">; lead: Lead } } | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [showChanges, setShowChanges] = useState(false);
  const load = useCallback(() => loadTable(list.tab), [list.tab]);
  const { allowed, data, error, loadedAt, refresh, save } = useSheetFeed(load, editing !== null || project !== null);

  if (!allowed) return null;

  const keyColumn = data?.columns[0]?.name ?? "";
  const names = new Set(data?.columns.map((column) => column.name));
  const columns = list.columns.filter((name) => names.has(name));
  const hidden = new Set(data?.columns.filter((column) => column.hidden).map((column) => column.name));
  const term = search.trim().toLowerCase();
  const rows = data?.rows ?? [];
  const visible = rows.filter((row) =>
    Object.entries(filters).every(([name, value]) => !value || (value === BLANK ? !row[name] : row[name] === value))
    && (!term || Object.entries(row).some(([name, value]) => !hidden.has(name) && value.toLowerCase().includes(term))));

  const startProject = async ({ version, cells }: { version: string; cells: SheetCells }) => {
    const { options } = await loadTracker();
    setProject({
      options,
      start: {
        business: cells.Business,
        lead: { key: cells.Business, version },
        fields: {
          wants: cells["What they want"], owner: cells.Owner, ownerEmail: cells["Owner email"], ownerPhone: cells["Owner phone"],
          neighborhood: cells.Neighborhood, referredBy: cells["Referred by"], students: cells.Student, nextStep: cells["Next step"],
        },
      },
    });
    setEditing(null);
  };

  return (
    <MembersLayout>
      <SheetHeader
        title={list.title} data={data} error={error} loadedAt={loadedAt} addLabel={`Add ${list.one}`} showChanges={showChanges}
        onAdd={() => setEditing({ key: null })} onToggleChanges={() => setShowChanges((shown) => !shown)} onRetry={() => void refresh()}
      />

      {data && (
        <>
          {showChanges && <RecentChanges changes={data.changes} canUndo={data.canWrite} onSave={save} />}

          <TableToolbar>
            {list.filters.filter((name) => names.has(name)).map((name) => (
              <div key={name} className="w-44">
                <Select aria-label={name} value={filters[name] ?? ""} onChange={(event) => setFilters({ ...filters, [name]: event.target.value })}>
                  <option value="">{`${name}: all`}</option>
                  {[...new Set(rows.map((row) => row[name]).filter(Boolean))].sort().map((value) => <option key={value} value={value}>{value}</option>)}
                  {rows.some((row) => !row[name]) && <option value={BLANK}>{BLANK}</option>}
                </Select>
              </div>
            ))}
            <SearchBar value={search} onChange={setSearch} placeholder={`Search ${list.title}`} />
            <span className="text-[11px] text-white/45">{visible.length === rows.length ? `${rows.length} ${rows.length === 1 ? "row" : "rows"}` : `${visible.length} of ${rows.length} rows`}</span>
          </TableToolbar>

          {visible.length === 0 ? <Empty message={rows.length ? "Nothing matches." : "This tab is empty."} /> : (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full min-w-[860px] text-left">
                <thead>
                  <tr className="border-b border-white/8 bg-[#1C1F26]">
                    {[keyColumn, ...columns].map((heading) => (
                      <th key={heading} className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-white/45">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((row) => (
                    <tr key={row[keyColumn]} className="border-b border-white/5 align-top hover:bg-white/[0.03]">
                      <td className="px-3 py-2.5">
                        <button type="button" onClick={() => setEditing({ key: row[keyColumn] })} className="text-left text-xs font-semibold text-white hover:underline">
                          {row[keyColumn]}
                        </button>
                      </td>
                      {columns.map((name) => (
                        <td key={name} className="max-w-64 whitespace-pre-line px-3 py-2.5 text-[11px] text-white/70">
                          {!row[name] ? <span className="text-white/25">—</span> : BADGES.includes(name) ? <Badge label={row[name]} /> : row[name]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {editing && (
            <RowEditor
              key={editing.key ?? ""}
              list={list} rowKey={editing.key} columns={data.columns} canEdit={data.canWrite && data.ready}
              onSave={save} onClose={() => setEditing(null)} onStartProject={startProject}
            />
          )}
          {project && <AddProject options={project.options} start={project.start} onSave={save} onClose={() => setProject(null)} />}
        </>
      )}
    </MembersLayout>
  );
}

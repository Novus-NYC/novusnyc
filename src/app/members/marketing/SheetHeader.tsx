import { PageHeader, Btn, Empty, LoadError, SkeletonRows } from "@/components/members/ui";
import SectionTabs from "@/components/members/SectionTabs";
import { SHEET_LISTS, type TrackerError } from "@/lib/members/tracker";

const TABS = [
  { href: "/members/marketing", label: "Projects", exact: true },
  ...SHEET_LISTS.map((list) => ({ href: `/members/marketing/${list.slug}`, label: list.title })),
];

export default function SheetHeader({ title, data, error, loadedAt, addLabel, showChanges, onAdd, onToggleChanges, onRetry }: {
  title: string;
  data: { sheetUrl: string; canWrite: boolean; ready: boolean } | null;
  error: TrackerError | null;
  loadedAt: Date | null;
  addLabel: string;
  showChanges: boolean;
  onAdd: () => void;
  onToggleChanges: () => void;
  onRetry: () => void;
}) {
  return (
    <>
      <PageHeader
        title={title}
        subtitle={data?.canWrite ? "Live from the team's tracker sheet. Changes here are saved to the sheet." : "Live from the team's tracker sheet."}
        action={data && (
          <div className="flex flex-wrap items-center gap-2">
            {loadedAt && <span className="text-[11px] text-white/45">Checked {loadedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" })}</span>}
            {data.canWrite && data.ready && <Btn size="sm" variant="primary" onClick={onAdd}>{addLabel}</Btn>}
            <Btn size="sm" onClick={onToggleChanges} aria-expanded={showChanges}>Recent changes</Btn>
            <a href={data.sheetUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center rounded-lg border border-white/10 bg-white/8 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/14">
              Open the sheet
            </a>
          </div>
        )}
      />
      <SectionTabs tabs={TABS} />
      {error && !data && (error.code === "not_connected" ? (
        <Empty message="The tracker isn't connected to the portal yet. Setup steps are in tools/tracker/README.md." />
      ) : <LoadError message={error.message} onRetry={onRetry} />)}
      {error && data && <p role="alert" className="mb-3 text-xs text-red-400">{error.message} You&apos;re looking at an older copy.</p>}
      {!error && !data && <SkeletonRows rows={6} cols={5} />}
      {data && (!data.canWrite || !data.ready) && (
        <p className="mb-4 rounded-lg border border-yellow-500/30 bg-yellow-500/5 px-3 py-2 text-xs text-white/70">
          {data.canWrite ? "Editing starts once the Deliverables and Change log tabs are added to the sheet." : "View only for now. Make changes in the sheet."}
        </p>
      )}
    </>
  );
}

import { getAuthToken } from "@/lib/members/supabaseAuth";

export interface TrackerProject {
  tab: string;
  business: string;
  row: number;
  version: string;
  focus: string;
  wants: string;
  owner: string;
  students: string[];
  overseer: string;
  hasOverseer: boolean;
  status: string;
  nextStep: string;
  notes: string[];
  checkInLabel: string;
  checkIn: string;
}

export interface TrackerDeliverable {
  id: string;
  business: string;
  title: string;
  assignedTo: string;
  due: string;
  status: string;
  link: string;
}

export interface TrackerChange {
  id: string;
  when: string;
  who: string;
  record: string;
  field: string;
  undone: boolean;
}

export const DETAIL_LABELS = {
  wants: "What they want", track: "Track", owner: "Owner", ownerEmail: "Owner email", ownerPhone: "Owner phone",
  neighborhood: "Neighborhood", referredBy: "Referred by", students: "Students", studentEmails: "Student emails",
  studentWhatsApp: "Student WhatsApp", whatsappGroup: "Project WhatsApp group",
} as const;

export type DetailKey = keyof typeof DETAIL_LABELS;
export type ProjectDetails = Partial<Record<DetailKey, string>>;

export interface TrackerOptions {
  status: string[];
  overseer: string[];
  details: DetailKey[];
}

export interface TrackerData {
  sheetUrl: string;
  canWrite: boolean;
  ready: boolean;
  options: Record<string, TrackerOptions>;
  deliverableStatuses: string[];
  projects: TrackerProject[];
  deliverables: TrackerDeliverable[];
  changes: TrackerChange[];
}

export const SHEET_LISTS = [
  { slug: "leads", tab: "Open Leads", title: "Open Leads", one: "lead",
    columns: ["What they want", "Owner", "Neighborhood", "Priority", "Student", "Next step"], filters: ["Priority"] },
  { slug: "people", tab: "People", title: "People", one: "person",
    columns: ["Role", "Division", "School", "Grade", "Status", "Current project", "Hours / week", "WhatsApp"], filters: ["Status", "Division"] },
  { slug: "chicago-ambassadors", tab: "Chicago Ambassadors", title: "Chicago Ambassadors", one: "ambassador",
    columns: ["Division", "School", "Said yes", "Hours / week", "Counselors / teachers / clubs", "Students recruited", "WhatsApp"], filters: [] },
  { slug: "whatsapp-groups", tab: "WhatsApp Groups", title: "WhatsApp Groups", one: "group",
    columns: ["Type", "Who goes in", "Old members", "New invite link", "Redo status"], filters: ["Type"] },
  { slug: "whatsapp-numbers", tab: "WhatsApp Numbers", title: "WhatsApp Numbers", one: "number",
    columns: ["WhatsApp name", "Matched to", "Division", "Groups", "Notes"], filters: ["Division"] },
] as const;

export type SheetList = (typeof SHEET_LISTS)[number];

export interface SheetColumn {
  name: string;
  options: string[];
  fixed: boolean;
  hidden: boolean;
}

export type SheetCells = Record<string, string>;

export interface SheetTable {
  sheetUrl: string;
  canWrite: boolean;
  ready: boolean;
  columns: SheetColumn[];
  rows: SheetCells[];
  changes: TrackerChange[];
}

export interface Lead {
  key: string;
  version: string;
}

export type ProjectChanges = Partial<Record<"status" | "overseer" | "nextStep" | "note" | "checkIn" | DetailKey, string>>;
export type DeliverableFields = Pick<TrackerDeliverable, "title" | "assignedTo" | "due" | "status" | "link">;

export type TrackerWrite =
  | { action: "update"; tab: string; business: string; version: string; changes: ProjectChanges }
  | { action: "addProject"; tab: string; business: string; fields: Omit<ProjectChanges, "checkIn">; lead?: Lead }
  | { action: "updateRow"; tab: string; key: string; version: string; cells: SheetCells; note: string }
  | { action: "addRow"; tab: string; cells: SheetCells; note: string }
  | { action: "removeRow"; tab: string; key: string; version: string }
  | { action: "addDeliverable"; business: string; title: string; assignedTo: string; due: string }
  | { action: "updateDeliverable"; id: string; expected: DeliverableFields } & DeliverableFields
  | { action: "undo"; id: string };

const MESSAGES: Record<string, string> = {
  not_connected: "The tracker isn't connected to the portal yet.",
  off: "The tracker connection is switched off.",
  read_only: "The tracker connection is read-only right now.",
  not_set_up: "The tracker still needs its Deliverables and Change log tabs.",
  changed: "Someone changed this in the sheet since you opened it. The latest version is loaded; check it and try again.",
  ambiguous: "Two rows in the sheet have this name. Make the names different, then try again.",
  not_found: "This row isn't in the sheet anymore.",
  duplicate: "The tracker already has a row with this name.",
  already_undone: "That change was already undone.",
  busy: "The tracker is busy. Try again in a moment.",
  invalid: "The sheet didn't accept that value. Check it and try again.",
};

export class TrackerError extends Error {
  constructor(public code: string) {
    super(MESSAGES[code] ?? "The tracker couldn't be reached. Nothing was saved.");
  }
}

async function request<T>(init?: RequestInit): Promise<T> {
  const token = await getAuthToken();
  const response = await fetch("/api/members/tracker", {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  });
  const payload = await response.json().catch(() => ({})) as { data?: T; error?: string };
  if (!response.ok || payload.data === undefined) throw new TrackerError(payload.error ?? "failed");
  return payload.data;
}

export const loadTracker = () => request<TrackerData>();
export const writeTracker = (write: TrackerWrite) =>
  request<{ changed?: number; id?: string }>({ method: "POST", body: JSON.stringify(write) });

export const loadDetails = (tab: string, business: string) =>
  request<{ version: string; fields: ProjectDetails }>({ method: "POST", body: JSON.stringify({ action: "details", tab, business }) });

export const loadTable = (tab: string) =>
  request<SheetTable>({ method: "POST", body: JSON.stringify({ action: "table", tab }) });
export const loadRow = (tab: string, key: string) =>
  request<{ version: string; cells: SheetCells }>({ method: "POST", body: JSON.stringify({ action: "row", tab, key }) });

const DAY = 24 * 60 * 60 * 1000;

// Sheet dates read "Dec 12" with no year. Notes look back, so a date more than
// a week ahead belongs to last year.
export function sheetDate(text: string, today: Date): Date | null {
  const match = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2})\b/.exec(text);
  if (!match) return null;
  const date = new Date(`${match[1]} ${match[2]}, ${today.getFullYear()}`);
  if (date.getTime() - today.getTime() > 7 * DAY) date.setFullYear(date.getFullYear() - 1);
  return date;
}

export const CLOSED_STATUSES = ["Done", "Dropped", "Paused"];
const RUNNING_STATUSES = ["Introduced", "Active"];
const QUIET_DAYS = 10;

export function lastTouch(project: TrackerProject, today: Date): Date | null {
  const last = project.notes[project.notes.length - 1];
  return last ? sheetDate(last.slice(0, 12), today) : null;
}

export function isOverdue(item: TrackerDeliverable, today: Date): boolean {
  return item.status !== "Done" && !!item.due && item.due < today.toLocaleDateString("en-CA");
}

export function projectAlerts(project: TrackerProject, deliverables: TrackerDeliverable[], today: Date): string[] {
  if (CLOSED_STATUSES.includes(project.status)) return [];
  const alerts: string[] = [];
  if (project.status === "Owner not replying") alerts.push("Owner not replying");
  const overdue = deliverables.filter((item) => isOverdue(item, today)).length;
  if (overdue) alerts.push(`${overdue} overdue`);
  if (!project.nextStep) alerts.push("No next step");
  if (project.hasOverseer && !project.overseer) alerts.push("No overseer");
  const checkInDate = sheetDate(project.checkInLabel, today);
  if (RUNNING_STATUSES.includes(project.status) && !project.checkIn && checkInDate && checkInDate <= today) {
    alerts.push("Check-in missing");
  }
  const touched = lastTouch(project, today);
  if (touched && today.getTime() - touched.getTime() > QUIET_DAYS * DAY) {
    alerts.push(`Quiet ${Math.floor((today.getTime() - touched.getTime()) / DAY)} days`);
  }
  return alerts;
}

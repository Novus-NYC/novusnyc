import { Field, Input, TextArea } from "@/components/members/ui";
import { DETAIL_LABELS, type DetailKey, type ProjectDetails } from "@/lib/members/tracker";

const ONE_PER_LINE: readonly DetailKey[] = ["students", "studentEmails", "studentWhatsApp"];
const LONG: readonly DetailKey[] = ["wants", ...ONE_PER_LINE];

export default function DetailFields({ keys, values, onChange }: {
  keys: readonly DetailKey[];
  values: ProjectDetails;
  onChange: (key: DetailKey, value: string) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {keys.map((key) => (
        <Field key={key} label={ONE_PER_LINE.includes(key) ? `${DETAIL_LABELS[key]} (one per line)` : DETAIL_LABELS[key]}>
          {LONG.includes(key)
            ? <TextArea rows={2} maxLength={2000} value={values[key] ?? ""} onChange={(event) => onChange(key, event.target.value)} />
            : <Input maxLength={500} value={values[key] ?? ""} onChange={(event) => onChange(key, event.target.value)} />}
        </Field>
      ))}
    </div>
  );
}

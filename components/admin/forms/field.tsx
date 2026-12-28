import { Input } from "@/components/ui/controls/input";
import { Textarea } from "@/components/ui/controls/textarea";

export function Field({
  name,
  label,
  value,
  multi = false,
  required = false,
  type = "text",
  hint,
  min,
  max,
}: {
  name: string;
  label: string;
  value?: string | number | null;
  multi?: boolean;
  required?: boolean;
  type?: string;
  hint?: string;
  min?: number;
  max?: number;
}) {
  const props = {
    name,
    required,
    defaultValue: value ?? "",
    className: "mt-1.5 font-normal",
  };
  return (
    <label className="block min-w-0 font-medium">
      {label}
      {hint && (
        <span className="mt-1 block text-xs font-normal text-muted-foreground">
          {hint}
        </span>
      )}
      {multi ? (
        <Textarea {...props} rows={3} />
      ) : (
        <Input {...props} type={type} min={min} max={max} autoComplete="off" />
      )}
    </label>
  );
}

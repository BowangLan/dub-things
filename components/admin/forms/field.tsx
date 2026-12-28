import { Input } from "@/components/ui/controls/input";
import { Textarea } from "@/components/ui/controls/textarea";

export function Field({
  name,
  label,
  value,
  multi = false,
  required = false,
  type = "text",
}: {
  name: string;
  label: string;
  value?: string | number | null;
  multi?: boolean;
  required?: boolean;
  type?: string;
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
      {multi ? (
        <Textarea {...props} rows={3} />
      ) : (
        <Input
          {...props}
          type={type}
          list={name === "category" ? "categories" : undefined}
          autoComplete="off"
        />
      )}
    </label>
  );
}

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const control = "h-12 bg-card md:h-10";

export const selectClass =
  "h-12 w-full rounded-lg border border-input bg-card px-2.5 text-base outline-none md:h-10 md:text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function TextField({
  label,
  name,
  id,
  type = "text",
  required = false,
  defaultValue,
  placeholder,
  autoComplete,
  inputMode,
  maxLength,
}: {
  label: string;
  name: string;
  id?: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: "text" | "tel" | "email" | "numeric" | "decimal" | "url";
  maxLength?: number;
}) {
  const fieldId = id ?? name;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={fieldId}>
        {label}
        {required ? <span aria-hidden="true" className="text-destructive"> *</span> : null}
      </Label>
      <Input
        id={fieldId}
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        className={control}
      />
    </div>
  );
}

export function AreaField({
  label,
  name,
  id,
  required = false,
  defaultValue,
  rows = 4,
  maxLength,
}: {
  label: string;
  name: string;
  id?: string;
  required?: boolean;
  defaultValue?: string;
  rows?: number;
  maxLength?: number;
}) {
  const fieldId = id ?? name;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={fieldId}>
        {label}
        {required ? <span aria-hidden="true" className="text-destructive"> *</span> : null}
      </Label>
      <Textarea
        id={fieldId}
        name={name}
        required={required}
        defaultValue={defaultValue}
        rows={rows}
        maxLength={maxLength}
        className="min-h-28 bg-card"
      />
    </div>
  );
}

export function Choice({
  label,
  name,
  id,
  options,
  required = false,
  defaultValue = "",
  placeholder,
}: {
  label: string;
  name: string;
  id?: string;
  options: readonly string[];
  required?: boolean;
  defaultValue?: string;
  placeholder?: string;
}) {
  const fieldId = id ?? name;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={fieldId}>
        {label}
        {required ? <span aria-hidden="true" className="text-destructive"> *</span> : null}
      </Label>
      <select
        id={fieldId}
        name={name}
        required={required}
        defaultValue={defaultValue}
        className={selectClass}
      >
        <option value="">{placeholder ?? "Choose"}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

import { formatIDR } from "../../lib/format";
import { Input } from "./Input";

type Props = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
};

export function MoneyInput({ label, value, onChange, error }: Props) {
  const preview = /^\d+(\.\d+)?$/.test(value) ? formatIDR(value) : "";
  return (
    <div>
      <Input
        label={label}
        inputMode="decimal"
        placeholder="0"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
        error={error}
      />
      {preview && !error && (
        <p className="mt-1 text-xs text-gray-500">{preview}</p>
      )}
    </div>
  );
}

type HospitalSearchProps = {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
};

export function HospitalSearch({
  label,
  placeholder,
  value,
  onChange,
}: HospitalSearchProps) {
  return (
    <label className="hospital-search">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}

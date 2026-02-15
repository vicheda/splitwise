// Reused frontend components from class example notes_app 
// By: Prof Lydia

interface TextareaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  id?: string;
  rows?: number;
  required?: boolean;
}

export function Textarea({
  value,
  onChange,
  placeholder,
  id,
  rows = 4,
  required = false,
}: TextareaProps) {
  return (
    <textarea
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      required={required}
      aria-required={required}
    />
  );
}
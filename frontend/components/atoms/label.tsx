// Reused frontend components from class example notes_app 
// By: Prof Lydia

interface LabelProps {
  children: React.ReactNode;
  htmlFor?: string;
  className?: string;
}

export function Label({ children, htmlFor }: LabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-sm font-medium text-gray-800 mb-1"
    >
      {children}
    </label>
  );
}

// Reused frontend components from class example notes_app 
// By: Prof Lydia

interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  variant?: "primary" | "secondary" | "danger";
  className?: string;
}

export function Button({
  children,
  onClick,
  type = "button",
  variant = "primary",
  className = '',
}: ButtonProps) {
  
  const variants = {
    primary: "bg-[#5c4033] !text-white hover:brightness-110 shadow-sm",
    secondary: "bg-transparent border-2 border-[var(--border-color)] !text-white hover:bg-[var(--border-color)]",
    danger: "bg-red-100 text-red-600 hover:bg-red-200"
  };

  return (
    <button 
      type={type} 
      onClick={onClick} 
      className={`px-6 py-2.5 rounded-full font-bold transition-all active:scale-95 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
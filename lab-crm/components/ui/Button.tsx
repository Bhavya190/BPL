import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost" | "teal";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  className = "",
  ...props
}: ButtonProps) {
  const baseStyle =
    "inline-flex items-center justify-center font-semibold rounded-md shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";

  let variantStyle = "bg-teal-700 text-white hover:bg-teal-800 focus:ring-teal-600";
  if (variant === "secondary") {
    variantStyle =
      "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 focus:ring-slate-500 shadow-xs";
  } else if (variant === "danger") {
    variantStyle = "bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-500";
  } else if (variant === "ghost") {
    variantStyle = "text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus:ring-slate-500 shadow-none";
  } else if (variant === "teal") {
    variantStyle = "bg-emerald-600 text-white hover:bg-emerald-700 focus:ring-emerald-500";
  }

  let sizeStyle = "px-4 py-2 text-sm";
  if (size === "sm") sizeStyle = "px-3 py-1.5 text-xs rounded";
  else if (size === "lg") sizeStyle = "px-6 py-3 text-base";

  return (
    <button
      className={`${baseStyle} ${variantStyle} ${sizeStyle} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && (
        <svg
          className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
      {children}
    </button>
  );
}

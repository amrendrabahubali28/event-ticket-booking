import { useState, type ChangeEvent, type ReactNode } from 'react';

export interface FormFieldProps {
  id: string;
  name: string;
  label: string;
  type?: 'text' | 'email' | 'password';
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  disabled?: boolean;
  icon?: ReactNode;
  variant?: 'dark' | 'light';
}

/**
 * Accessible, reusable input field with label, optional icon,
 * password visibility toggle, helper hint, and inline validation alert.
 */
export function FormField({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  required = false,
  error,
  hint,
  disabled = false,
  icon,
  variant = 'dark',
}: FormFieldProps) {
  const [showPassword, setShowPassword] = useState(false);

  const isPasswordField = type === 'password';
  const resolvedType = isPasswordField && showPassword ? 'text' : type;

  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  const labelColor = variant === 'dark' ? 'text-indigo-100' : 'text-[#242565]';
  const inputSurface =
    variant === 'dark'
      ? 'bg-white/10 text-white placeholder:text-indigo-200/60 border-white/20 focus:border-[#F5167E] focus:ring-[#F5167E]/40'
      : 'bg-white text-[#242565] placeholder:text-slate-400 border-slate-300 focus:border-[#5522CC] focus:ring-[#5522CC]/30';
  const errorBorder = error ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-400/40' : '';
  const hintColor = variant === 'dark' ? 'text-indigo-200/80' : 'text-slate-500';
  const errorColor = variant === 'dark' ? 'text-rose-300' : 'text-rose-600';

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className={`block text-xs font-semibold uppercase tracking-wider ${labelColor} ${
          required ? "after:ml-1 after:text-[#F5167E] after:content-['*']" : ''
        }`}
      >
        {label}
      </label>

      <div className="relative flex items-center">
        {icon && (
          <span
            className="pointer-events-none absolute left-3.5 flex items-center text-indigo-200/75"
            aria-hidden="true"
          >
            {icon}
          </span>
        )}

        <input
          id={id}
          name={name}
          type={resolvedType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          aria-required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`w-full rounded-xl border py-3 text-sm transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
            icon ? 'pl-10' : 'px-4'
          } ${isPasswordField ? 'pr-12' : 'pr-4'} ${inputSurface} ${errorBorder}`}
        />

        {isPasswordField && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className={`absolute right-2.5 rounded-lg px-2 py-1 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5167E] ${
              variant === 'dark'
                ? 'text-indigo-200 hover:bg-white/10 hover:text-white'
                : 'text-slate-500 hover:bg-slate-100 hover:text-[#242565]'
            }`}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        )}
      </div>

      {error ? (
        <p id={errorId} role="alert" className={`text-xs font-medium ${errorColor}`}>
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className={`text-xs ${hintColor}`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

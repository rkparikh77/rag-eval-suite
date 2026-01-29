import { forwardRef, InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, error, id, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={id} className="block text-sm font-medium text-[var(--gray-700)] mb-1">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          className={`
            w-full px-3 py-2 text-sm border rounded-lg bg-white
            border-[var(--border)] text-gray-900
            placeholder:text-gray-400
            focus:outline-none focus:ring-2 focus:ring-[var(--primary-500)] focus:border-transparent
            disabled:bg-[var(--gray-100)] disabled:cursor-not-allowed
            ${error ? 'border-[var(--accent-red)]' : ''}
            ${className}
          `}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-[var(--accent-red)]">{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';

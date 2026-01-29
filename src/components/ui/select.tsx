import { forwardRef, SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className = '', label, error, id, options, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={id} className="block text-sm font-medium text-[var(--gray-700)] mb-1">
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={id}
            className={`
              w-full px-3 py-2 text-sm border rounded-lg bg-white appearance-none
              border-[var(--border)] text-[var(--foreground)]
              focus:outline-none focus:ring-2 focus:ring-[var(--primary-500)] focus:border-transparent
              disabled:bg-[var(--gray-100)] disabled:cursor-not-allowed
              ${error ? 'border-[var(--accent-red)]' : ''}
              ${className}
            `}
            {...props}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--gray-400)] pointer-events-none" />
        </div>
        {error && <p className="mt-1 text-xs text-[var(--accent-red)]">{error}</p>}
      </div>
    );
  }
);

Select.displayName = 'Select';

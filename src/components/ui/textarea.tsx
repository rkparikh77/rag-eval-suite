import { forwardRef, TextareaHTMLAttributes } from 'react';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = '', label, error, id, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={id} className="block text-sm font-medium text-[var(--gray-700)] mb-1">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={id}
          className={`
            w-full px-3 py-2 text-sm border rounded-lg bg-white
            border-[var(--border)] text-[var(--foreground)]
            focus:outline-none focus:ring-2 focus:ring-[var(--primary-500)] focus:border-transparent
            disabled:bg-[var(--gray-100)] disabled:cursor-not-allowed
            resize-y min-h-[80px]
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

Textarea.displayName = 'Textarea';

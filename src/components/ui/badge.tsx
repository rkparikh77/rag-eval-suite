import { HTMLAttributes, forwardRef } from 'react';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className = '', variant = 'default', children, ...props }, ref) => {
    const variants = {
      default: 'bg-[var(--gray-100)] text-[var(--gray-700)]',
      success: 'bg-[var(--accent-green-light)] text-[var(--accent-green)]',
      warning: 'bg-[var(--accent-amber-light)] text-[var(--accent-amber)]',
      error: 'bg-[var(--accent-red-light)] text-[var(--accent-red)]',
      info: 'bg-[var(--primary-100)] text-[var(--primary-700)]',
    };

    return (
      <span
        ref={ref}
        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${variants[variant]} ${className}`}
        {...props}
      >
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';

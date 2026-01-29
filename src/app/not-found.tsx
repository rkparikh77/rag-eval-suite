import Link from 'next/link';
import { FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--gray-50)]">
      <div className="text-center px-4">
        <div className="w-20 h-20 rounded-full bg-[var(--gray-100)] flex items-center justify-center mx-auto mb-6">
          <FileQuestion className="w-10 h-10 text-[var(--gray-400)]" />
        </div>
        <h1 className="text-4xl font-bold text-[var(--gray-900)] mb-2">404</h1>
        <h2 className="text-xl font-medium text-[var(--gray-700)] mb-4">Page Not Found</h2>
        <p className="text-[var(--gray-500)] mb-8 max-w-md mx-auto">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-6 py-3 bg-[var(--primary-500)] text-white rounded-lg hover:bg-[var(--primary-700)] transition-colors font-medium"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}

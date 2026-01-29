import { Sidebar } from '@/components/ui/sidebar';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-[var(--gray-50)]">
      <Sidebar />
      <main className="flex-1 lg:pl-0">
        <div className="p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}

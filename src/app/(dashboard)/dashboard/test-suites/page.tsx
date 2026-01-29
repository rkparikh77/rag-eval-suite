'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTestSuites, useDeleteTestSuite } from '@/hooks/use-test-suites';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { ImportModal } from '@/components/forms/import-modal';
import {
  Plus,
  Search,
  MoreVertical,
  FileText,
  Upload,
  Trash2,
  Edit,
  Loader2,
} from 'lucide-react';
import { formatDistanceToNow } from '@/lib/utils/date';

export default function TestSuitesPage() {
  const { data: suites, isLoading, error } = useTestSuites();
  const deleteMutation = useDeleteTestSuite();
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const filteredSuites = suites?.filter(
    (suite) =>
      suite.name.toLowerCase().includes(search.toLowerCase()) ||
      suite.description?.toLowerCase().includes(search.toLowerCase()) ||
      suite.tags?.some((tag) => tag.toLowerCase().includes(search.toLowerCase()))
  );

  const handleDelete = async () => {
    if (deleteId) {
      await deleteMutation.mutateAsync(deleteId);
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--gray-900)]">Test Suites</h1>
          <p className="text-[var(--gray-500)] mt-1">
            Manage your test cases and ground truth data
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setShowImport(true)}>
            <Upload className="w-4 h-4 mr-2" />
            Import
          </Button>
          <Link href="/dashboard/test-suites/new">
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Suite
            </Button>
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--gray-400)]" />
        <Input
          placeholder="Search suites..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--primary-500)]" />
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-[var(--accent-red)]">Error loading test suites</p>
          </CardContent>
        </Card>
      ) : filteredSuites?.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="w-12 h-12 mx-auto mb-4 text-[var(--gray-300)]" />
            <p className="text-[var(--gray-500)]">
              {search ? 'No matching test suites found' : 'No test suites yet'}
            </p>
            {!search && (
              <Link href="/dashboard/test-suites/new">
                <Button className="mt-4">Create your first test suite</Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredSuites?.map((suite) => (
            <Card key={suite.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/dashboard/test-suites/${suite.id}`}
                      className="block"
                    >
                      <h3 className="font-semibold text-lg hover:text-[var(--primary-500)] transition-colors">
                        {suite.name}
                      </h3>
                    </Link>
                    {suite.description && (
                      <p className="text-[var(--gray-500)] mt-1 line-clamp-2">
                        {suite.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <Badge variant="info">{suite.case_count} cases</Badge>
                      {suite.tags?.map((tag) => (
                        <Badge key={tag} variant="default">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-[var(--gray-400)] mt-3">
                      Updated {formatDistanceToNow(suite.updated_at)}
                    </p>
                  </div>
                  <div className="relative ml-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setOpenMenu(openMenu === suite.id ? null : suite.id)
                      }
                    >
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                    {openMenu === suite.id && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setOpenMenu(null)}
                        />
                        <div className="absolute right-0 top-full mt-1 z-20 bg-white rounded-lg shadow-lg border border-[var(--border)] py-1 w-36">
                          <Link
                            href={`/dashboard/test-suites/${suite.id}`}
                            className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--gray-50)]"
                            onClick={() => setOpenMenu(null)}
                          >
                            <Edit className="w-4 h-4" />
                            Edit
                          </Link>
                          <button
                            onClick={() => {
                              setDeleteId(suite.id);
                              setOpenMenu(null);
                            }}
                            className="flex items-center gap-2 px-3 py-2 text-sm w-full text-[var(--accent-red)] hover:bg-[var(--gray-50)]"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete Test Suite"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-[var(--gray-600)]">
            Are you sure you want to delete this test suite? This will also delete
            all associated test cases. This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleDelete}
              isLoading={deleteMutation.isPending}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* Import Modal */}
      <ImportModal isOpen={showImport} onClose={() => setShowImport(false)} />
    </div>
  );
}

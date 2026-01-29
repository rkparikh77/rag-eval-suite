'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useConfigurations, useDeleteConfiguration } from '@/hooks/use-configurations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import {
  Plus,
  Search,
  MoreVertical,
  Settings,
  Trash2,
  Edit,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { formatDistanceToNow } from '@/lib/utils/date';

export default function ConfigurationsPage() {
  const { data: configs, isLoading, error } = useConfigurations();
  const deleteMutation = useDeleteConfiguration();
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const filteredConfigs = configs?.filter(
    (config) =>
      config.name.toLowerCase().includes(search.toLowerCase()) ||
      config.endpoint_url.toLowerCase().includes(search.toLowerCase())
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
          <h1 className="text-2xl font-bold text-[var(--gray-900)]">
            RAG Configurations
          </h1>
          <p className="text-[var(--gray-500)] mt-1">
            Manage your RAG system connections
          </p>
        </div>
        <Link href="/dashboard/configurations/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            New Configuration
          </Button>
        </Link>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--gray-400)]" />
        <Input
          placeholder="Search configurations..."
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
            <p className="text-[var(--accent-red)]">Error loading configurations</p>
          </CardContent>
        </Card>
      ) : filteredConfigs?.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Settings className="w-12 h-12 mx-auto mb-4 text-[var(--gray-300)]" />
            <p className="text-[var(--gray-500)]">
              {search ? 'No matching configurations found' : 'No configurations yet'}
            </p>
            {!search && (
              <Link href="/dashboard/configurations/new">
                <Button className="mt-4">Create your first configuration</Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredConfigs?.map((config) => (
            <Card key={config.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/dashboard/configurations/${config.id}`}
                      className="block"
                    >
                      <h3 className="font-semibold text-lg hover:text-[var(--primary-500)] transition-colors">
                        {config.name}
                      </h3>
                    </Link>
                    <div className="flex items-center gap-2 mt-2 text-sm text-[var(--gray-500)]">
                      <Badge variant="info">{config.method}</Badge>
                      <span className="truncate max-w-md">{config.endpoint_url}</span>
                      <a
                        href={config.endpoint_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[var(--primary-500)] hover:text-[var(--primary-700)]"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                    <p className="text-xs text-[var(--gray-400)] mt-3">
                      Created {formatDistanceToNow(config.created_at)}
                    </p>
                  </div>
                  <div className="relative ml-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setOpenMenu(openMenu === config.id ? null : config.id)
                      }
                    >
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                    {openMenu === config.id && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setOpenMenu(null)}
                        />
                        <div className="absolute right-0 top-full mt-1 z-20 bg-white rounded-lg shadow-lg border border-[var(--border)] py-1 w-36">
                          <Link
                            href={`/dashboard/configurations/${config.id}`}
                            className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--gray-50)]"
                            onClick={() => setOpenMenu(null)}
                          >
                            <Edit className="w-4 h-4" />
                            Edit
                          </Link>
                          <button
                            onClick={() => {
                              setDeleteId(config.id);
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
        title="Delete Configuration"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-[var(--gray-600)]">
            Are you sure you want to delete this configuration? This action cannot
            be undone.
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
    </div>
  );
}

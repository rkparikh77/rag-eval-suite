'use client';

import { useState, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  useTestSuite,
  useUpdateTestSuite,
  useAddTestCases,
  useDeleteTestCases,
} from '@/hooks/use-test-suites';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { TestCaseEditor } from '@/components/forms/test-case-editor';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  Edit,
  Loader2,
  X,
  Download,
} from 'lucide-react';
import { TestCase } from '@/types';

export default function TestSuiteEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: suite, isLoading, error } = useTestSuite(id);
  const updateMutation = useUpdateTestSuite();
  const addCasesMutation = useAddTestCases();
  const deleteCasesMutation = useDeleteTestCases();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [showAddCase, setShowAddCase] = useState(false);
  const [editingCase, setEditingCase] = useState<TestCase | null>(null);
  const [selectedCases, setSelectedCases] = useState<Set<string>>(new Set());

  const startEditing = () => {
    if (suite) {
      setName(suite.name);
      setDescription(suite.description || '');
      setTags(suite.tags || []);
      setIsEditing(true);
    }
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setName('');
    setDescription('');
    setTags([]);
  };

  const saveChanges = async () => {
    await updateMutation.mutateAsync({
      id,
      data: {
        name: name.trim(),
        description: description.trim() || undefined,
        tags,
      },
    });
    setIsEditing(false);
  };

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
      setTagInput('');
    }
  };

  const handleAddCase = async (caseData: {
    query: string;
    ground_truth_answer?: string;
    expected_sources?: string;
  }) => {
    await addCasesMutation.mutateAsync({
      suiteId: id,
      cases: [
        {
          query: caseData.query,
          ground_truth_answer: caseData.ground_truth_answer,
          expected_sources: caseData.expected_sources
            ? JSON.parse(caseData.expected_sources)
            : undefined,
        },
      ],
    });
    setShowAddCase(false);
  };

  const handleDeleteSelected = async () => {
    if (selectedCases.size === 0) return;
    await deleteCasesMutation.mutateAsync({
      suiteId: id,
      caseIds: Array.from(selectedCases),
    });
    setSelectedCases(new Set());
  };

  const toggleSelectCase = (caseId: string) => {
    const newSelected = new Set(selectedCases);
    if (newSelected.has(caseId)) {
      newSelected.delete(caseId);
    } else {
      newSelected.add(caseId);
    }
    setSelectedCases(newSelected);
  };

  const toggleSelectAll = () => {
    if (!suite?.test_cases) return;
    if (selectedCases.size === suite.test_cases.length) {
      setSelectedCases(new Set());
    } else {
      setSelectedCases(new Set(suite.test_cases.map((c) => c.id)));
    }
  };

  const exportToJson = () => {
    if (!suite) return;
    const exportData = {
      name: suite.name,
      description: suite.description,
      tags: suite.tags,
      cases: suite.test_cases?.map((c) => ({
        query: c.query,
        ground_truth_answer: c.ground_truth_answer,
        expected_sources: c.expected_sources,
        metadata: c.metadata,
      })),
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${suite.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--primary-500)]" />
      </div>
    );
  }

  if (error || !suite) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-[var(--accent-red)]">
            {error?.message || 'Test suite not found'}
          </p>
          <Link href="/dashboard/test-suites">
            <Button className="mt-4">Back to Test Suites</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/test-suites"
          className="inline-flex items-center gap-2 text-sm text-[var(--gray-500)] hover:text-[var(--gray-700)]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Test Suites
        </Link>
        <Button variant="secondary" onClick={exportToJson}>
          <Download className="w-4 h-4 mr-2" />
          Export JSON
        </Button>
      </div>

      {/* Suite Info */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{isEditing ? 'Edit Suite' : suite.name}</CardTitle>
          {!isEditing && (
            <Button variant="ghost" size="sm" onClick={startEditing}>
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <div className="space-y-4">
              <Input
                label="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Textarea
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
              />
              <div>
                <label className="block text-sm font-medium text-[var(--gray-700)] mb-1">
                  Tags
                </label>
                <div className="flex gap-2 mb-2">
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === 'Enter' && (e.preventDefault(), handleAddTag())
                    }
                    placeholder="Add a tag..."
                    className="flex-1"
                  />
                  <Button type="button" variant="secondary" onClick={handleAddTag}>
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-[var(--gray-100)] rounded text-sm"
                    >
                      {tag}
                      <button
                        onClick={() => setTags(tags.filter((t) => t !== tag))}
                        className="hover:text-[var(--accent-red)]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={cancelEditing}>
                  Cancel
                </Button>
                <Button onClick={saveChanges} isLoading={updateMutation.isPending}>
                  <Save className="w-4 h-4 mr-2" />
                  Save
                </Button>
              </div>
            </div>
          ) : (
            <div>
              {suite.description && (
                <p className="text-[var(--gray-600)] mb-4">{suite.description}</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Badge variant="info">{suite.test_cases?.length || 0} cases</Badge>
                {suite.tags?.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Test Cases */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Test Cases</CardTitle>
          <div className="flex gap-2">
            {selectedCases.size > 0 && (
              <Button
                variant="danger"
                size="sm"
                onClick={handleDeleteSelected}
                isLoading={deleteCasesMutation.isPending}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete ({selectedCases.size})
              </Button>
            )}
            <Button size="sm" onClick={() => setShowAddCase(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Case
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {suite.test_cases?.length === 0 ? (
            <div className="text-center py-8 text-[var(--gray-500)]">
              <p>No test cases yet</p>
              <Button className="mt-4" onClick={() => setShowAddCase(true)}>
                Add your first test case
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th className="w-10">
                      <input
                        type="checkbox"
                        checked={
                          suite.test_cases &&
                          selectedCases.size === suite.test_cases.length &&
                          suite.test_cases.length > 0
                        }
                        onChange={toggleSelectAll}
                        className="rounded"
                      />
                    </th>
                    <th className="min-w-[200px]">Query</th>
                    <th className="min-w-[200px]">Ground Truth</th>
                    <th className="w-20">Sources</th>
                    <th className="w-20">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {suite.test_cases?.map((testCase) => (
                    <tr key={testCase.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedCases.has(testCase.id)}
                          onChange={() => toggleSelectCase(testCase.id)}
                          className="rounded"
                        />
                      </td>
                      <td>
                        <p className="line-clamp-2 text-sm">{testCase.query}</p>
                      </td>
                      <td>
                        <p className="line-clamp-2 text-sm text-[var(--gray-600)]">
                          {testCase.ground_truth_answer || '-'}
                        </p>
                      </td>
                      <td>
                        <Badge variant="default">
                          {(testCase.expected_sources as unknown[] | null)?.length || 0}
                        </Badge>
                      </td>
                      <td>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingCase(testCase)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Case Modal */}
      <Modal
        isOpen={showAddCase}
        onClose={() => setShowAddCase(false)}
        title="Add Test Case"
        size="lg"
      >
        <TestCaseEditor
          onSave={handleAddCase}
          onCancel={() => setShowAddCase(false)}
          isLoading={addCasesMutation.isPending}
        />
      </Modal>

      {/* Edit Case Modal */}
      <Modal
        isOpen={!!editingCase}
        onClose={() => setEditingCase(null)}
        title="Edit Test Case"
        size="lg"
      >
        {editingCase && (
          <TestCaseEditor
            initialData={{
              query: editingCase.query,
              ground_truth_answer: editingCase.ground_truth_answer || '',
              expected_sources: editingCase.expected_sources
                ? JSON.stringify(editingCase.expected_sources, null, 2)
                : '',
            }}
            onSave={async (data) => {
              // For now, we'll delete and re-add. A proper update endpoint would be better.
              await deleteCasesMutation.mutateAsync({
                suiteId: id,
                caseIds: [editingCase.id],
              });
              await handleAddCase(data);
              setEditingCase(null);
            }}
            onCancel={() => setEditingCase(null)}
            isLoading={addCasesMutation.isPending || deleteCasesMutation.isPending}
          />
        )}
      </Modal>
    </div>
  );
}

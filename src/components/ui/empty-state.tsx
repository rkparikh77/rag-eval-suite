'use client';

import Link from 'next/link';
import {
  FileText,
  Settings,
  PlayCircle,
  BarChart3,
  Plus,
  LucideIcon
} from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
}

export function EmptyState({
  icon: Icon = FileText,
  title,
  description,
  action
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-gray-400" />
      </div>
      <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-500 max-w-md mb-6">{description}</p>
      {action && (
        action.href ? (
          <Link
            href={action.href}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {action.label}
          </Link>
        ) : (
          <button
            onClick={action.onClick}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {action.label}
          </button>
        )
      )}
    </div>
  );
}

export function NoTestSuites() {
  return (
    <EmptyState
      icon={FileText}
      title="No test suites yet"
      description="Create your first test suite to start evaluating your RAG system. Import from CSV or add test cases manually."
      action={{ label: 'Create Test Suite', href: '/dashboard/test-suites/new' }}
    />
  );
}

export function NoConfigurations() {
  return (
    <EmptyState
      icon={Settings}
      title="No RAG configurations"
      description="Configure a connection to your RAG system to start running evaluations."
      action={{ label: 'Add Configuration', href: '/dashboard/configurations/new' }}
    />
  );
}

export function NoEvaluations() {
  return (
    <EmptyState
      icon={PlayCircle}
      title="No evaluations yet"
      description="Run your first evaluation to see how your RAG system performs."
      action={{ label: 'Start Evaluation', href: '/dashboard/evaluations/new' }}
    />
  );
}

export function NoResults() {
  return (
    <EmptyState
      icon={BarChart3}
      title="No results available"
      description="Complete an evaluation to see detailed results and analytics."
    />
  );
}

export function NoTestCases() {
  return (
    <EmptyState
      icon={FileText}
      title="No test cases"
      description="Add test cases to this suite to define what questions your RAG system should answer."
    />
  );
}

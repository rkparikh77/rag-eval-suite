import Link from 'next/link';
import { BarChart3, Zap, Shield, LineChart } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--gray-50)]">
      {/* Header */}
      <header className="border-b border-[var(--border)] bg-white">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[var(--primary-500)] flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <span className="font-mono font-bold text-lg">RAG Eval Suite</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/signup">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-[var(--gray-900)] mb-6">
            Systematic Testing for Your RAG Systems
          </h1>
          <p className="text-xl text-[var(--gray-600)] mb-8 max-w-2xl mx-auto">
            Evaluate retrieval quality, generation accuracy, and system performance
            with comprehensive metrics and LLM-powered analysis.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link href="/signup">
              <Button size="lg">Start Evaluating</Button>
            </Link>
            <Link href="/login">
              <Button variant="secondary" size="lg">View Demo</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-4 bg-white border-y border-[var(--border)]">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-12">
            Everything you need to evaluate RAG systems
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<Zap className="w-6 h-6" />}
              title="Comprehensive Metrics"
              description="Precision, Recall, MRR, Faithfulness, Relevance, and more - all computed automatically for each query."
            />
            <FeatureCard
              icon={<Shield className="w-6 h-6" />}
              title="LLM-as-Judge"
              description="Use GPT-4 or Claude to evaluate response quality with configurable prompts and criteria."
            />
            <FeatureCard
              icon={<LineChart className="w-6 h-6" />}
              title="Visual Insights"
              description="Interactive dashboards with score distributions, trend analysis, and comparison views."
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to improve your RAG?</h2>
          <p className="text-[var(--gray-600)] mb-8">
            Create an account and start running evaluations in minutes.
          </p>
          <Link href="/signup">
            <Button size="lg">Get Started Free</Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-white py-8">
        <div className="max-w-6xl mx-auto px-4 text-center text-sm text-[var(--gray-500)]">
          <p>RAG Eval Suite - Built for systematic RAG evaluation</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="text-center p-6">
      <div className="w-12 h-12 rounded-xl bg-[var(--primary-100)] flex items-center justify-center mx-auto mb-4 text-[var(--primary-700)]">
        {icon}
      </div>
      <h3 className="font-semibold text-lg mb-2">{title}</h3>
      <p className="text-[var(--gray-600)]">{description}</p>
    </div>
  );
}

import { Lightbulb, Plus } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';

interface IdeasPlaceholderPageProps {
  title: string;
  description: string;
}

export function IdeasPlaceholderPage({ title, description }: IdeasPlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{description}</p>
        </div>
      </div>

      <EmptyState
        icon={Lightbulb}
        title="Your vault is ready"
        description="Phase 1 foundation is active. Phase 2 will enable Quick Capture, idea creation, editing, and full detail views."
        action={
          <Button disabled>
            <Plus className="h-4 w-4" />
            <span>Quick Capture (Coming in Phase 2)</span>
          </Button>
        }
      />
    </div>
  );
}

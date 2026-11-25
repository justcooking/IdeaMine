import { useCallback, useEffect, useState } from 'react';
import { Archive, LayoutGrid, Lightbulb, List, Plus, Star } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { useToast } from '../../app/providers';
import { isSupabaseConfigured } from '../../lib/supabase';
import { listIdeas, updateIdea, type IdeaListScope } from '../../services/ideas.service';
import type { Idea } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { IdeaCard } from './IdeaCard';

interface IdeasListPageProps {
  scope: IdeaListScope;
  title: string;
  description: string;
}

interface LayoutOutletContext {
  openQuickCapture: () => void;
  refreshCounter: number;
}

export function IdeasListPage({ scope, title, description }: IdeasListPageProps) {
  const { openQuickCapture, refreshCounter } = useOutletContext<LayoutOutletContext>();
  const { showToast } = useToast();

  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [layout, setLayout] = useState<'grid' | 'list'>(() => {
    const saved = localStorage.getItem('ideamine-layout');
    return saved === 'list' ? 'list' : 'grid';
  });

  const loadIdeas = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await listIdeas(scope);
      setIdeas(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load ideas.', 'error');
    } finally {
      setLoading(false);
    }
  }, [scope, showToast]);

  useEffect(() => {
    loadIdeas();
  }, [loadIdeas, refreshCounter]);

  const handleLayoutChange = (next: 'grid' | 'list') => {
    setLayout(next);
    localStorage.setItem('ideamine-layout', next);
  };

  const handleToggleFavourite = async (idea: Idea) => {
    const nextValue = !idea.is_favourite;
    setIdeas((prev) =>
      prev
        .map((item) => (item.id === idea.id ? { ...item, is_favourite: nextValue } : item))
        .filter((item) => (scope === 'favourites' ? item.is_favourite : true))
    );

    try {
      await updateIdea(idea.id, { is_favourite: nextValue });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update favourite.', 'error');
      loadIdeas();
    }
  };

  const emptyMeta =
    scope === 'favourites'
      ? {
          icon: Star,
          title: 'No favourite ideas yet',
          text: 'Star important ideas to keep them within easy reach here.',
        }
      : scope === 'archived'
      ? {
          icon: Archive,
          title: 'No archived ideas',
          text: 'Ideas you archive stay searchable and recoverable anytime.',
        }
      : {
          icon: Lightbulb,
          title: 'No ideas captured yet',
          text: 'Never let an interesting idea get lost. Capture your first spark in seconds.',
        };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{description}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5">
            <button
              type="button"
              onClick={() => handleLayoutChange('grid')}
              className={`rounded-md p-1.5 cursor-pointer transition-colors ${
                layout === 'grid'
                  ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleLayoutChange('list')}
              className={`rounded-md p-1.5 cursor-pointer transition-colors ${
                layout === 'list'
                  ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'
              }`}
              aria-label="List view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <Button onClick={openQuickCapture}>
            <Plus className="h-4 w-4" />
            <span>New Idea</span>
          </Button>
        </div>
      </div>

      {loading ? (
        <div
          className={
            layout === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
              : 'flex flex-col gap-3'
          }
        >
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-900/60"
            />
          ))}
        </div>
      ) : ideas.length === 0 ? (
        <EmptyState
          icon={emptyMeta.icon}
          title={emptyMeta.title}
          description={emptyMeta.text}
          action={
            scope !== 'archived' ? (
              <Button onClick={openQuickCapture}>
                <Plus className="h-4 w-4" />
                <span>Capture an Idea</span>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div
          className={
            layout === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
              : 'flex flex-col gap-3'
          }
        >
          {ideas.map((idea) => (
            <IdeaCard
              key={idea.id}
              idea={idea}
              layout={layout}
              onToggleFavourite={handleToggleFavourite}
            />
          ))}
        </div>
      )}
    </div>
  );
}

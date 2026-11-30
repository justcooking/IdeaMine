import { useCallback, useEffect, useState } from 'react';
import { Compass, RefreshCw } from 'lucide-react';
import { useToast } from '../../app/providers';
import { listRediscoverIdeas, updateIdea } from '../../services/ideas.service';
import type { Idea } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { IdeaCard } from './IdeaCard';

export function RediscoverPage() {
  const { showToast } = useToast();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listRediscoverIdeas(18);
      setIdeas(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load ideas.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleShuffle = () => {
    setIdeas((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
  };

  const handleToggleFavourite = async (idea: Idea) => {
    const next = !idea.is_favourite;
    setIdeas((prev) =>
      prev.map((item) => (item.id === idea.id ? { ...item, is_favourite: next } : item))
    );
    try {
      await updateIdea(idea.id, { is_favourite: next });
    } catch {
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-editorial text-[28px] leading-[1.15] font-normal text-[#141414] dark:text-[#f4f4f2]">
            Rediscover
          </h1>
          <p className="mt-1 text-sm text-[#525252] dark:text-[#a1a1aa]">
            Older and least-recently revisited gems from your vault
          </p>
        </div>

        {ideas.length > 1 && (
          <Button variant="secondary" onClick={handleShuffle}>
            <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
            <span>Shuffle</span>
          </Button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 rounded-[16px] border border-black/8 dark:border-white/9 bg-[#f6f6f5] dark:bg-[#161618]"
            />
          ))}
        </div>
      ) : ideas.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="Nothing to rediscover yet"
          description="As your vault grows, older ideas you haven't revisited recently will surface here"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ideas.slice(0, 6).map((idea) => (
            <IdeaCard
              key={idea.id}
              idea={idea}
              layout="grid"
              onToggleFavourite={handleToggleFavourite}
            />
          ))}
        </div>
      )}
    </div>
  );
}

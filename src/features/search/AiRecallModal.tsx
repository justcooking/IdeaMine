import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Search } from 'lucide-react';
import { useToast } from '../../app/providers';
import { runAiRecallSearch, type AiRecallMatch } from '../../services/search.service';
import { Dialog } from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

interface AiRecallModalProps {
  open: boolean;
  onClose: () => void;
}

export function AiRecallModal({ open, onClose }: AiRecallModalProps) {
  const { showToast } = useToast();
  const [memory, setMemory] = useState('');
  const [searching, setSearching] = useState(false);
  const [matches, setMatches] = useState<AiRecallMatch[] | null>(null);
  const [mode, setMode] = useState<'ai' | 'local-fuzzy' | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memory.trim()) return;
    setSearching(true);
    try {
      const res = await runAiRecallSearch(memory);
      setMatches(res.matches);
      setMode(res.mode);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Recall search failed.', 'error');
    } finally {
      setSearching(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Memory Recall"
      subtitle="Describe what you remember about an idea—even if you forgot its title"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        <form onSubmit={handleSearch} className="space-y-3">
          <textarea
            rows={3}
            placeholder="e.g., that Islamic app with spaced repetition and audio, or a local-first tool I thought of..."
            value={memory}
            onChange={(e) => setMemory(e.target.value)}
            className="w-full rounded-lg border border-strong bg-surface p-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
          />
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-ink-muted">
              {mode === 'local-fuzzy'
                ? 'Using local keyword recall (deploy ai-recall Edge Function for Gemini matching)'
                : mode === 'ai'
                ? 'Matched with AI Recall'
                : ''}
            </span>
            <Button type="submit" loading={searching} disabled={!memory.trim()}>
              <Search className="h-4 w-4" strokeWidth={1.5} />
              <span>Find Idea</span>
            </Button>
          </div>
        </form>

        {matches !== null && (
          <div className="border-t border-hairline pt-4 space-y-2.5 max-h-80 overflow-y-auto">
            {matches.length === 0 ? (
              <div className="flex flex-col items-center py-6 text-center text-sm text-ink-muted">
                <Compass className="h-5 w-5 mb-2" strokeWidth={1.5} />
                <p>No matching ideas found for that memory</p>
              </div>
            ) : (
              matches.map(({ idea, reason }) => (
                <Link
                  key={idea.id}
                  to={`/ideas/${idea.id}`}
                  onClick={onClose}
                  className="group block rounded-[12px] border border-hairline bg-surface p-3.5 hover:border-accent/40 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-editorial text-base font-medium text-ink group-hover:text-accent">
                      {idea.title}
                    </h4>
                    <ArrowRight className="h-4 w-4 text-ink-muted shrink-0" strokeWidth={1.5} />
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">{reason}</p>
                  {idea.category && (
                    <div className="mt-2">
                      <Badge colorDot={idea.category.color}>{idea.category.name}</Badge>
                    </div>
                  )}
                </Link>
              ))
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}

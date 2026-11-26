import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GitFork, Plus, Search, X } from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import {
  connectIdeas,
  disconnectIdeas,
  type RelatedIdeaItem,
} from '../../services/relationships.service';
import { listIdeas } from '../../services/ideas.service';
import type { Idea } from '../../types/domain';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';

interface RelatedIdeasPanelProps {
  ideaId: string;
  related: RelatedIdeaItem[];
  onRefresh: () => Promise<void>;
}

export function RelatedIdeasPanel({ ideaId, related, onRefresh }: RelatedIdeasPanelProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [candidates, setCandidates] = useState<Idea[]>([]);
  const [filterText, setFilterText] = useState('');
  const [loadingCandidates, setLoadingCandidates] = useState(false);

  const openPicker = async () => {
    setPickerOpen(true);
    setFilterText('');
    setLoadingCandidates(true);
    try {
      const all = await listIdeas('all');
      setCandidates(all);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load ideas.', 'error');
    } finally {
      setLoadingCandidates(false);
    }
  };

  const handleConnect = async (targetId: string) => {
    if (!user) return;
    try {
      await connectIdeas(user.id, ideaId, targetId);
      await onRefresh();
      showToast('Ideas connected.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to connect ideas.', 'error');
    }
  };

  const handleDisconnect = async (relationshipId: string) => {
    try {
      await disconnectIdeas(relationshipId);
      await onRefresh();
      showToast('Connection removed.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove connection.', 'error');
    }
  };

  const connectedIds = new Set(related.map((r) => r.idea.id));
  const available = candidates
    .filter((c) => c.id !== ideaId && !connectedIds.has(c.id))
    .filter((c) =>
      filterText.trim()
        ? c.title.toLowerCase().includes(filterText.trim().toLowerCase())
        : true
    );

  return (
    <section className="rounded-[16px] border border-[rgba(31,27,22,0.09)] dark:border-[rgba(239,233,222,0.09)] bg-[#fdfbf7] dark:bg-[#1c1a18] p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium">
          <GitFork className="h-4 w-4 text-[#7b7266] dark:text-[#8a847a]" strokeWidth={1.5} />
          <span>Connected Ideas</span>
        </div>
        <Button size="sm" variant="ghost" onClick={openPicker}>
          <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Connect</span>
        </Button>
      </div>

      {related.length === 0 ? (
        <p className="text-xs text-[#7b7266] dark:text-[#8a847a]">
          No connected ideas yet. Link related concepts to build your idea network.
        </p>
      ) : (
        <div className="space-y-2">
          {related.map(({ relationshipId, idea }) => (
            <div
              key={relationshipId}
              className="flex items-center justify-between gap-2 rounded-[10px] border border-[rgba(31,27,22,0.08)] dark:border-[rgba(239,233,222,0.08)] px-3 py-2.5"
            >
              <Link
                to={`/ideas/${idea.id}`}
                className="group flex items-center gap-2 min-w-0 flex-1"
              >
                <span className="truncate text-sm font-medium text-[#1f1b16] dark:text-[#efe9de] group-hover:text-[#b45309] dark:group-hover:text-[#d97706]">
                  {idea.title}
                </span>
                {idea.category && (
                  <Badge colorDot={idea.category.color} className="hidden sm:inline-flex">
                    {idea.category.name}
                  </Badge>
                )}
                <ArrowRight className="h-3.5 w-3.5 text-[#7b7266] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
              </Link>
              <button
                type="button"
                onClick={() => handleDisconnect(relationshipId)}
                className="rounded p-1 text-[#7b7266] hover:bg-[#dc2626]/10 hover:text-[#dc2626] cursor-pointer shrink-0"
                aria-label={`Disconnect ${idea.title}`}
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Connect Related Idea"
        subtitle="Connections are bidirectional and never merge ideas"
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7b7266]"
              strokeWidth={1.5}
            />
            <input
              type="search"
              placeholder="Search ideas"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              className="h-9 w-full rounded-lg border border-[rgba(31,27,22,0.12)] dark:border-[rgba(239,233,222,0.12)] bg-[#fdfbf7] dark:bg-[#1c1a18] pl-9 pr-3 text-sm focus:border-[#b45309] focus:outline-none"
            />
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2">
            {loadingCandidates ? (
              <p className="py-6 text-center text-sm text-[#7b7266]">Loading ideas...</p>
            ) : available.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#7b7266]">
                No available ideas to connect.
              </p>
            ) : (
              available.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-[10px] border border-[rgba(31,27,22,0.08)] dark:border-[rgba(239,233,222,0.08)] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.title}</p>
                    {item.category && (
                      <p className="text-xs text-[#7b7266]">{item.category.name}</p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleConnect(item.id)}
                  >
                    Connect
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </Dialog>
    </section>
  );
}

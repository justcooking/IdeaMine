import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import {
  emptyTrash,
  listTrashIdeas,
  permanentlyDeleteIdea,
  restoreFromTrash,
} from '../../services/ideas.service';
import type { Idea } from '../../types/domain';
import { formatRelativeDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { EmptyState } from '../../components/ui/EmptyState';

export function TrashPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmEmptyOpen, setConfirmEmptyOpen] = useState(false);
  const [emptying, setEmptying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setIdeas(await listTrashIdeas());
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load trash.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRestore = async (idea: Idea) => {
    try {
      await restoreFromTrash(idea.id);
      setIdeas((prev) => prev.filter((i) => i.id !== idea.id));
      showToast(`Restored "${idea.title}".`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to restore idea.', 'error');
    }
  };

  const handlePermanentDelete = async (idea: Idea) => {
    try {
      await permanentlyDeleteIdea(idea.id);
      setIdeas((prev) => prev.filter((i) => i.id !== idea.id));
      showToast(`Permanently deleted "${idea.title}".`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete idea.', 'error');
    }
  };

  const handleEmptyTrash = async () => {
    if (!user) return;
    setEmptying(true);
    try {
      await emptyTrash(user.id);
      setIdeas([]);
      setConfirmEmptyOpen(false);
      showToast('Trash emptied.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to empty trash.', 'error');
    } finally {
      setEmptying(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-editorial text-[28px] leading-[1.15] font-normal text-[#141414] dark:text-[#f4f4f2]">
            Trash
          </h1>
          <p className="mt-1 text-sm text-[#525252] dark:text-[#a1a1aa]">
            Restore deleted ideas or remove them permanently
          </p>
        </div>

        {ideas.length > 0 && (
          <Button variant="danger" size="sm" onClick={() => setConfirmEmptyOpen(true)}>
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Empty Trash</span>
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-20 rounded-[16px] border border-black/8 dark:border-white/9 bg-[#f6f6f5] dark:bg-[#161618]"
            />
          ))}
        </div>
      ) : ideas.length === 0 ? (
        <EmptyState
          icon={Trash2}
          title="Trash is empty"
          description="Ideas you move to trash appear here so you can recover them anytime"
        />
      ) : (
        <div className="space-y-3">
          {ideas.map((idea) => (
            <div
              key={idea.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[16px] border border-black/8 dark:border-white/9 bg-[#f6f6f5] dark:bg-[#161618] px-5 py-4"
            >
              <div className="min-w-0">
                <h3 className="font-editorial text-lg font-medium text-[#141414] dark:text-[#f4f4f2] truncate">
                  {idea.title}
                </h3>
                <p className="font-mono-meta text-[11px] text-[#737373] dark:text-[#71717a]">
                  Deleted {idea.deleted_at ? formatRelativeDate(idea.deleted_at) : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleRestore(idea)}
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Restore</span>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-[#dc2626] hover:bg-[#dc2626]/10 dark:text-[#e5484d]"
                  onClick={() => handlePermanentDelete(idea)}
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Delete</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={confirmEmptyOpen}
        onClose={() => setConfirmEmptyOpen(false)}
        title="Empty Trash"
        subtitle="Permanently delete all ideas currently in trash"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#525252] dark:text-[#a1a1aa]">
            This will permanently delete <strong>{ideas.length}</strong>{' '}
            {ideas.length === 1 ? 'idea' : 'ideas'} and cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmEmptyOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={emptying} onClick={handleEmptyTrash}>
              Empty Trash
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

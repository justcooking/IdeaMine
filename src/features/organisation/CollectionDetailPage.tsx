import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Layers, Plus, X } from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import {
  addIdeaToCollection,
  getCollectionById,
  listCollectionIdeas,
  removeIdeaFromCollection,
} from '../../services/organisation.service';
import { listIdeas, updateIdea } from '../../services/ideas.service';
import type { Collection, Idea } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { IdeaCard } from '../ideas/IdeaCard';

export function CollectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [collection, setCollection] = useState<Collection | null>(null);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [allIdeas, setAllIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [col, colIdeas] = await Promise.all([
        getCollectionById(id),
        listCollectionIdeas(id),
      ]);
      setCollection(col);
      setIdeas(colIdeas);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load collection.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openPicker = async () => {
    setPickerOpen(true);
    try {
      setAllIdeas(await listIdeas('all'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load ideas.', 'error');
    }
  };

  const handleAddIdea = async (idea: Idea) => {
    if (!user || !collection) return;
    try {
      await addIdeaToCollection(user.id, collection.id, idea.id);
      setIdeas((prev) => (prev.some((i) => i.id === idea.id) ? prev : [idea, ...prev]));
      showToast(`Added "${idea.title}" to collection.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add idea.', 'error');
    }
  };

  const handleRemoveIdea = async (ideaId: string) => {
    if (!collection) return;
    try {
      await removeIdeaFromCollection(collection.id, ideaId);
      setIdeas((prev) => prev.filter((i) => i.id !== ideaId));
      showToast('Removed idea from collection.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove idea.', 'error');
    }
  };

  const handleToggleFavourite = async (idea: Idea) => {
    const nextValue = !idea.is_favourite;
    setIdeas((prev) =>
      prev.map((item) => (item.id === idea.id ? { ...item, is_favourite: nextValue } : item))
    );
    try {
      await updateIdea(idea.id, { is_favourite: nextValue });
    } catch {
      load();
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-40 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="space-y-4">
        <Link
          to="/collections"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Collections</span>
        </Link>
        <p className="text-sm text-zinc-500">Collection not found.</p>
      </div>
    );
  }

  const memberIds = new Set(ideas.map((i) => i.id));
  const availableIdeas = allIdeas.filter((i) => !memberIds.has(i.id));

  return (
    <div className="space-y-6">
      <Link
        to="/collections"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Collections</span>
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{collection.name}</h1>
          {collection.description && (
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {collection.description}
            </p>
          )}
        </div>
        <Button onClick={openPicker}>
          <Plus className="h-4 w-4" />
          <span>Add Idea</span>
        </Button>
      </div>

      {ideas.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No ideas in this collection yet"
          description="Add existing ideas from your vault to group them under this theme."
          action={
            <Button onClick={openPicker}>
              <Plus className="h-4 w-4" />
              <span>Add Existing Idea</span>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {ideas.map((idea) => (
            <div key={idea.id} className="relative group">
              <IdeaCard
                idea={idea}
                layout="list"
                onToggleFavourite={handleToggleFavourite}
              />
              <button
                type="button"
                onClick={() => handleRemoveIdea(idea.id)}
                title="Remove from collection"
                className="absolute right-3 top-3 rounded-lg p-1 text-zinc-400 opacity-0 group-hover:opacity-100 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition-opacity cursor-pointer"
                aria-label={`Remove ${idea.title} from collection`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={`Add Ideas to "${collection.name}"`}
        maxWidthClass="max-w-lg"
      >
        <div className="max-h-80 overflow-y-auto space-y-2">
          {availableIdeas.length === 0 ? (
            <p className="py-6 text-center text-sm text-zinc-500">
              All your active ideas are already in this collection (or no ideas exist yet).
            </p>
          ) : (
            availableIdeas.map((idea) => (
              <div
                key={idea.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{idea.title}</p>
                  {idea.category && (
                    <p className="text-xs text-zinc-400">{idea.category.name}</p>
                  )}
                </div>
                <Button size="sm" variant="secondary" onClick={() => handleAddIdea(idea)}>
                  Add
                </Button>
              </div>
            ))
          )}
        </div>
      </Dialog>
    </div>
  );
}

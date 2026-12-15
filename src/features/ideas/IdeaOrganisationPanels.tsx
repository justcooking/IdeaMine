import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Plus, Tag as TagIcon, X } from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import {
  addIdeaToCollection,
  addTagToIdea,
  createTag,
  removeIdeaFromCollection,
  removeTagFromIdea,
} from '../../services/organisation.service';
import type { Collection, Idea, Tag } from '../../types/domain';
import { Button } from '../../components/ui/Button';

interface IdeaOrganisationPanelsProps {
  idea: Idea;
  allTags: Tag[];
  allCollections: Collection[];
  onIdeaUpdate: React.Dispatch<React.SetStateAction<Idea | null>>;
  onAllTagsUpdate: React.Dispatch<React.SetStateAction<Tag[]>>;
}

export const IdeaOrganisationPanels = React.memo(function IdeaOrganisationPanels({
  idea,
  allTags,
  allCollections,
  onIdeaUpdate,
  onAllTagsUpdate,
}: IdeaOrganisationPanelsProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [newTagInput, setNewTagInput] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState('');

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTagInput.trim()) return;
    const clean = newTagInput.trim();

    try {
      let tag = allTags.find((t) => t.name.toLowerCase() === clean.toLowerCase());
      if (!tag) {
        tag = await createTag(user.id, clean);
        const createdTag = tag;
        onAllTagsUpdate((prev) =>
          [...prev, createdTag].sort((a, b) => a.name.localeCompare(b.name))
        );
      }
      await addTagToIdea(user.id, idea.id, tag.id);
      const attachedTag = tag;
      onIdeaUpdate((prev) =>
        prev
          ? {
              ...prev,
              tags: prev.tags?.some((t) => t.id === attachedTag.id)
                ? prev.tags
                : [...(prev.tags ?? []), attachedTag],
            }
          : prev
      );
      setNewTagInput('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to attach tag.', 'error');
    }
  };

  const handleRemoveTag = async (tagId: string) => {
    try {
      await removeTagFromIdea(idea.id, tagId);
      onIdeaUpdate((prev) =>
        prev ? { ...prev, tags: (prev.tags ?? []).filter((t) => t.id !== tagId) } : prev
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove tag.', 'error');
    }
  };

  const handleAddCollection = async (collectionId: string) => {
    if (!user || !collectionId) return;
    const col = allCollections.find((c) => c.id === collectionId);
    if (!col) return;
    try {
      await addIdeaToCollection(user.id, collectionId, idea.id);
      onIdeaUpdate((prev) =>
        prev
          ? {
              ...prev,
              collections: prev.collections?.some((c) => c.id === col.id)
                ? prev.collections
                : [...(prev.collections ?? []), col],
            }
          : prev
      );
      setSelectedCollectionId('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add to collection.', 'error');
    }
  };

  const handleRemoveCollection = async (collectionId: string) => {
    try {
      await removeIdeaFromCollection(collectionId, idea.id);
      onIdeaUpdate((prev) =>
        prev
          ? {
              ...prev,
              collections: (prev.collections ?? []).filter((c) => c.id !== collectionId),
            }
          : prev
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove from collection.', 'error');
    }
  };

  const assignedColIds = new Set((idea.collections ?? []).map((c) => c.id));
  const unassignedCollections = allCollections.filter((c) => !assignedColIds.has(c.id));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <TagIcon className="h-4 w-4 text-zinc-400" />
          <span>Tags</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(idea.tags ?? []).map((tag) => (
            <span
              key={tag.id}
              className="inline-flex items-center gap-1 rounded-full bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-200"
            >
              <Link to={`/ideas?tag=${tag.id}`} className="hover:text-blue-600">
                #{tag.name}
              </Link>
              <button
                type="button"
                onClick={() => handleRemoveTag(tag.id)}
                className="text-zinc-400 hover:text-red-500 cursor-pointer"
                aria-label={`Remove tag ${tag.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {(idea.tags ?? []).length === 0 && (
            <span className="text-xs text-zinc-400">No tags attached.</span>
          )}
        </div>

        <form onSubmit={handleAddTag} className="flex items-center gap-2 pt-1">
          <input
            list="existing-tags-list"
            placeholder="Add or create tag..."
            value={newTagInput}
            onChange={(e) => setNewTagInput(e.target.value)}
            className="h-8 flex-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2.5 text-xs focus:border-blue-500 focus:outline-none"
          />
          <datalist id="existing-tags-list">
            {allTags.map((t) => (
              <option key={t.id} value={t.name} />
            ))}
          </datalist>
          <Button type="submit" size="sm" variant="secondary">
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </Button>
        </form>
      </section>

      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Layers className="h-4 w-4 text-zinc-400" />
          <span>Collections</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(idea.collections ?? []).map((col) => (
            <span
              key={col.id}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-200 dark:border-zinc-700 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-200"
            >
              <Link to={`/collections/${col.id}`} className="hover:text-blue-600">
                {col.name}
              </Link>
              <button
                type="button"
                onClick={() => handleRemoveCollection(col.id)}
                className="text-zinc-400 hover:text-red-500 cursor-pointer"
                aria-label={`Remove from ${col.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {(idea.collections ?? []).length === 0 && (
            <span className="text-xs text-zinc-400">Not in any collection.</span>
          )}
        </div>

        {unassignedCollections.length > 0 && (
          <div className="flex items-center gap-2 pt-1">
            <select
              value={selectedCollectionId}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedCollectionId(val);
                if (val) handleAddCollection(val);
              }}
              className="h-8 flex-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2.5 text-xs focus:border-blue-500 focus:outline-none"
            >
              <option value="">Add to collection...</option>
              {unassignedCollections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>
    </div>
  );
});

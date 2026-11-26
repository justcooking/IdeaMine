import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Tag as TagIcon, Trash2 } from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import { createTag, deleteTag, listTags } from '../../services/organisation.service';
import type { Tag } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';

export function TagsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTagName, setNewTagName] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setTags(await listTags());
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load tags.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTagName.trim()) return;
    setCreating(true);
    try {
      const created = await createTag(user.id, newTagName);
      setTags((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setNewTagName('');
      showToast(`Tag "#${created.name}" created.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create tag.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (tag: Tag) => {
    try {
      await deleteTag(tag.id);
      setTags((prev) => prev.filter((t) => t.id !== tag.id));
      showToast(`Tag "#${tag.name}" removed.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete tag.', 'error');
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Tags</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Reusable labels to connect concepts across different categories.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="flex flex-col sm:flex-row sm:items-end gap-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4"
      >
        <div className="flex-1">
          <Input
            label="New Tag"
            placeholder="e.g., arabic, spaced-repetition, local-first, rust..."
            value={newTagName}
            onChange={(e) => setNewTagName(e.target.value)}
            required
          />
        </div>
        <Button type="submit" loading={creating} className="h-10">
          <Plus className="h-4 w-4" />
          <span>Add Tag</span>
        </Button>
      </form>

      {loading ? (
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="h-9 w-28 animate-pulse rounded-full bg-zinc-100 dark:bg-zinc-900"
            />
          ))}
        </div>
      ) : tags.length === 0 ? (
        <EmptyState
          icon={TagIcon}
          title="No tags yet"
          description="Create reusable tags above or directly while editing any idea."
        />
      ) : (
        <div className="flex flex-wrap gap-2.5">
          {tags.map((tag) => (
            <div
              key={tag.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-3.5 pr-2 py-1.5 text-sm"
            >
              <Link
                to={`/ideas?tag=${tag.id}`}
                className="font-medium text-zinc-700 dark:text-zinc-200 hover:text-blue-600 dark:hover:text-blue-400"
              >
                #{tag.name}
              </Link>
              <button
                type="button"
                onClick={() => handleDelete(tag)}
                className="rounded-full p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 cursor-pointer"
                aria-label={`Delete tag ${tag.name}`}
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

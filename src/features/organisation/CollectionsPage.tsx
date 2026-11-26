import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import {
  createCollection,
  deleteCollection,
  listCollections,
  updateCollection,
} from '../../services/organisation.service';
import type { Collection } from '../../types/domain';
import { formatRelativeDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';

export function CollectionsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState<Collection | null>(null);
  const [deletingTarget, setDeletingTarget] = useState<Collection | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCollections(await listCollections());
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load collections.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;
    setSaving(true);
    try {
      const created = await createCollection(user.id, name, description);
      setCollections((prev) => [created, ...prev]);
      setName('');
      setDescription('');
      setCreateOpen(false);
      showToast('Collection created.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create collection.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !name.trim()) return;
    setSaving(true);
    try {
      const updated = await updateCollection(editing.id, { name, description });
      setCollections((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setEditing(null);
      setName('');
      setDescription('');
      showToast('Collection updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update collection.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingTarget) return;
    setSaving(true);
    try {
      await deleteCollection(deletingTarget.id);
      setCollections((prev) => prev.filter((c) => c.id !== deletingTarget.id));
      setDeletingTarget(null);
      showToast('Collection deleted. Your ideas remain safe.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete collection.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Collections</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Group related ideas around a broader ecosystem, theme, or vision.
          </p>
        </div>

        <Button
          onClick={() => {
            setName('');
            setDescription('');
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>New Collection</span>
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900"
            />
          ))}
        </div>
      ) : collections.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No collections yet"
          description="Create a collection to group related ideas together—like an Arabic Learning Ecosystem or AI Tools."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Create Collection</span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {collections.map((col) => (
            <div
              key={col.id}
              className="group flex flex-col justify-between rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
            >
              <Link to={`/collections/${col.id}`} className="block space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    {col.name}
                  </h3>
                  <ArrowRight className="h-4 w-4 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                {col.description && (
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 line-clamp-2">
                    {col.description}
                  </p>
                )}
              </Link>

              <div className="mt-4 flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <span className="text-xs text-zinc-400">
                  Updated {formatRelativeDate(col.updated_at)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(col);
                      setName(col.name);
                      setDescription(col.description ?? '');
                    }}
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                    aria-label={`Edit ${col.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingTarget(col)}
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 cursor-pointer"
                    aria-label={`Delete ${col.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog
        open={createOpen || Boolean(editing)}
        onClose={() => {
          setCreateOpen(false);
          setEditing(null);
        }}
        title={editing ? 'Edit Collection' : 'New Collection'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={editing ? handleUpdate : handleCreate} className="space-y-4">
          <Input
            label="Name"
            placeholder="e.g., Arabic Learning Ecosystem"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Description (optional)
            </label>
            <textarea
              rows={3}
              placeholder="What ties the ideas in this collection together?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setCreateOpen(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Changes' : 'Create Collection'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog
        open={Boolean(deletingTarget)}
        onClose={() => setDeletingTarget(null)}
        title="Delete Collection"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            Delete <strong>{deletingTarget?.name}</strong>? Ideas inside this collection will{' '}
            <strong>not</strong> be deleted.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeletingTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={saving} onClick={handleDelete}>
              Delete Collection
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

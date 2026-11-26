import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, Pencil, Plus, Trash2, ArrowRight } from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../../services/organisation.service';
import type { Category } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';

const COLOR_PRESETS = [
  '#3b82f6',
  '#06b6d4',
  '#8b5cf6',
  '#6366f1',
  '#10b981',
  '#14b8a6',
  '#f59e0b',
  '#ec4899',
  '#ef4444',
  '#64748b',
];

export function CategoriesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#10b981');
  const [creating, setCreating] = useState(false);

  const [editing, setEditing] = useState<Category | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('#3b82f6');
  const [savingEdit, setSavingEdit] = useState(false);

  const [deletingTarget, setDeletingTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCategories(await listCategories());
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load categories.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newName.trim()) return;
    setCreating(true);
    try {
      const created = await createCategory(user.id, newName, newColor);
      setCategories((prev) => [...prev, created]);
      setNewName('');
      showToast(`Category "${created.name}" created.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create category.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setEditName(cat.name);
    setEditColor(cat.color || '#3b82f6');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editName.trim()) return;
    setSavingEdit(true);
    try {
      const updated = await updateCategory(editing.id, {
        name: editName,
        color: editColor,
      });
      setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setEditing(null);
      showToast('Category updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update category.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingTarget) return;
    setDeleting(true);
    try {
      await deleteCategory(deletingTarget.id);
      setCategories((prev) => prev.filter((c) => c.id !== deletingTarget.id));
      setDeletingTarget(null);
      showToast('Category deleted. Associated ideas were preserved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete category.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Classify ideas across Tech, Islamic, Research, and any custom domains you add.
        </p>
      </div>

      {/* Create Custom Category */}
      <form
        onSubmit={handleCreate}
        className="flex flex-col sm:flex-row sm:items-end gap-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4"
      >
        <div className="flex-1">
          <Input
            label="New Category"
            placeholder="e.g., Islamic Reflections, Hardware, Book Notes..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Color</span>
          <div className="flex items-center gap-1.5 h-10">
            {COLOR_PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setNewColor(c)}
                className={`h-6 w-6 rounded-full cursor-pointer transition-transform ${
                  newColor === c ? 'ring-2 ring-offset-2 ring-zinc-900 dark:ring-zinc-100 scale-110' : ''
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Select color ${c}`}
              />
            ))}
          </div>
        </div>
        <Button type="submit" loading={creating} className="h-10">
          <Plus className="h-4 w-4" />
          <span>Add Category</span>
        </Button>
      </form>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-20 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900"
            />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No categories yet"
          description="Create your first category above to organise your ideas."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3.5"
            >
              <Link
                to={`/ideas?category=${cat.id}`}
                className="flex items-center gap-3 min-w-0 flex-1 group"
              >
                <span
                  className="h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color || '#64748b' }}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    {cat.name}
                  </p>
                  {cat.is_default && (
                    <span className="text-[11px] text-zinc-400">Default</span>
                  )}
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity ml-1" />
              </Link>

              <div className="flex items-center gap-1 ml-2">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                  aria-label={`Rename ${cat.name}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeletingTarget(cat)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 cursor-pointer"
                  aria-label={`Delete ${cat.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Rename Dialog */}
      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Category"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <Input
            label="Category Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            required
          />
          <div className="flex flex-wrap gap-2">
            {COLOR_PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setEditColor(c)}
                className={`h-6 w-6 rounded-full cursor-pointer ${
                  editColor === c ? 'ring-2 ring-offset-2 ring-zinc-900 dark:ring-zinc-100' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingEdit}>
              Save
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog
        open={Boolean(deletingTarget)}
        onClose={() => setDeletingTarget(null)}
        title="Delete Category"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            Delete <strong>{deletingTarget?.name}</strong>? Your ideas in this category will{' '}
            <strong>not</strong> be deleted—they will simply become uncategorised.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeletingTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleDelete}>
              Delete Category
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

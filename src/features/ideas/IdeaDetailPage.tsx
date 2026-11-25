import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  Clock,
  Pencil,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useToast } from '../../app/providers';
import {
  getIdeaById,
  listCategories,
  permanentlyDeleteIdea,
  softDeleteIdea,
  updateIdea,
} from '../../services/ideas.service';
import { IDEA_STATUSES, type Category, type Idea, type IdeaStatus } from '../../types/domain';
import { cn, formatFullDate } from '../../lib/utils';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Input } from '../../components/ui/Input';

export function IdeaDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [idea, setIdea] = useState<Idea | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Edit form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contentText, setContentText] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<IdeaStatus | ''>('');

  const syncForm = (data: Idea) => {
    setTitle(data.title);
    setDescription(data.description ?? '');
    setContentText(data.content_text ?? '');
    setCategoryId(data.category_id ?? '');
    setStatus(data.status ?? '');
  };

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [fetchedIdea, fetchedCategories] = await Promise.all([
        getIdeaById(id),
        listCategories(),
      ]);
      setIdea(fetchedIdea);
      setCategories(fetchedCategories);
      if (fetchedIdea) syncForm(fetchedIdea);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load idea.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Warn before closing tab if editing with unsaved changes
  const isDirty =
    editing &&
    idea !== null &&
    (title !== idea.title ||
      description !== (idea.description ?? '') ||
      contentText !== (idea.content_text ?? '') ||
      categoryId !== (idea.category_id ?? '') ||
      status !== (idea.status ?? ''));

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const handleSave = async () => {
    if (!idea) return;
    if (!title.trim()) {
      showToast('Title cannot be empty.', 'error');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateIdea(idea.id, {
        title,
        description: description || null,
        content_text: contentText || null,
        category_id: categoryId || null,
        status: status || null,
      });
      setIdea(updated);
      syncForm(updated);
      setEditing(false);
      showToast('Idea saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavourite = async () => {
    if (!idea) return;
    try {
      const updated = await updateIdea(idea.id, { is_favourite: !idea.is_favourite });
      setIdea(updated);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update favourite.', 'error');
    }
  };

  const handleToggleArchive = async () => {
    if (!idea) return;
    const nextArchived = !idea.is_archived;
    try {
      const updated = await updateIdea(idea.id, { is_archived: nextArchived });
      setIdea(updated);
      showToast(nextArchived ? 'Idea archived.' : 'Idea restored from archive.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update archive state.', 'error');
    }
  };

  const handleDelete = async (permanent: boolean) => {
    if (!idea) return;
    setDeleting(true);
    try {
      if (permanent) {
        await permanentlyDeleteIdea(idea.id);
        showToast('Idea permanently deleted.', 'success');
      } else {
        await softDeleteIdea(idea.id);
        showToast('Idea moved to trash.', 'success');
      }
      navigate('/ideas');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete idea.', 'error');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl space-y-4">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-64 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
      </div>
    );
  }

  if (!idea) {
    return (
      <div className="max-w-2xl space-y-4">
        <Link
          to="/ideas"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Ideas</span>
        </Link>
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center">
          <h1 className="text-lg font-semibold">Idea not found</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            This idea may have been deleted or you don't have access to it.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/ideas"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Ideas</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggleFavourite}
            title={idea.is_favourite ? 'Remove from favourites' : 'Add to favourites'}
          >
            <Star
              className={cn(
                'h-4 w-4',
                idea.is_favourite ? 'fill-amber-500 text-amber-500' : 'text-zinc-400'
              )}
            />
            <span>{idea.is_favourite ? 'Favourited' : 'Favourite'}</span>
          </Button>

          {!editing ? (
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  syncForm(idea);
                  setEditing(false);
                }}
              >
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </Button>
              <Button size="sm" loading={saving} onClick={handleSave}>
                <Save className="h-3.5 w-3.5" />
                <span>Save</span>
              </Button>
            </>
          )}

          <Button variant="ghost" size="sm" onClick={handleToggleArchive}>
            {idea.is_archived ? (
              <>
                <ArchiveRestore className="h-4 w-4" />
                <span>Unarchive</span>
              </>
            ) : (
              <>
                <Archive className="h-4 w-4" />
                <span>Archive</span>
              </>
            )}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
            onClick={() => setDeleteDialogOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </Button>
        </div>
      </div>

      {/* Main Idea Card */}
      <article className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-6">
        {editing ? (
          <div className="space-y-4">
            <Input
              label="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Uncategorised</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as IdeaStatus | '')}
                  className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">No status</option>
                  {IDEA_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Original Summary
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Core summary of the idea..."
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Detailed Notes (Rich-text editor arrives in Phase 4)
              </label>
              <textarea
                rows={8}
                value={contentText}
                onChange={(e) => setContentText(e.target.value)}
                placeholder="Expand on the concept, architecture, references, or thoughts..."
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>
        ) : (
          <>
            <header className="space-y-3 border-b border-zinc-100 dark:border-zinc-800 pb-5">
              <div className="flex flex-wrap items-center gap-2">
                {idea.category && (
                  <Badge colorDot={idea.category.color}>{idea.category.name}</Badge>
                )}
                {idea.status && <StatusBadge status={idea.status} />}
                {idea.is_archived && <Badge>Archived</Badge>}
              </div>

              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                {idea.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 dark:text-zinc-500">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Created {formatFullDate(idea.created_at)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Updated {formatFullDate(idea.updated_at)}
                </span>
              </div>
            </header>

            <section className="space-y-4">
              {idea.description ? (
                <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/50 p-4 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                  {idea.description}
                </div>
              ) : (
                <p className="text-sm italic text-zinc-400">No summary added yet.</p>
              )}

              {idea.content_text && (
                <div className="prose prose-zinc dark:prose-invert max-w-none text-sm leading-relaxed whitespace-pre-wrap text-zinc-800 dark:text-zinc-200">
                  {idea.content_text}
                </div>
              )}
            </section>
          </>
        )}
      </article>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title="Delete Idea"
        subtitle="Are you sure you want to remove this idea from your vault?"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            You can move <strong>{idea.title}</strong> to trash (recoverable in the database) or
            permanently delete it right away.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              loading={deleting}
              onClick={() => handleDelete(false)}
            >
              Move to Trash
            </Button>
            <Button
              variant="danger"
              loading={deleting}
              onClick={() => handleDelete(true)}
            >
              Delete Permanently
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

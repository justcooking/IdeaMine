import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  Clock,
  Download,
  Layers,
  Pencil,
  Plus,
  Save,
  Star,
  Tag as TagIcon,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import {
  getIdeaById,
  permanentlyDeleteIdea,
  softDeleteIdea,
  updateIdea,
} from '../../services/ideas.service';
import {
  addIdeaToCollection,
  addTagToIdea,
  createTag,
  listCategories,
  listCollections,
  listTags,
  removeIdeaFromCollection,
  removeTagFromIdea,
} from '../../services/organisation.service';
import {
  listDecisions,
  listDevelopmentEntries,
  listReferences,
} from '../../services/evolution.service';
import { listAttachments } from '../../services/attachments.service';
import { exportSingleIdea } from '../../services/export.service';
import {
  listRelatedIdeas,
  type RelatedIdeaItem,
} from '../../services/relationships.service';
import {
  IDEA_STATUSES,
  type Attachment,
  type Category,
  type Collection,
  type Decision,
  type DevelopmentEntry,
  type Idea,
  type IdeaStatus,
  type Reference,
  type Tag,
} from '../../types/domain';
import { cn, formatFullDate } from '../../lib/utils';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Input } from '../../components/ui/Input';
import { RichTextEditor } from '../../components/editor/RichTextEditor';
import { RichTextViewer } from '../../components/editor/RichTextViewer';
import { DevelopmentEntriesPanel } from '../evolution/DevelopmentEntriesPanel';
import { ReferencesPanel } from '../evolution/ReferencesPanel';
import { DecisionsPanel } from '../evolution/DecisionsPanel';
import { AttachmentsPanel } from '../evolution/AttachmentsPanel';
import { RelatedIdeasPanel } from '../graph/RelatedIdeasPanel';

export function IdeaDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [idea, setIdea] = useState<Idea | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [allCollections, setAllCollections] = useState<Collection[]>([]);
  const [entries, setEntries] = useState<DevelopmentEntry[]>([]);
  const [references, setReferences] = useState<Reference[]>([]);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [related, setRelated] = useState<RelatedIdeaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [autoSaveState, setAutoSaveState] = useState<'idle' | 'saving' | 'saved' | 'offline'>('idle');
  const [pendingDraft, setPendingDraft] = useState<{
    title: string;
    description: string;
    contentJson: Record<string, unknown> | null;
    contentText: string;
    categoryId: string;
    status: IdeaStatus | '';
    savedAt: string;
  } | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Edit form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contentJson, setContentJson] = useState<Record<string, unknown> | null>(null);
  const [contentText, setContentText] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<IdeaStatus | ''>('');

  // Tag & Collection inline state
  const [newTagInput, setNewTagInput] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState('');

  const syncForm = (data: Idea) => {
    setTitle(data.title);
    setDescription(data.description ?? '');
    setContentJson(data.content_json ?? null);
    setContentText(data.content_text ?? '');
    setCategoryId(data.category_id ?? '');
    setStatus(data.status ?? '');
  };

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [
        fetchedIdea,
        fetchedCategories,
        fetchedTags,
        fetchedCollections,
        fetchedEntries,
        fetchedRefs,
        fetchedDecisions,
        fetchedAttachments,
        fetchedRelated,
      ] = await Promise.all([
        getIdeaById(id),
        listCategories(),
        listTags(),
        listCollections(),
        listDevelopmentEntries(id),
        listReferences(id),
        listDecisions(id),
        listAttachments(id),
        listRelatedIdeas(id),
      ]);
      setIdea(fetchedIdea);
      setCategories(fetchedCategories);
      setAllTags(fetchedTags);
      setAllCollections(fetchedCollections);
      setEntries(fetchedEntries);
      setReferences(fetchedRefs);
      setDecisions(fetchedDecisions);
      setAttachments(fetchedAttachments);
      setRelated(fetchedRelated);
      if (fetchedIdea) {
        syncForm(fetchedIdea);
        try {
          const rawDraft = localStorage.getItem(`ideamine-draft-${fetchedIdea.id}`);
          if (rawDraft) {
            const parsed = JSON.parse(rawDraft);
            if (
              parsed &&
              typeof parsed.title === 'string' &&
              (parsed.title !== fetchedIdea.title ||
                (parsed.description ?? '') !== (fetchedIdea.description ?? '') ||
                (parsed.contentText ?? '') !== (fetchedIdea.content_text ?? ''))
            ) {
              setPendingDraft(parsed);
            } else {
              localStorage.removeItem(`ideamine-draft-${fetchedIdea.id}`);
            }
          }
        } catch {
          // Ignore malformed local draft
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load idea.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  // Silent auto-save + localStorage crash/offline draft backup
  useEffect(() => {
    if (!editing || !idea || !isDirty) return;
    const draftKey = `ideamine-draft-${idea.id}`;
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          title,
          description,
          contentJson,
          contentText,
          categoryId,
          status,
          savedAt: new Date().toISOString(),
        })
      );
    } catch {
      // Ignore quota errors
    }

    if (!title.trim()) return;

    const timer = window.setTimeout(async () => {
      setAutoSaveState('saving');
      try {
        const updated = await updateIdea(idea.id, {
          title,
          description: description || null,
          content_json: contentJson,
          content_text: contentText || null,
          category_id: categoryId || null,
          status: status || null,
        });
        setIdea(updated);
        localStorage.removeItem(draftKey);
        setAutoSaveState('saved');
      } catch {
        setAutoSaveState('offline');
      }
    }, 1400);

    return () => window.clearTimeout(timer);
  }, [editing, idea, isDirty, title, description, contentJson, contentText, categoryId, status]);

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
        content_json: contentJson,
        content_text: contentText || null,
        category_id: categoryId || null,
        status: status || null,
      });
      localStorage.removeItem(`ideamine-draft-${idea.id}`);
      setIdea(updated);
      syncForm(updated);
      setEditing(false);
      setAutoSaveState('idle');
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

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !idea || !newTagInput.trim()) return;
    const clean = newTagInput.trim();

    try {
      let tag = allTags.find((t) => t.name.toLowerCase() === clean.toLowerCase());
      if (!tag) {
        tag = await createTag(user.id, clean);
        setAllTags((prev) => [...prev, tag!].sort((a, b) => a.name.localeCompare(b.name)));
      }
      await addTagToIdea(user.id, idea.id, tag.id);
      setIdea((prev) =>
        prev
          ? {
              ...prev,
              tags: prev.tags?.some((t) => t.id === tag!.id)
                ? prev.tags
                : [...(prev.tags ?? []), tag!],
            }
          : prev
      );
      setNewTagInput('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to attach tag.', 'error');
    }
  };

  const handleRemoveTag = async (tagId: string) => {
    if (!idea) return;
    try {
      await removeTagFromIdea(idea.id, tagId);
      setIdea((prev) =>
        prev ? { ...prev, tags: (prev.tags ?? []).filter((t) => t.id !== tagId) } : prev
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove tag.', 'error');
    }
  };

  const handleAddCollection = async (collectionId: string) => {
    if (!user || !idea || !collectionId) return;
    const col = allCollections.find((c) => c.id === collectionId);
    if (!col) return;
    try {
      await addIdeaToCollection(user.id, collectionId, idea.id);
      setIdea((prev) =>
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
    if (!idea) return;
    try {
      await removeIdeaFromCollection(collectionId, idea.id);
      setIdea((prev) =>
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

  const assignedColIds = new Set((idea.collections ?? []).map((c) => c.id));
  const unassignedCollections = allCollections.filter((c) => !assignedColIds.has(c.id));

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
              {autoSaveState !== 'idle' && (
                <span className="font-mono-meta text-[11px] text-[#737373] dark:text-[#a1a1aa] px-1">
                  {autoSaveState === 'saving' && 'Saving...'}
                  {autoSaveState === 'saved' && 'Saved'}
                  {autoSaveState === 'offline' && 'Draft saved locally'}
                </span>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  localStorage.removeItem(`ideamine-draft-${idea.id}`);
                  syncForm(idea);
                  setEditing(false);
                  setAutoSaveState('idle');
                }}
              >
                <X className="h-3.5 w-3.5" />
                <span>Done</span>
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
            onClick={() =>
              exportSingleIdea(idea, 'markdown').catch((err) =>
                showToast(err instanceof Error ? err.message : 'Export failed.', 'error')
              )
            }
            title="Export as Markdown"
          >
            <Download className="h-4 w-4" strokeWidth={1.5} />
            <span>MD</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              exportSingleIdea(idea, 'json').catch((err) =>
                showToast(err instanceof Error ? err.message : 'Export failed.', 'error')
              )
            }
            title="Export as JSON"
          >
            <Download className="h-4 w-4" strokeWidth={1.5} />
            <span>JSON</span>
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

      {/* Local Draft Recovery Banner */}
      {pendingDraft && !editing && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[14px] border border-[#7c69ef]/30 bg-[#b4a7ff]/15 px-4 py-3 text-xs">
          <p className="text-[#141414] dark:text-[#f4f4f2]">
            An unsaved local draft from{' '}
            <span className="font-mono-meta">{formatFullDate(pendingDraft.savedAt)}</span> was
            found on this device.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                localStorage.removeItem(`ideamine-draft-${idea.id}`);
                setPendingDraft(null);
              }}
            >
              Discard
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setTitle(pendingDraft.title);
                setDescription(pendingDraft.description);
                setContentJson(pendingDraft.contentJson);
                setContentText(pendingDraft.contentText);
                setCategoryId(pendingDraft.categoryId);
                setStatus(pendingDraft.status);
                setPendingDraft(null);
                setEditing(true);
              }}
            >
              Restore Draft
            </Button>
          </div>
        </div>
      )}

      {/* Main Idea Card */}
      <article className="rounded-[16px] border border-[rgba(31,27,22,0.09)] dark:border-[rgba(239,233,222,0.09)] bg-[#fdfbf7] dark:bg-[#1c1a18] p-6 sm:p-8 space-y-6">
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
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short 1-2 line summary of the idea..."
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Text
              </label>
              <RichTextEditor
                initialJson={contentJson}
                initialText={contentText}
                onChange={(json, text) => {
                  setContentJson(json);
                  setContentText(text);
                }}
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

              <h1 className="font-editorial text-2xl sm:text-3xl font-medium tracking-tight text-[#1f1b16] dark:text-[#efe9de]">
                {idea.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 font-mono-meta text-xs text-[#7b7266] dark:text-[#8a847a]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Created {formatFullDate(idea.created_at)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Updated {formatFullDate(idea.updated_at)}
                </span>
              </div>
            </header>

            <section className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#7b7266] dark:text-[#8a847a]">
                  Description
                </p>
                {idea.description ? (
                  <div className="rounded-[12px] bg-[#efe9df]/60 dark:bg-[#262421]/70 p-4 text-sm text-[#1f1b16] dark:text-[#efe9de] leading-relaxed whitespace-pre-wrap">
                    {idea.description}
                  </div>
                ) : (
                  <p className="text-sm text-[#7b7266] dark:text-[#8a847a]">No description added yet</p>
                )}
              </div>

              {(idea.content_json || idea.content_text) && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#7b7266] dark:text-[#8a847a]">
                    Text
                  </p>
                  <RichTextViewer
                    contentJson={idea.content_json}
                    contentText={idea.content_text}
                  />
                </div>
              )}
            </section>
          </>
        )}
      </article>

      {/* Organisation: Tags & Collections */}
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

      {/* Development Log */}
      <DevelopmentEntriesPanel
        ideaId={idea.id}
        entries={entries}
        onChange={setEntries}
      />

      {/* References, Decision History, Attachments */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ReferencesPanel
          ideaId={idea.id}
          references={references}
          onChange={setReferences}
        />
        <DecisionsPanel
          ideaId={idea.id}
          decisions={decisions}
          onChange={setDecisions}
        />
      </div>

      <AttachmentsPanel
        ideaId={idea.id}
        attachments={attachments}
        onChange={setAttachments}
      />

      <RelatedIdeasPanel
        ideaId={idea.id}
        related={related}
        onRefresh={async () => {
          setRelated(await listRelatedIdeas(idea.id));
        }}
      />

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

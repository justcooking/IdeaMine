import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Download,
  Pencil,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useToast } from '../../app/providers';
import {
  getIdeaById,
  permanentlyDeleteIdea,
  softDeleteIdea,
  updateIdea,
} from '../../services/ideas.service';
import {
  listCategories,
  listCollections,
  listTags,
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
import type {
  Attachment,
  Category,
  Collection,
  Decision,
  DevelopmentEntry,
  Idea,
  IdeaStatus,
  Reference,
  Tag,
} from '../../types/domain';
import { cn, formatFullDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { DevelopmentEntriesPanel } from '../evolution/DevelopmentEntriesPanel';
import { ReferencesPanel } from '../evolution/ReferencesPanel';
import { DecisionsPanel } from '../evolution/DecisionsPanel';
import { AttachmentsPanel } from '../evolution/AttachmentsPanel';
import { RelatedIdeasPanel } from '../graph/RelatedIdeasPanel';
import { IdeaContentCard } from './IdeaContentCard';
import { IdeaOrganisationPanels } from './IdeaOrganisationPanels';
import { useIdeaAutoSave } from './useIdeaAutoSave';

export function IdeaDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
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
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Edit form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contentJson, setContentJson] = useState<Record<string, unknown> | null>(null);
  const [contentText, setContentText] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<IdeaStatus | ''>('');

  const syncForm = useCallback((data: Idea) => {
    setTitle(data.title);
    setDescription(data.description ?? '');
    setContentJson(data.content_json ?? null);
    setContentText(data.content_text ?? '');
    setCategoryId(data.category_id ?? '');
    setStatus(data.status ?? '');
  }, []);

  const {
    autoSaveState,
    pendingDraft,
    setPendingDraft,
    checkDraftForIdea,
    discardDraft,
    resetAutoSave,
  } = useIdeaAutoSave({
    idea,
    editing,
    title,
    description,
    contentJson,
    contentText,
    categoryId,
    status,
    onAutoSaved: setIdea,
  });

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
        checkDraftForIdea(fetchedIdea);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load idea.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast, syncForm, checkDraftForIdea]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
      resetAutoSave();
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

  const handleContentChange = useCallback(
    (json: Record<string, unknown>, text: string) => {
      setContentJson(json);
      setContentText(text);
    },
    []
  );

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
            This idea may have been deleted or you don&apos;t have access to it.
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
                  resetAutoSave();
                  syncForm(idea);
                  setEditing(false);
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

      {pendingDraft && !editing && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[14px] border border-[#7c69ef]/30 bg-[#b4a7ff]/15 px-4 py-3 text-xs">
          <p className="text-[#141414] dark:text-[#f4f4f2]">
            An unsaved local draft from{' '}
            <span className="font-mono-meta">{formatFullDate(pendingDraft.savedAt)}</span> was
            found on this device.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <Button size="sm" variant="ghost" onClick={discardDraft}>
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

      <IdeaContentCard
        idea={idea}
        categories={categories}
        editing={editing}
        title={title}
        description={description}
        contentJson={contentJson}
        contentText={contentText}
        categoryId={categoryId}
        status={status}
        onTitleChange={setTitle}
        onDescriptionChange={setDescription}
        onContentChange={handleContentChange}
        onCategoryChange={setCategoryId}
        onStatusChange={setStatus}
      />

      <IdeaOrganisationPanels
        idea={idea}
        allTags={allTags}
        allCollections={allCollections}
        onIdeaUpdate={setIdea}
        onAllTagsUpdate={setAllTags}
      />

      <DevelopmentEntriesPanel
        ideaId={idea.id}
        entries={entries}
        onChange={setEntries}
      />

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

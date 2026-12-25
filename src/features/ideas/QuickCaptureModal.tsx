import React, { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import { createIdea } from '../../services/ideas.service';
import {
  addTagToIdea,
  createTag,
  listCategories,
  listTags,
} from '../../services/organisation.service';
import {
  IDEA_STATUSES,
  type Category,
  type Idea,
  type IdeaStatus,
  type Tag,
} from '../../types/domain';
import { Dialog } from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { RichTextEditor } from '../../components/editor/RichTextEditor';

interface QuickCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (idea: Idea) => void;
  initialDraft?: {
    title?: string;
    description?: string;
    contentText?: string;
  } | null;
}

function normalizeTagName(raw: string): string {
  return raw.trim().replace(/^#+/, '').trim();
}

export function QuickCaptureModal({
  open,
  onClose,
  onCreated,
  initialDraft,
}: QuickCaptureModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const titleRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contentJson, setContentJson] = useState<Record<string, unknown> | null>(null);
  const [contentText, setContentText] = useState('');
  const [editorKey, setEditorKey] = useState(0);
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<IdeaStatus | ''>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialDraft) {
      if (initialDraft.title) setTitle(initialDraft.title);
      if (initialDraft.description) setDescription(initialDraft.description);
      if (initialDraft.contentText) {
        setContentText(initialDraft.contentText);
        setContentJson(null);
      }
      setEditorKey((k) => k + 1);
    }
    window.setTimeout(() => titleRef.current?.focus(), 40);
    Promise.all([listCategories(), listTags()])
      .then(([cats, tags]) => {
        setCategories(cats);
        setAvailableTags(tags);
      })
      .catch(() => {
        // Categories & tags are optional; fail silently if offline/unconfigured
      });
  }, [open, initialDraft]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setContentJson(null);
    setContentText('');
    setEditorKey((k) => k + 1);
    setCategoryId('');
    setStatus('');
    setSelectedTags([]);
    setTagInput('');
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const addTagPill = (raw: string) => {
    const clean = normalizeTagName(raw);
    if (!clean) return;
    setSelectedTags((prev) =>
      prev.some((t) => t.toLowerCase() === clean.toLowerCase()) ? prev : [...prev, clean]
    );
    setTagInput('');
  };

  const removeTagPill = (name: string) => {
    setSelectedTags((prev) => prev.filter((t) => t !== name));
  };

  const handleTagInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      addTagPill(tagInput);
    } else if (e.key === ',') {
      e.preventDefault();
      addTagPill(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && selectedTags.length > 0) {
      setSelectedTags((prev) => prev.slice(0, -1));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!title.trim()) {
      setError('Please enter a title for your idea.');
      return;
    }

    // Include any uncommitted tag still sitting in the input box
    const pendingTag = normalizeTagName(tagInput);
    const finalTagNames =
      pendingTag && !selectedTags.some((t) => t.toLowerCase() === pendingTag.toLowerCase())
        ? [...selectedTags, pendingTag]
        : selectedTags;

    setSaving(true);
    setError(null);
    try {
      const created = await createIdea(user.id, {
        title,
        description: description || null,
        content_json: contentJson,
        content_text: contentText || null,
        category_id: categoryId || null,
        status: status || null,
      });

      const attachedTags: Tag[] = [];
      if (finalTagNames.length > 0) {
        const tagMap = new Map(availableTags.map((t) => [t.name.toLowerCase(), t]));
        for (const name of finalTagNames) {
          let tag = tagMap.get(name.toLowerCase());
          if (!tag) {
            tag = await createTag(user.id, name);
            tagMap.set(tag.name.toLowerCase(), tag);
          }
          await addTagToIdea(user.id, created.id, tag.id);
          attachedTags.push(tag);
        }
      }

      showToast('Idea captured.', 'success');
      resetForm();
      onClose();
      onCreated?.(attachedTags.length > 0 ? { ...created, tags: attachedTags } : created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save idea.');
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const fieldClass =
    'w-full rounded-lg border border-strong bg-surface p-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15 resize-y';
  const selectClass =
    'h-10 rounded-lg border border-strong bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none';

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Quick Capture"
      subtitle="Preserve the spark now and organise it later"
    >
      <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="space-y-4">
        <Input
          ref={titleRef}
          label="Title"
          required
          placeholder="What's the idea?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="quick-description"
            className="text-xs font-medium text-ink-secondary"
          >
            Description (optional)
          </label>
          <textarea
            id="quick-description"
            rows={2}
            placeholder="Short 1-2 line summary of the idea..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={fieldClass}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ink-secondary">
            Text (optional)
          </span>
          <RichTextEditor
            key={editorKey}
            initialJson={contentJson}
            initialText={contentText}
            onChange={(json, text) => {
              setContentJson(json);
              setContentText(text);
            }}
            placeholder="Detailed notes, bullet points, or checklists..."
            minHeightClass="min-h-[120px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="quick-category"
              className="text-xs font-medium text-ink-secondary"
            >
              Category (optional)
            </label>
            <select
              id="quick-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={selectClass}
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
            <label
              htmlFor="quick-status"
              className="text-xs font-medium text-ink-secondary"
            >
              Status (optional)
            </label>
            <select
              id="quick-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as IdeaStatus | '')}
              className={selectClass}
            >
              <option value="">No status</option>
              {IDEA_STATUSES.filter((s) => s !== 'Archived').map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Inline Tags Input */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="quick-tags"
            className="text-xs font-medium text-ink-secondary"
          >
            Tags (optional)
          </label>
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-strong bg-surface px-2.5 py-2 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15">
            {selectedTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full bg-raised px-2.5 py-0.5 text-xs font-medium text-ink"
              >
                <span>#{tag}</span>
                <button
                  type="button"
                  onClick={() => removeTagPill(tag)}
                  className="text-ink-muted hover:text-danger cursor-pointer"
                  aria-label={`Remove tag ${tag}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            <div className="flex flex-1 min-w-[120px] items-center gap-1">
              <input
                id="quick-tags"
                type="text"
                list="quick-capture-tags-list"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagInputKeyDown}
                placeholder={selectedTags.length === 0 ? 'Add tag and press Enter...' : 'Add another...'}
                className="h-7 w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
              />
              {tagInput.trim() && (
                <button
                  type="button"
                  onClick={() => addTagPill(tagInput)}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-raised text-ink hover:bg-accent/15 hover:text-accent transition-colors cursor-pointer"
                  aria-label="Add tag"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <datalist id="quick-capture-tags-list">
              {availableTags
                .filter(
                  (t) => !selectedTags.some((s) => s.toLowerCase() === t.name.toLowerCase())
                )
                .map((t) => (
                  <option key={t.id} value={t.name} />
                ))}
            </datalist>
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between pt-2">
          <span className="text-[11px] text-ink-muted hidden sm:inline">
            <kbd className="rounded border border-strong px-1.5 py-0.5 font-mono-meta text-[10px]">
              Ctrl/⌘ + Enter
            </kbd>{' '}
            to save
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <Button type="button" variant="ghost" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Idea
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

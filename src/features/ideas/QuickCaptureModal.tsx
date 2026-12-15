import React, { useEffect, useRef, useState } from 'react';
import { useAuth, useToast } from '../../app/providers';
import { createIdea } from '../../services/ideas.service';
import { listCategories } from '../../services/organisation.service';
import { IDEA_STATUSES, type Category, type Idea, type IdeaStatus } from '../../types/domain';
import { Dialog } from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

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
  const [contentText, setContentText] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<IdeaStatus | ''>('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialDraft) {
      if (initialDraft.title) setTitle(initialDraft.title);
      if (initialDraft.description) setDescription(initialDraft.description);
      if (initialDraft.contentText) setContentText(initialDraft.contentText);
    }
    window.setTimeout(() => titleRef.current?.focus(), 40);
    listCategories()
      .then(setCategories)
      .catch(() => {
        // Categories are optional; fail silently if offline/unconfigured
      });
  }, [open, initialDraft]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setContentText('');
    setCategoryId('');
    setStatus('');
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!title.trim()) {
      setError('Please enter a title for your idea.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const created = await createIdea(user.id, {
        title,
        description: description || null,
        content_text: contentText || null,
        category_id: categoryId || null,
        status: status || null,
      });
      showToast('Idea captured.', 'success');
      resetForm();
      onClose();
      onCreated?.(created);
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
      subtitle="Write it down now and organise it later"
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
          <label
            htmlFor="quick-text"
            className="text-xs font-medium text-ink-secondary"
          >
            Text (optional)
          </label>
          <textarea
            id="quick-text"
            rows={4}
            placeholder="Detailed notes, context, or why it matters..."
            value={contentText}
            onChange={(e) => setContentText(e.target.value)}
            className={fieldClass}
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

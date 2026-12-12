import React, { useEffect, useRef, useState } from 'react';
import { useAuth, useToast } from '../../app/providers';
import { createIdea, listCategories } from '../../services/ideas.service';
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
            className="text-xs font-medium text-[#5e554a] dark:text-[#aaa398]"
          >
            Description (optional)
          </label>
          <textarea
            id="quick-description"
            rows={2}
            placeholder="Short 1-2 line summary of the idea..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-[rgba(31,27,22,0.12)] dark:border-[rgba(239,233,222,0.12)] bg-[#fdfbf7] dark:bg-[#1c1a18] p-3 text-sm text-[#1f1b16] dark:text-[#efe9de] placeholder:text-[#7b7266] dark:placeholder:text-[#8a847a] focus:border-[#b45309] dark:focus:border-[#d97706] focus:outline-none focus:ring-2 focus:ring-[#b45309]/15 resize-y"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="quick-text"
            className="text-xs font-medium text-[#5e554a] dark:text-[#aaa398]"
          >
            Text (optional)
          </label>
          <textarea
            id="quick-text"
            rows={4}
            placeholder="Detailed notes, context, or why it matters..."
            value={contentText}
            onChange={(e) => setContentText(e.target.value)}
            className="w-full rounded-lg border border-[rgba(31,27,22,0.12)] dark:border-[rgba(239,233,222,0.12)] bg-[#fdfbf7] dark:bg-[#1c1a18] p-3 text-sm text-[#1f1b16] dark:text-[#efe9de] placeholder:text-[#7b7266] dark:placeholder:text-[#8a847a] focus:border-[#b45309] dark:focus:border-[#d97706] focus:outline-none focus:ring-2 focus:ring-[#b45309]/15 resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="quick-category"
              className="text-xs font-medium text-[#5e554a] dark:text-[#aaa398]"
            >
              Category (optional)
            </label>
            <select
              id="quick-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-10 rounded-lg border border-[rgba(31,27,22,0.12)] dark:border-[rgba(239,233,222,0.12)] bg-[#fdfbf7] dark:bg-[#1c1a18] px-3 text-sm text-[#1f1b16] dark:text-[#efe9de] focus:border-[#b45309] dark:focus:border-[#d97706] focus:outline-none"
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
              className="text-xs font-medium text-[#5e554a] dark:text-[#aaa398]"
            >
              Status (optional)
            </label>
            <select
              id="quick-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as IdeaStatus | '')}
              className="h-10 rounded-lg border border-[rgba(31,27,22,0.12)] dark:border-[rgba(239,233,222,0.12)] bg-[#fdfbf7] dark:bg-[#1c1a18] px-3 text-sm text-[#1f1b16] dark:text-[#efe9de] focus:border-[#b45309] dark:focus:border-[#d97706] focus:outline-none"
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
          <p className="rounded-lg bg-[#dc2626]/10 px-3 py-2 text-xs text-[#dc2626] dark:text-[#e5484d]">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between pt-2">
          <span className="text-[11px] text-[#7b7266] dark:text-[#8a847a] hidden sm:inline">
            <kbd className="rounded border border-[rgba(31,27,22,0.15)] dark:border-[rgba(239,233,222,0.15)] px-1.5 py-0.5 font-mono-meta text-[10px]">Ctrl/⌘ + Enter</kbd> to save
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

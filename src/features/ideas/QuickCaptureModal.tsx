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
}

export function QuickCaptureModal({ open, onClose, onCreated }: QuickCaptureModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const titleRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<IdeaStatus | ''>('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    window.setTimeout(() => titleRef.current?.focus(), 40);
    listCategories()
      .then(setCategories)
      .catch(() => {
        // Categories are optional; fail silently if offline/unconfigured
      });
  }, [open]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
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
      subtitle="Preserve the spark now. Organise or expand it later."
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
            className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            Notes / Summary (optional)
          </label>
          <textarea
            id="quick-description"
            rows={4}
            placeholder="Jot down the core thought, context, or why it matters..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="quick-category"
              className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Category (optional)
            </label>
            <select
              id="quick-category"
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
            <label
              htmlFor="quick-status"
              className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Status (optional)
            </label>
            <select
              id="quick-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as IdeaStatus | '')}
              className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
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
          <p className="rounded-lg bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between pt-2">
          <span className="text-[11px] text-zinc-400 hidden sm:inline">
            Tip: Press <kbd className="rounded border border-zinc-300 dark:border-zinc-700 px-1 py-0.5 font-mono text-[10px]">Ctrl/⌘ + Enter</kbd> to save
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

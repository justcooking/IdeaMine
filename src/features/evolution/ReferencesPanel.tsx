import React, { useState } from 'react';
import { ExternalLink, Link2, Plus, Trash2 } from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import { createReference, deleteReference } from '../../services/evolution.service';
import type { Reference } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

interface ReferencesPanelProps {
  ideaId: string;
  references: Reference[];
  onChange: (next: Reference[]) => void;
}

export function ReferencesPanel({ ideaId, references, onChange }: ReferencesPanelProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [openForm, setOpenForm] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim() || !url.trim()) return;
    setSaving(true);
    try {
      const created = await createReference(user.id, ideaId, {
        title,
        url,
        description,
      });
      onChange([created, ...references]);
      setTitle('');
      setUrl('');
      setDescription('');
      setOpenForm(false);
      showToast('Reference added.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add reference.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteReference(id);
      onChange(references.filter((r) => r.id !== id));
      showToast('Reference removed.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete reference.', 'error');
    }
  };

  return (
    <section className="rounded-[16px] border border-hairline bg-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-ink">
          <Link2 className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
          <span>References</span>
        </div>
        <Button size="sm" variant="ghost" onClick={() => setOpenForm((v) => !v)}>
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </Button>
      </div>

      {openForm && (
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-xl border border-hairline bg-surface p-3.5"
        >
          <Input
            label="Title"
            placeholder="e.g., Supabase pgvector docs"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Input
            label="URL"
            placeholder="https://..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
          <Input
            label="Note (optional)"
            placeholder="Why this link is useful"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setOpenForm(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              Save Reference
            </Button>
          </div>
        </form>
      )}

      {references.length === 0 ? (
        <p className="text-xs text-ink-muted">No external references attached.</p>
      ) : (
        <div className="space-y-2">
          {references.map((ref) => (
            <div
              key={ref.id}
              className="flex items-start justify-between gap-2 rounded-xl border border-hairline bg-surface px-3 py-2.5"
            >
              <div className="min-w-0">
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline break-all"
                >
                  <span>{ref.title}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
                {ref.description && (
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    {ref.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleDelete(ref.id)}
                className="rounded p-1 text-ink-muted hover:bg-danger/10 hover:text-danger cursor-pointer shrink-0"
                aria-label={`Delete reference ${ref.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

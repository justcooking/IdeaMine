import React, { useState } from 'react';
import { GitCommitHorizontal, Plus, Trash2 } from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import { createDecision, deleteDecision } from '../../services/evolution.service';
import type { Decision } from '../../types/domain';
import { formatRelativeDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

interface DecisionsPanelProps {
  ideaId: string;
  decisions: Decision[];
  onChange: (next: Decision[]) => void;
}

export function DecisionsPanel({ ideaId, decisions, onChange }: DecisionsPanelProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [openForm, setOpenForm] = useState(false);
  const [summary, setSummary] = useState('');
  const [rationale, setRationale] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !summary.trim()) return;
    setSaving(true);
    try {
      const created = await createDecision(user.id, ideaId, { summary, rationale });
      onChange([created, ...decisions]);
      setSummary('');
      setRationale('');
      setOpenForm(false);
      showToast('Decision recorded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to record decision.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDecision(id);
      onChange(decisions.filter((d) => d.id !== id));
      showToast('Decision removed.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete decision.', 'error');
    }
  };

  return (
    <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <GitCommitHorizontal className="h-4 w-4 text-zinc-400" />
          <span>Decision History</span>
        </div>
        <Button size="sm" variant="ghost" onClick={() => setOpenForm((v) => !v)}>
          <Plus className="h-3.5 w-3.5" />
          <span>Record</span>
        </Button>
      </div>

      {openForm && (
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3.5"
        >
          <Input
            label="Decision"
            placeholder="e.g., Chose local-first SQLite over cloud-only sync"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            required
          />
          <textarea
            rows={2}
            placeholder="Rationale or trade-offs considered (optional)"
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2.5 text-sm focus:border-blue-500 focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setOpenForm(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              Save Decision
            </Button>
          </div>
        </form>
      )}

      {decisions.length === 0 ? (
        <p className="text-xs text-zinc-400">No key decisions recorded yet.</p>
      ) : (
        <div className="space-y-2.5">
          {decisions.map((dec) => (
            <div
              key={dec.id}
              className="flex items-start justify-between gap-2 rounded-xl border border-zinc-100 dark:border-zinc-800/80 px-3 py-2.5"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {dec.summary}
                </p>
                {dec.rationale && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{dec.rationale}</p>
                )}
                <p className="text-[11px] text-zinc-400">{formatRelativeDate(dec.created_at)}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(dec.id)}
                className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 cursor-pointer shrink-0"
                aria-label="Delete decision"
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

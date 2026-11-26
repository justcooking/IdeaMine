import React, { useState } from 'react';
import { MessageSquarePlus, Pencil, Save, Trash2, X } from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import {
  createDevelopmentEntry,
  deleteDevelopmentEntry,
  updateDevelopmentEntry,
} from '../../services/evolution.service';
import type { DevelopmentEntry } from '../../types/domain';
import { formatFullDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';

interface DevelopmentEntriesPanelProps {
  ideaId: string;
  entries: DevelopmentEntry[];
  onChange: (next: DevelopmentEntry[]) => void;
}

export function DevelopmentEntriesPanel({
  ideaId,
  entries,
  onChange,
}: DevelopmentEntriesPanelProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [newContent, setNewContent] = useState('');
  const [adding, setAdding] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newContent.trim()) return;
    setAdding(true);
    try {
      const created = await createDevelopmentEntry(user.id, ideaId, newContent);
      onChange([...entries, created]);
      setNewContent('');
      showToast('Development entry added.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add entry.', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!editContent.trim()) return;
    setSavingEdit(true);
    try {
      const updated = await updateDevelopmentEntry(id, editContent);
      onChange(entries.map((item) => (item.id === id ? updated : item)));
      setEditingId(null);
      showToast('Entry updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update entry.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDevelopmentEntry(id);
      onChange(entries.filter((item) => item.id !== id));
      showToast('Entry deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete entry.', 'error');
    }
  };

  return (
    <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-5">
      <div>
        <h2 className="text-base font-semibold">Development Log</h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Chronological updates, findings, and iterations—kept separate from your original idea.
        </p>
      </div>

      {entries.length === 0 ? (
        <p className="text-sm text-zinc-400 italic">
          No development entries yet. Record new thoughts or discoveries below as this idea evolves.
        </p>
      ) : (
        <div className="space-y-4 border-l-2 border-zinc-200 dark:border-zinc-800 pl-4 ml-1">
          {entries.map((entry) => (
            <div key={entry.id} className="relative space-y-1.5">
              <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-blue-600 dark:bg-blue-500 ring-4 ring-white dark:ring-zinc-900" />
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-zinc-400">
                  {formatFullDate(entry.created_at)}
                  {entry.updated_at !== entry.created_at && ' (edited)'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(entry.id);
                      setEditContent(entry.content);
                    }}
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                    aria-label="Edit entry"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 cursor-pointer"
                    aria-label="Delete entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {editingId === entry.id ? (
                <div className="space-y-2 pt-1">
                  <textarea
                    rows={3}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-2.5 text-sm focus:border-blue-500 focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingId(null)}
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Cancel</span>
                    </Button>
                    <Button
                      size="sm"
                      loading={savingEdit}
                      onClick={() => handleSaveEdit(entry.id)}
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Save</span>
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed">
                  {entry.content}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleAdd} className="space-y-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
        <textarea
          rows={3}
          placeholder="Add a new development note, research finding, or iteration..."
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
          className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
        <div className="flex justify-end">
          <Button type="submit" size="sm" loading={adding} disabled={!newContent.trim()}>
            <MessageSquarePlus className="h-4 w-4" />
            <span>Add Entry</span>
          </Button>
        </div>
      </form>
    </section>
  );
}

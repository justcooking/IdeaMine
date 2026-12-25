import { useCallback, useEffect, useState } from 'react';
import { updateIdea } from '../../services/ideas.service';
import type { Idea, IdeaStatus } from '../../types/domain';

export type AutoSaveState = 'idle' | 'saving' | 'saved' | 'offline';

export interface IdeaDraft {
  title: string;
  description: string;
  contentJson: Record<string, unknown> | null;
  contentText: string;
  categoryId: string;
  status: IdeaStatus | '';
  savedAt: string;
}

interface UseIdeaAutoSaveParams {
  idea: Idea | null;
  editing: boolean;
  title: string;
  description: string;
  contentJson: Record<string, unknown> | null;
  contentText: string;
  categoryId: string;
  status: IdeaStatus | '';
  onAutoSaved: (updated: Idea) => void;
}

function getDraftKey(ideaId: string): string {
  return `ideamine-draft-${ideaId}`;
}

export function readPendingDraft(fetchedIdea: Idea): IdeaDraft | null {
  try {
    const rawDraft = localStorage.getItem(getDraftKey(fetchedIdea.id));
    if (!rawDraft) return null;
    const parsed = JSON.parse(rawDraft) as Partial<IdeaDraft>;
    if (
      parsed &&
      typeof parsed.title === 'string' &&
      (parsed.title !== fetchedIdea.title ||
        (parsed.description ?? '') !== (fetchedIdea.description ?? '') ||
        (parsed.contentText ?? '') !== (fetchedIdea.content_text ?? '') ||
        JSON.stringify(parsed.contentJson ?? null) !==
          JSON.stringify(fetchedIdea.content_json ?? null))
    ) {
      return {
        title: parsed.title,
        description: parsed.description ?? '',
        contentJson: parsed.contentJson ?? null,
        contentText: parsed.contentText ?? '',
        categoryId: parsed.categoryId ?? '',
        status: (parsed.status as IdeaStatus | '') ?? '',
        savedAt: parsed.savedAt ?? new Date().toISOString(),
      };
    }
    localStorage.removeItem(getDraftKey(fetchedIdea.id));
    return null;
  } catch {
    return null;
  }
}

export function clearLocalDraft(ideaId: string): void {
  try {
    localStorage.removeItem(getDraftKey(ideaId));
  } catch {
    // Ignore storage errors
  }
}

export function useIdeaAutoSave({
  idea,
  editing,
  title,
  description,
  contentJson,
  contentText,
  categoryId,
  status,
  onAutoSaved,
}: UseIdeaAutoSaveParams) {
  const [autoSaveState, setAutoSaveState] = useState<AutoSaveState>('idle');
  const [pendingDraft, setPendingDraft] = useState<IdeaDraft | null>(null);

  const isDirty =
    editing &&
    idea !== null &&
    (title !== idea.title ||
      description !== (idea.description ?? '') ||
      contentText !== (idea.content_text ?? '') ||
      JSON.stringify(contentJson ?? null) !== JSON.stringify(idea.content_json ?? null) ||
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

  useEffect(() => {
    if (!editing || !idea || !isDirty) return;
    const draftKey = getDraftKey(idea.id);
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
        onAutoSaved(updated);
        clearLocalDraft(idea.id);
        setAutoSaveState('saved');
      } catch {
        setAutoSaveState('offline');
      }
    }, 1400);

    return () => window.clearTimeout(timer);
  }, [
    editing,
    idea,
    isDirty,
    title,
    description,
    contentJson,
    contentText,
    categoryId,
    status,
    onAutoSaved,
  ]);

  const checkDraftForIdea = useCallback((fetchedIdea: Idea) => {
    setPendingDraft(readPendingDraft(fetchedIdea));
  }, []);

  const discardDraft = useCallback(() => {
    if (idea) clearLocalDraft(idea.id);
    setPendingDraft(null);
  }, [idea]);

  const resetAutoSave = useCallback(() => {
    if (idea) clearLocalDraft(idea.id);
    setAutoSaveState('idle');
  }, [idea]);

  return {
    autoSaveState,
    pendingDraft,
    setPendingDraft,
    checkDraftForIdea,
    discardDraft,
    resetAutoSave,
  };
}

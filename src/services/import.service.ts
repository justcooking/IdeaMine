import { supabase } from '../lib/supabase';
import type { Category, Collection, Tag } from '../types/domain';
import type { FullVaultExportBundle, IdeaExportBundle } from './export.service';
import {
  listCategories,
  listCollections,
  listTags,
} from './organisation.service';

export interface ImportSummary {
  ideas: number;
  skipped: number;
  categories: number;
  tags: number;
  collections: number;
  entries: number;
  references: number;
  decisions: number;
  relationships: number;
}

const BATCH_SIZE = 100;

function chunkArray<T>(items: T[], size = BATCH_SIZE): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function ideaDedupKey(title: string, createdAt?: string | null): string {
  return `${title.trim().toLowerCase()}::${createdAt ?? ''}`;
}

function isFullVaultBundle(data: unknown): data is FullVaultExportBundle {
  return (
    typeof data === 'object' &&
    data !== null &&
    Array.isArray((data as FullVaultExportBundle).ideas)
  );
}

function isSingleIdeaBundle(data: unknown): data is IdeaExportBundle {
  return (
    typeof data === 'object' &&
    data !== null &&
    typeof (data as IdeaExportBundle).idea === 'object' &&
    (data as IdeaExportBundle).idea !== null
  );
}

async function importMarkdownFile(
  userId: string,
  fileName: string,
  text: string
): Promise<ImportSummary> {
  const lines = text.split(/\r?\n/);
  const headingLine = lines.find((l) => l.trim().startsWith('# '));
  const title = headingLine
    ? headingLine.replace(/^#\s+/, '').trim()
    : fileName.replace(/\.(md|markdown)$/i, '').trim() || 'Imported Idea';

  const bodyText = headingLine
    ? lines.filter((l) => l !== headingLine).join('\n').trim()
    : text.trim();

  const { error } = await supabase.from('ideas').insert({
    user_id: userId,
    title,
    content_text: bodyText || null,
  });

  if (error) throw new Error(error.message);

  return {
    ideas: 1,
    skipped: 0,
    categories: 0,
    tags: 0,
    collections: 0,
    entries: 0,
    references: 0,
    decisions: 0,
    relationships: 0,
  };
}

export async function importVaultFile(userId: string, file: File): Promise<ImportSummary> {
  const rawText = await file.text();

  if (file.name.toLowerCase().endsWith('.md') || file.name.toLowerCase().endsWith('.markdown')) {
    return importMarkdownFile(userId, file.name, rawText);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Invalid JSON file. Please select an IdeaMine .json or .md export.');
  }

  let bundle: FullVaultExportBundle;
  if (isFullVaultBundle(parsed)) {
    bundle = parsed;
  } else if (isSingleIdeaBundle(parsed)) {
    bundle = {
      exportedAt: parsed.exportedAt ?? new Date().toISOString(),
      version: '1.0',
      categories: parsed.idea.category ? [parsed.idea.category] : [],
      tags: parsed.idea.tags ?? [],
      collections: parsed.idea.collections ?? [],
      ideas: [parsed.idea],
      developmentEntries: parsed.developmentEntries ?? [],
      references: parsed.references ?? [],
      decisions: parsed.decisions ?? [],
      attachments: parsed.attachments ?? [],
      relationships: [],
    };
  } else {
    throw new Error('Unrecognized IdeaMine export format.');
  }

  const summary: ImportSummary = {
    ideas: 0,
    skipped: 0,
    categories: 0,
    tags: 0,
    collections: 0,
    entries: 0,
    references: 0,
    decisions: 0,
    relationships: 0,
  };

  // Load existing entities in parallel for mapping & deduplication
  const [existingCats, existingTags, existingCols, existingIdeasRes] = await Promise.all([
    listCategories(),
    listTags(),
    listCollections(),
    supabase
      .from('ideas')
      .select('id, title, created_at')
      .eq('user_id', userId)
      .is('deleted_at', null),
  ]);

  if (existingIdeasRes.error) {
    throw new Error(existingIdeasRes.error.message);
  }

  const existingIdeaByKey = new Map<string, string>();
  for (const row of (existingIdeasRes.data ?? []) as Array<{
    id: string;
    title: string;
    created_at: string;
  }>) {
    existingIdeaByKey.set(ideaDedupKey(row.title, row.created_at), row.id);
  }

  // 1. Batch-create missing categories
  const catByName = new Map<string, Category>(
    existingCats.map((c) => [c.name.trim().toLowerCase(), c])
  );
  const catIdMap = new Map<string, string>();
  const pendingCats = new Map<string, { name: string; color: string }>();

  const registerCategoryCandidate = (name: string, color?: string | null) => {
    const key = name.trim().toLowerCase();
    if (!key || catByName.has(key) || pendingCats.has(key)) return;
    pendingCats.set(key, { name: name.trim(), color: color ?? '#7c69ef' });
  };

  for (const cat of bundle.categories ?? []) {
    registerCategoryCandidate(cat.name, cat.color);
  }
  for (const idea of bundle.ideas ?? []) {
    if (idea.category?.name) {
      registerCategoryCandidate(idea.category.name, idea.category.color);
    }
  }

  if (pendingCats.size > 0) {
    const catRows = Array.from(pendingCats.values()).map((c) => ({
      user_id: userId,
      name: c.name,
      color: c.color,
      is_default: false,
    }));
    for (const batch of chunkArray(catRows)) {
      const { data, error } = await supabase.from('categories').insert(batch).select('*');
      if (error) throw new Error(error.message);
      for (const created of (data ?? []) as Category[]) {
        catByName.set(created.name.trim().toLowerCase(), created);
        summary.categories++;
      }
    }
  }

  for (const cat of bundle.categories ?? []) {
    const mapped = catByName.get(cat.name.trim().toLowerCase());
    if (mapped) catIdMap.set(cat.id, mapped.id);
  }

  // 2. Batch-create missing tags
  const tagByName = new Map<string, Tag>(
    existingTags.map((t) => [t.name.trim().toLowerCase(), t])
  );
  const tagIdMap = new Map<string, string>();
  const pendingTags = new Map<string, string>();

  const registerTagCandidate = (name: string) => {
    const key = name.trim().toLowerCase();
    if (!key || tagByName.has(key) || pendingTags.has(key)) return;
    pendingTags.set(key, name.trim());
  };

  for (const tag of bundle.tags ?? []) {
    registerTagCandidate(tag.name);
  }
  for (const idea of bundle.ideas ?? []) {
    for (const t of idea.tags ?? []) {
      registerTagCandidate(t.name);
    }
  }

  if (pendingTags.size > 0) {
    const tagRows = Array.from(pendingTags.values()).map((name) => ({
      user_id: userId,
      name,
    }));
    for (const batch of chunkArray(tagRows)) {
      const { data, error } = await supabase.from('tags').insert(batch).select('*');
      if (error) throw new Error(error.message);
      for (const created of (data ?? []) as Tag[]) {
        tagByName.set(created.name.trim().toLowerCase(), created);
        summary.tags++;
      }
    }
  }

  for (const tag of bundle.tags ?? []) {
    const mapped = tagByName.get(tag.name.trim().toLowerCase());
    if (mapped) tagIdMap.set(tag.id, mapped.id);
  }

  // 3. Batch-create missing collections
  const colByName = new Map<string, Collection>(
    existingCols.map((c) => [c.name.trim().toLowerCase(), c])
  );
  const colIdMap = new Map<string, string>();
  const pendingCols = new Map<string, { name: string; description: string | null }>();

  const registerColCandidate = (name: string, description?: string | null) => {
    const key = name.trim().toLowerCase();
    if (!key || colByName.has(key) || pendingCols.has(key)) return;
    pendingCols.set(key, { name: name.trim(), description: description?.trim() || null });
  };

  for (const col of bundle.collections ?? []) {
    registerColCandidate(col.name, col.description);
  }
  for (const idea of bundle.ideas ?? []) {
    for (const c of idea.collections ?? []) {
      registerColCandidate(c.name, c.description);
    }
  }

  if (pendingCols.size > 0) {
    const colRows = Array.from(pendingCols.values()).map((c) => ({
      user_id: userId,
      name: c.name,
      description: c.description,
    }));
    for (const batch of chunkArray(colRows)) {
      const { data, error } = await supabase.from('collections').insert(batch).select('*');
      if (error) throw new Error(error.message);
      for (const created of (data ?? []) as Collection[]) {
        colByName.set(created.name.trim().toLowerCase(), created);
        summary.collections++;
      }
    }
  }

  for (const col of bundle.collections ?? []) {
    const mapped = colByName.get(col.name.trim().toLowerCase());
    if (mapped) colIdMap.set(col.id, mapped.id);
  }

  // 4. Deduplicate & batch-insert ideas
  const ideaIdMap = new Map<string, string>();
  const skippedOldIdeaIds = new Set<string>();
  const ideasToInsert: Array<{
    oldIdea: FullVaultExportBundle['ideas'][number];
    row: Record<string, unknown>;
  }> = [];

  for (const idea of bundle.ideas ?? []) {
    const dedupKey = ideaDedupKey(idea.title, idea.created_at);
    const existingId = existingIdeaByKey.get(dedupKey);
    if (existingId) {
      ideaIdMap.set(idea.id, existingId);
      skippedOldIdeaIds.add(idea.id);
      summary.skipped++;
      continue;
    }

    let mappedCategoryId: string | null = null;
    if (idea.category_id && catIdMap.has(idea.category_id)) {
      mappedCategoryId = catIdMap.get(idea.category_id) ?? null;
    } else if (idea.category?.name) {
      mappedCategoryId = catByName.get(idea.category.name.trim().toLowerCase())?.id ?? null;
    }

    ideasToInsert.push({
      oldIdea: idea,
      row: {
        user_id: userId,
        category_id: mappedCategoryId,
        title: idea.title,
        description: idea.description ?? null,
        content_json: idea.content_json ?? null,
        content_text: idea.content_text ?? null,
        status: idea.status ?? null,
        is_favourite: Boolean(idea.is_favourite),
        is_archived: Boolean(idea.is_archived),
        deleted_at: idea.deleted_at ?? null,
        created_at: idea.created_at,
        updated_at: idea.updated_at,
      },
    });
  }

  for (const batch of chunkArray(ideasToInsert)) {
    const { data, error } = await supabase
      .from('ideas')
      .insert(batch.map((item) => item.row))
      .select('id');

    if (error || !data) {
      throw new Error(error?.message || 'Failed to import ideas batch.');
    }

    const insertedRows = data as Array<{ id: string }>;
    for (let i = 0; i < batch.length; i++) {
      const newId = insertedRows[i]?.id;
      if (newId) {
        ideaIdMap.set(batch[i].oldIdea.id, newId);
        existingIdeaByKey.set(
          ideaDedupKey(batch[i].oldIdea.title, batch[i].oldIdea.created_at),
          newId
        );
        summary.ideas++;
      }
    }
  }

  // 5. Batch-upsert idea_tags and collection_ideas for newly imported ideas
  const ideaTagRowsMap = new Map<string, { user_id: string; idea_id: string; tag_id: string }>();
  const colIdeaRowsMap = new Map<
    string,
    { user_id: string; collection_id: string; idea_id: string }
  >();

  for (const { oldIdea } of ideasToInsert) {
    const newIdeaId = ideaIdMap.get(oldIdea.id);
    if (!newIdeaId) continue;

    for (const t of oldIdea.tags ?? []) {
      const targetTagId =
        tagIdMap.get(t.id) ?? tagByName.get(t.name.trim().toLowerCase())?.id;
      if (targetTagId) {
        ideaTagRowsMap.set(`${newIdeaId}:${targetTagId}`, {
          user_id: userId,
          idea_id: newIdeaId,
          tag_id: targetTagId,
        });
      }
    }

    for (const c of oldIdea.collections ?? []) {
      const targetColId =
        colIdMap.get(c.id) ?? colByName.get(c.name.trim().toLowerCase())?.id;
      if (targetColId) {
        colIdeaRowsMap.set(`${targetColId}:${newIdeaId}`, {
          user_id: userId,
          collection_id: targetColId,
          idea_id: newIdeaId,
        });
      }
    }
  }

  for (const batch of chunkArray(Array.from(ideaTagRowsMap.values()))) {
    const { error } = await supabase
      .from('idea_tags')
      .upsert(batch, { onConflict: 'idea_id,tag_id' });
    if (error) throw new Error(error.message);
  }

  for (const batch of chunkArray(Array.from(colIdeaRowsMap.values()))) {
    const { error } = await supabase
      .from('collection_ideas')
      .upsert(batch, { onConflict: 'collection_id,idea_id' });
    if (error) throw new Error(error.message);
  }

  // 6. Batch-insert Development Entries (skipping already-existing duplicate ideas)
  const entryRows = (bundle.developmentEntries ?? [])
    .filter((entry) => !skippedOldIdeaIds.has(entry.idea_id))
    .map((entry) => {
      const newIdeaId = ideaIdMap.get(entry.idea_id);
      if (!newIdeaId) return null;
      return {
        user_id: userId,
        idea_id: newIdeaId,
        content: entry.content,
        created_at: entry.created_at,
        updated_at: entry.updated_at,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  for (const batch of chunkArray(entryRows)) {
    const { error } = await supabase.from('development_entries').insert(batch);
    if (error) throw new Error(error.message);
    summary.entries += batch.length;
  }

  // 7. Batch-insert References
  const refRows = (bundle.references ?? [])
    .filter((ref) => !skippedOldIdeaIds.has(ref.idea_id))
    .map((ref) => {
      const newIdeaId = ideaIdMap.get(ref.idea_id);
      if (!newIdeaId) return null;
      return {
        user_id: userId,
        idea_id: newIdeaId,
        url: ref.url,
        title: ref.title,
        description: ref.description ?? null,
        created_at: ref.created_at,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  for (const batch of chunkArray(refRows)) {
    const { error } = await supabase.from('references').insert(batch);
    if (error) throw new Error(error.message);
    summary.references += batch.length;
  }

  // 8. Batch-insert Decisions
  const decRows = (bundle.decisions ?? [])
    .filter((dec) => !skippedOldIdeaIds.has(dec.idea_id))
    .map((dec) => {
      const newIdeaId = ideaIdMap.get(dec.idea_id);
      if (!newIdeaId) return null;
      return {
        user_id: userId,
        idea_id: newIdeaId,
        summary: dec.summary,
        rationale: dec.rationale ?? null,
        created_at: dec.created_at,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  for (const batch of chunkArray(decRows)) {
    const { error } = await supabase.from('decisions').insert(batch);
    if (error) throw new Error(error.message);
    summary.decisions += batch.length;
  }

  // 9. Batch-upsert Bidirectional Relationships
  const relRowsMap = new Map<
    string,
    { user_id: string; idea_a_id: string; idea_b_id: string }
  >();
  for (const rel of bundle.relationships ?? []) {
    const newA = ideaIdMap.get(rel.idea_a_id);
    const newB = ideaIdMap.get(rel.idea_b_id);
    if (!newA || !newB || newA === newB) continue;
    const [idea_a_id, idea_b_id] = newA < newB ? [newA, newB] : [newB, newA];
    relRowsMap.set(`${idea_a_id}:${idea_b_id}`, {
      user_id: userId,
      idea_a_id,
      idea_b_id,
    });
  }

  for (const batch of chunkArray(Array.from(relRowsMap.values()))) {
    const { error } = await supabase
      .from('idea_relationships')
      .upsert(batch, { onConflict: 'idea_a_id,idea_b_id' });
    if (error) throw new Error(error.message);
    summary.relationships += batch.length;
  }

  return summary;
}

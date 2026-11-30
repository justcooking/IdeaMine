import { supabase } from '../lib/supabase';
import type { FullVaultExportBundle, IdeaExportBundle } from './export.service';
import {
  addIdeaToCollection,
  addTagToIdea,
  createCategory,
  createCollection,
  createTag,
  listCategories,
  listCollections,
  listTags,
} from './organisation.service';
import { connectIdeas } from './relationships.service';

export interface ImportSummary {
  ideas: number;
  categories: number;
  tags: number;
  collections: number;
  entries: number;
  references: number;
  decisions: number;
  relationships: number;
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
    categories: 0,
    tags: 0,
    collections: 0,
    entries: 0,
    references: 0,
    decisions: 0,
    relationships: 0,
  };

  // 1. Restore / map categories
  const existingCats = await listCategories();
  const catByName = new Map(existingCats.map((c) => [c.name.trim().toLowerCase(), c]));
  const catIdMap = new Map<string, string>();

  for (const cat of bundle.categories ?? []) {
    const key = cat.name.trim().toLowerCase();
    const existing = catByName.get(key);
    if (existing) {
      catIdMap.set(cat.id, existing.id);
    } else {
      const created = await createCategory(userId, cat.name, cat.color ?? '#7c69ef');
      catByName.set(key, created);
      catIdMap.set(cat.id, created.id);
      summary.categories++;
    }
  }

  // 2. Restore / map tags
  const existingTags = await listTags();
  const tagByName = new Map(existingTags.map((t) => [t.name.trim().toLowerCase(), t]));
  const tagIdMap = new Map<string, string>();

  for (const tag of bundle.tags ?? []) {
    const key = tag.name.trim().toLowerCase();
    const existing = tagByName.get(key);
    if (existing) {
      tagIdMap.set(tag.id, existing.id);
    } else {
      const created = await createTag(userId, tag.name);
      tagByName.set(key, created);
      tagIdMap.set(tag.id, created.id);
      summary.tags++;
    }
  }

  // 3. Restore / map collections
  const existingCols = await listCollections();
  const colByName = new Map(existingCols.map((c) => [c.name.trim().toLowerCase(), c]));
  const colIdMap = new Map<string, string>();

  for (const col of bundle.collections ?? []) {
    const key = col.name.trim().toLowerCase();
    const existing = colByName.get(key);
    if (existing) {
      colIdMap.set(col.id, existing.id);
    } else {
      const created = await createCollection(userId, col.name, col.description);
      colByName.set(key, created);
      colIdMap.set(col.id, created.id);
      summary.collections++;
    }
  }

  // 4. Restore ideas & map oldIdeaId -> newIdeaId
  const ideaIdMap = new Map<string, string>();

  for (const idea of bundle.ideas ?? []) {
    let mappedCategoryId: string | null = null;
    if (idea.category_id && catIdMap.has(idea.category_id)) {
      mappedCategoryId = catIdMap.get(idea.category_id) ?? null;
    } else if (idea.category?.name) {
      const key = idea.category.name.trim().toLowerCase();
      let found = catByName.get(key);
      if (!found) {
        found = await createCategory(userId, idea.category.name, idea.category.color ?? '#7c69ef');
        catByName.set(key, found);
        summary.categories++;
      }
      mappedCategoryId = found.id;
    }

    const { data: insertedIdea, error: ideaErr } = await supabase
      .from('ideas')
      .insert({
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
      })
      .select('id')
      .single();

    if (ideaErr || !insertedIdea) {
      throw new Error(ideaErr?.message || `Failed to import idea "${idea.title}"`);
    }

    const newIdeaId = insertedIdea.id as string;
    ideaIdMap.set(idea.id, newIdeaId);
    summary.ideas++;

    // Restore tags on this idea
    for (const t of idea.tags ?? []) {
      let targetTagId = tagIdMap.get(t.id);
      if (!targetTagId) {
        const key = t.name.trim().toLowerCase();
        let found = tagByName.get(key);
        if (!found) {
          found = await createTag(userId, t.name);
          tagByName.set(key, found);
          summary.tags++;
        }
        targetTagId = found.id;
        tagIdMap.set(t.id, targetTagId);
      }
      await addTagToIdea(userId, newIdeaId, targetTagId);
    }

    // Restore collections on this idea
    for (const c of idea.collections ?? []) {
      let targetColId = colIdMap.get(c.id);
      if (!targetColId) {
        const key = c.name.trim().toLowerCase();
        let found = colByName.get(key);
        if (!found) {
          found = await createCollection(userId, c.name, c.description);
          colByName.set(key, found);
          summary.collections++;
        }
        targetColId = found.id;
        colIdMap.set(c.id, targetColId);
      }
      await addIdeaToCollection(userId, targetColId, newIdeaId);
    }
  }

  // 5. Restore Development Entries
  for (const entry of bundle.developmentEntries ?? []) {
    const newIdeaId = ideaIdMap.get(entry.idea_id);
    if (!newIdeaId) continue;
    const { error } = await supabase.from('development_entries').insert({
      user_id: userId,
      idea_id: newIdeaId,
      content: entry.content,
      created_at: entry.created_at,
      updated_at: entry.updated_at,
    });
    if (error) throw new Error(error.message);
    summary.entries++;
  }

  // 6. Restore References
  for (const ref of bundle.references ?? []) {
    const newIdeaId = ideaIdMap.get(ref.idea_id);
    if (!newIdeaId) continue;
    const { error } = await supabase.from('references').insert({
      user_id: userId,
      idea_id: newIdeaId,
      url: ref.url,
      title: ref.title,
      description: ref.description ?? null,
      created_at: ref.created_at,
    });
    if (error) throw new Error(error.message);
    summary.references++;
  }

  // 7. Restore Decisions
  for (const dec of bundle.decisions ?? []) {
    const newIdeaId = ideaIdMap.get(dec.idea_id);
    if (!newIdeaId) continue;
    const { error } = await supabase.from('decisions').insert({
      user_id: userId,
      idea_id: newIdeaId,
      summary: dec.summary,
      rationale: dec.rationale ?? null,
      created_at: dec.created_at,
    });
    if (error) throw new Error(error.message);
    summary.decisions++;
  }

  // 8. Restore Bidirectional Relationships
  for (const rel of bundle.relationships ?? []) {
    const newA = ideaIdMap.get(rel.idea_a_id);
    const newB = ideaIdMap.get(rel.idea_b_id);
    if (!newA || !newB || newA === newB) continue;
    await connectIdeas(userId, newA, newB);
    summary.relationships++;
  }

  return summary;
}

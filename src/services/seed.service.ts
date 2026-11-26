import { supabase } from '../lib/supabase';
import { createIdea } from './ideas.service';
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
import {
  createDecision,
  createDevelopmentEntry,
  createReference,
} from './evolution.service';
import { connectIdeas } from './relationships.service';

function makeRichDoc(paragraphs: Array<{ type: 'h2' | 'p' | 'code' | 'quote'; text: string }>) {
  return {
    type: 'doc',
    content: paragraphs.map((block) => {
      if (block.type === 'h2') {
        return {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: block.text }],
        };
      }
      if (block.type === 'code') {
        return {
          type: 'codeBlock',
          content: [{ type: 'text', text: block.text }],
        };
      }
      if (block.type === 'quote') {
        return {
          type: 'blockquote',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: block.text }] }],
        };
      }
      return {
        type: 'paragraph',
        content: [{ type: 'text', text: block.text }],
      };
    }),
  };
}

export async function seedSampleVault(userId: string): Promise<{ createdIdeas: number }> {
  // 1. Ensure categories exist (reuse defaults + add a custom one)
  const existingCats = await listCategories();
  const catByName = new Map(existingCats.map((c) => [c.name.toLowerCase(), c]));

  const ensureCategory = async (name: string, color: string) => {
    const found = catByName.get(name.toLowerCase());
    if (found) return found;
    const created = await createCategory(userId, name, color);
    catByName.set(name.toLowerCase(), created);
    return created;
  };

  const catSoftware = await ensureCategory('Software & Applications', '#3b82f6');
  const catAI = await ensureCategory('Artificial Intelligence', '#8b5cf6');
  const catResearch = await ensureCategory('Research', '#10b981');
  const catBusiness = await ensureCategory('Business & Startups', '#ec4899');
  const catPersonal = await ensureCategory('Personal Projects', '#14b8a6');
  const catReflections = await ensureCategory('Reflections & Study', '#7c69ef');

  // 2. Ensure tags exist
  const existingTags = await listTags();
  const tagByName = new Map(existingTags.map((t) => [t.name.toLowerCase(), t]));

  const ensureTag = async (name: string) => {
    const found = tagByName.get(name.toLowerCase());
    if (found) return found;
    const created = await createTag(userId, name);
    tagByName.set(name.toLowerCase(), created);
    return created;
  };

  const tLocalFirst = await ensureTag('local-first');
  const tArabic = await ensureTag('arabic');
  const tSpacedRep = await ensureTag('spaced-repetition');
  const tAudio = await ensureTag('audio');
  const tAI = await ensureTag('ai');
  const tPrivacy = await ensureTag('privacy');
  const tWeb = await ensureTag('web');
  const tArchitecture = await ensureTag('architecture');

  // 3. Ensure collections exist
  const existingCols = await listCollections();
  const colByName = new Map(existingCols.map((c) => [c.name.toLowerCase(), c]));

  const ensureCollection = async (name: string, description: string) => {
    const found = colByName.get(name.toLowerCase());
    if (found) return found;
    const created = await createCollection(userId, name, description);
    colByName.set(name.toLowerCase(), created);
    return created;
  };

  const colArabic = await ensureCollection(
    'Arabic Learning Ecosystem',
    'Connected tools for vocabulary acquisition, subtitle mining, and audio memorisation.'
  );
  const colLocalTools = await ensureCollection(
    'Local-First Developer Tools',
    'Privacy-respecting software that works offline first and syncs cleanly.'
  );

  // 4. Create rich sample ideas
  const idea1 = await createIdea(userId, {
    title: 'Spaced Repetition Audio Memoriser',
    description:
      'An offline-capable audio flashcard app for memorising verses, vocabulary, and speeches using adaptive FSRS intervals.',
    category_id: catSoftware.id,
    status: 'Developing',
    is_favourite: true,
  });

  const rich1 = makeRichDoc([
    { type: 'h2', text: 'Core Concept' },
    {
      type: 'p',
      text: 'Most spaced repetition apps focus on reading text. For auditory learning and memorisation, short loopable audio segments with adjustable playback speed and instant self-grading work far better.',
    },
    { type: 'quote', text: 'Repetition without friction is the secret to long-term retention.' },
    { type: 'h2', text: 'Storage Sketch' },
    {
      type: 'code',
      text: 'interface AudioCard {\n  id: string;\n  audioBlobKey: string;\n  stability: number;\n  nextReviewAt: number;\n}',
    },
  ]);

  await supabase
    .from('ideas')
    .update({
      content_json: rich1,
      content_text:
        'Core Concept: Most spaced repetition apps focus on reading text. For auditory learning and memorisation, short loopable audio segments with adjustable playback speed and instant self-grading work far better.',
    })
    .eq('id', idea1.id);

  const idea2 = await createIdea(userId, {
    title: 'Arabic Subtitle Extraction & Mining Tool',
    description:
      'Extract dual-language subtitles from lectures and videos, segment unknown roots, and export directly into a spaced repetition deck.',
    category_id: catAI.id,
    status: 'Exploring',
    is_favourite: true,
  });

  const idea3 = await createIdea(userId, {
    title: 'Arabic Morphological Root Explorer',
    description:
      'Interactive three-letter root (jadhr) graph showing how derived verb forms (awzan) branch into related meanings.',
    category_id: catReflections.id,
    status: 'New',
    is_favourite: false,
  });

  const idea4 = await createIdea(userId, {
    title: 'Encrypted Local-First Markdown Vault Sync',
    description:
      'Zero-knowledge CRDT sync layer over S3-compatible object storage so personal notes stay readable locally forever.',
    category_id: catSoftware.id,
    status: 'Exploring',
    is_favourite: true,
  });

  const idea5 = await createIdea(userId, {
    title: 'Semantic Memory Recall for Personal Archives',
    description:
      'Hybrid pgvector + LLM reranking pipeline that finds forgotten notes from vague descriptions like "that Python scraper I wrote last winter".',
    category_id: catAI.id,
    status: 'Developing',
    is_favourite: false,
  });

  const idea6 = await createIdea(userId, {
    title: 'Micro-SaaS Billing & License Key Server',
    description:
      'Lightweight self-hostable license key verifier for desktop indie tools with offline grace periods.',
    category_id: catBusiness.id,
    status: 'On Hold',
    is_favourite: false,
  });

  const idea7 = await createIdea(userId, {
    title: 'Weekly Reflection & Gratitude Journal Prompt',
    description:
      'A quiet Friday-evening 5-minute review template: three blessings noticed, one lesson learned, one intention for next week.',
    category_id: catPersonal.id,
    status: 'New',
    is_favourite: false,
  });

  const idea8 = await createIdea(userId, {
    title: 'Old Static HTML Portfolio Concept (2024)',
    description:
      'Archived early sketch for a single-page developer portfolio before switching to a simpler writing-first layout.',
    category_id: catResearch.id,
    status: 'Archived',
    is_favourite: false,
  });
  await supabase.from('ideas').update({ is_archived: true }).eq('id', idea8.id);

  // 5. Attach tags
  await Promise.all([
    addTagToIdea(userId, idea1.id, tAudio.id),
    addTagToIdea(userId, idea1.id, tSpacedRep.id),
    addTagToIdea(userId, idea1.id, tLocalFirst.id),
    addTagToIdea(userId, idea2.id, tArabic.id),
    addTagToIdea(userId, idea2.id, tAI.id),
    addTagToIdea(userId, idea2.id, tSpacedRep.id),
    addTagToIdea(userId, idea3.id, tArabic.id),
    addTagToIdea(userId, idea3.id, tWeb.id),
    addTagToIdea(userId, idea4.id, tLocalFirst.id),
    addTagToIdea(userId, idea4.id, tPrivacy.id),
    addTagToIdea(userId, idea4.id, tArchitecture.id),
    addTagToIdea(userId, idea5.id, tAI.id),
    addTagToIdea(userId, idea5.id, tArchitecture.id),
    addTagToIdea(userId, idea6.id, tPrivacy.id),
    addTagToIdea(userId, idea7.id, tPrivacy.id),
  ]);

  // 6. Assign to collections
  await Promise.all([
    addIdeaToCollection(userId, colArabic.id, idea1.id),
    addIdeaToCollection(userId, colArabic.id, idea2.id),
    addIdeaToCollection(userId, colArabic.id, idea3.id),
    addIdeaToCollection(userId, colLocalTools.id, idea1.id),
    addIdeaToCollection(userId, colLocalTools.id, idea4.id),
    addIdeaToCollection(userId, colLocalTools.id, idea5.id),
  ]);

  // 7. Add Development Entries, Decisions, and References
  await Promise.all([
    createDevelopmentEntry(
      userId,
      idea1.id,
      'Tested Web Audio API gapless looping on mobile Safari; works reliably when audio is pre-decoded into IndexedDB.'
    ),
    createDevelopmentEntry(
      userId,
      idea1.id,
      'Switched scheduling formula from SM-2 to FSRS-4.5 so missed days do not cause an overwhelming review backlog.'
    ),
    createDevelopmentEntry(
      userId,
      idea4.id,
      'Evaluated Yjs vs Automerge for conflict-free merging of rich-text JSON; Yjs has a smaller bundle footprint.'
    ),
    createDecision(userId, idea1.id, {
      summary: 'Use IndexedDB for offline audio clip storage',
      rationale: 'Avoids 5 MB localStorage limits and keeps playback instant without network.',
    }),
    createDecision(userId, idea4.id, {
      summary: 'Encrypt payloads client-side before upload',
      rationale: 'Ensures object storage never sees plaintext notes.',
    }),
    createReference(userId, idea1.id, {
      title: 'FSRS Algorithm Overview',
      url: 'https://github.com/open-spaced-repetition/fsrs4anki',
      description: 'Open-source spaced repetition scheduling math and benchmarks.',
    }),
    createReference(userId, idea4.id, {
      title: 'Ink & Switch — Local-First Software',
      url: 'https://www.inkandswitch.com/local-first/',
      description: 'Foundational essay on local-first ownership and sync.',
    }),
  ]);

  // 8. Connect related ideas bidirectionally (lights up Idea Graph!)
  await Promise.all([
    connectIdeas(userId, idea1.id, idea2.id),
    connectIdeas(userId, idea2.id, idea3.id),
    connectIdeas(userId, idea1.id, idea4.id),
    connectIdeas(userId, idea4.id, idea5.id),
  ]);

  return { createdIdeas: 8 };
}

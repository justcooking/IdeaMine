import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/lib/supabase', () => ({
  supabase: {},
  isSupabaseConfigured: false,
}));

import {
  serializeIdeaToMarkdown,
  tiptapJsonToMarkdown,
  triggerFileDownload,
} from '../src/services/export.service';
import type {
  Attachment,
  Decision,
  DevelopmentEntry,
  Idea,
  Reference,
} from '../src/types/domain';

const baseIdea: Idea = {
  id: 'idea-1',
  user_id: 'user-1',
  category_id: 'cat-1',
  title: 'Offline Spaced Repetition Audio',
  description: 'Review short audio clips without internet dependency.',
  content_json: null,
  content_text: 'Use IndexedDB for audio blobs and SM-2 scheduling.',
  status: 'Developing',
  is_favourite: true,
  is_archived: false,
  deleted_at: null,
  created_at: '2026-11-01T10:00:00.000Z',
  updated_at: '2026-11-05T12:00:00.000Z',
  category: {
    id: 'cat-1',
    user_id: 'user-1',
    name: 'Tech',
    color: '#7c69ef',
    is_default: true,
    created_at: '2026-11-01T00:00:00.000Z',
  },
  tags: [
    { id: 't-1', user_id: 'user-1', name: 'audio', created_at: '2026-11-01T00:00:00.000Z' },
    { id: 't-2', user_id: 'user-1', name: 'local-first', created_at: '2026-11-01T00:00:00.000Z' },
  ],
  collections: [
    {
      id: 'col-1',
      user_id: 'user-1',
      name: 'Learning Tools',
      description: null,
      created_at: '2026-11-01T00:00:00.000Z',
      updated_at: '2026-11-01T00:00:00.000Z',
    },
  ],
};

describe('serializeIdeaToMarkdown', () => {
  it('serializes metadata, description, text, and all evolution sections', () => {
    const entries: DevelopmentEntry[] = [
      {
        id: 'e-1',
        user_id: 'user-1',
        idea_id: 'idea-1',
        content: 'Prototyped Web Audio playback loop.',
        created_at: '2026-11-02T09:00:00.000Z',
        updated_at: '2026-11-02T09:00:00.000Z',
      },
    ];
    const references: Reference[] = [
      {
        id: 'r-1',
        user_id: 'user-1',
        idea_id: 'idea-1',
        title: 'MDN IndexedDB',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API',
        description: 'Storage quota details',
        created_at: '2026-11-02T10:00:00.000Z',
      },
    ];
    const decisions: Decision[] = [
      {
        id: 'd-1',
        user_id: 'user-1',
        idea_id: 'idea-1',
        summary: 'Store Opus clips locally',
        rationale: 'Smaller footprint than WAV',
        created_at: '2026-11-03T10:00:00.000Z',
      },
    ];
    const attachments: Attachment[] = [
      {
        id: 'a-1',
        user_id: 'user-1',
        idea_id: 'idea-1',
        file_name: 'wireframe.png',
        file_path: 'user-1/idea-1/wireframe.png',
        mime_type: 'image/png',
        file_size: 2048,
        created_at: '2026-11-03T11:00:00.000Z',
      },
    ];

    const md = serializeIdeaToMarkdown(
      baseIdea,
      entries,
      references,
      decisions,
      attachments,
      [{ id: 'idea-2', title: 'Arabic Vocabulary Trainer' }]
    );

    expect(md).toContain('# Offline Spaced Repetition Audio');
    expect(md).toContain('- **Category:** Tech');
    expect(md).toContain('- **Status:** Developing');
    expect(md).toContain('- **Favourite:** Yes');
    expect(md).toContain('- **Tags:** #audio, #local-first');
    expect(md).toContain('- **Collections:** Learning Tools');
    expect(md).toContain('## Description\n\nReview short audio clips without internet dependency.');
    expect(md).toContain('## Text\n\nUse IndexedDB for audio blobs and SM-2 scheduling.');
    expect(md).toContain('## Development Log');
    expect(md).toContain('Prototyped Web Audio playback loop.');
    expect(md).toContain('## Decision History');
    expect(md).toContain('Store Opus clips locally');
    expect(md).toContain('## References');
    expect(md).toContain('[MDN IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)');
    expect(md).toContain('## Connected Ideas');
    expect(md).toContain('- Arabic Vocabulary Trainer (`idea-2`)');
    expect(md).toContain('## Attachments');
    expect(md).toContain('wireframe.png');
  });

  it('omits optional sections when empty', () => {
    const minimal: Idea = {
      ...baseIdea,
      description: null,
      content_text: null,
      category: null,
      status: null,
      is_favourite: false,
      tags: [],
      collections: [],
    };

    const md = serializeIdeaToMarkdown(minimal, [], [], [], [], []);

    expect(md).toContain('# Offline Spaced Repetition Audio');
    expect(md).not.toContain('## Description');
    expect(md).not.toContain('## Text');
    expect(md).not.toContain('## Development Log');
    expect(md).not.toContain('## References');
    expect(md).not.toContain('## Decision History');
    expect(md).not.toContain('## Connected Ideas');
    expect(md).not.toContain('## Attachments');
  });

  it('prefers formatted Tiptap JSON over plain content_text when exporting', () => {
    const checklistIdea: Idea = {
      ...baseIdea,
      title: 'Future Purchases',
      content_text: 'Keyboard Monitor arm',
      content_json: {
        type: 'doc',
        content: [
          {
            type: 'taskList',
            content: [
              {
                type: 'taskItem',
                attrs: { checked: true },
                content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Keyboard' }] }],
              },
              {
                type: 'taskItem',
                attrs: { checked: false },
                content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Monitor arm' }] }],
              },
            ],
          },
        ],
      },
    };

    const md = serializeIdeaToMarkdown(checklistIdea, [], [], [], [], []);
    expect(md).toContain('## Text\n\n- [x] Keyboard\n- [ ] Monitor arm');
  });
});

describe('tiptapJsonToMarkdown', () => {
  it('returns empty string for null or empty docs', () => {
    expect(tiptapJsonToMarkdown(null)).toBe('');
    expect(tiptapJsonToMarkdown({ type: 'doc', content: [{ type: 'paragraph' }] })).toBe('');
  });

  it('serializes nested task lists, bullet lists, and ordered lists', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'taskList',
          content: [
            {
              type: 'taskItem',
              attrs: { checked: true },
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Buy SSD' }] }],
            },
            {
              type: 'taskItem',
              attrs: { checked: false },
              content: [
                { type: 'paragraph', content: [{ type: 'text', text: 'Desk upgrades' }] },
                {
                  type: 'taskList',
                  content: [
                    {
                      type: 'taskItem',
                      attrs: { checked: false },
                      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Light bar' }] }],
                    },
                    {
                      type: 'taskItem',
                      attrs: { checked: true },
                      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Desk mat' }] }],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'First bullet' }] }],
            },
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Second bullet' }] }],
            },
          ],
        },
        {
          type: 'orderedList',
          attrs: { start: 1 },
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Step one' }] }],
            },
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Step two' }] }],
            },
          ],
        },
      ],
    };

    expect(tiptapJsonToMarkdown(doc)).toBe(
      [
        '- [x] Buy SSD',
        '- [ ] Desk upgrades',
        '  - [ ] Light bar',
        '  - [x] Desk mat',
        '',
        '- First bullet',
        '- Second bullet',
        '',
        '1. Step one',
        '2. Step two',
      ].join('\n')
    );
  });

  it('serializes headings, inline marks, blockquotes, and code blocks', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Architecture' }],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Supports ' },
            { type: 'text', text: 'bold', marks: [{ type: 'bold' }] },
            { type: 'text', text: ', ' },
            { type: 'text', text: 'italic', marks: [{ type: 'italic' }] },
            { type: 'text', text: ', ' },
            { type: 'text', text: 'underlined', marks: [{ type: 'underline' }] },
            { type: 'text', text: ', ' },
            { type: 'text', text: 'code()', marks: [{ type: 'code' }] },
            { type: 'text', text: ', and ' },
            {
              type: 'text',
              text: 'links',
              marks: [{ type: 'link', attrs: { href: 'https://example.com' } }],
            },
            { type: 'text', text: '.' },
          ],
        },
        {
          type: 'blockquote',
          content: [
            { type: 'paragraph', content: [{ type: 'text', text: 'Keep it local-first.' }] },
          ],
        },
        {
          type: 'codeBlock',
          attrs: { language: 'ts' },
          content: [{ type: 'text', text: 'const ready = true;' }],
        },
      ],
    };

    expect(tiptapJsonToMarkdown(doc)).toBe(
      [
        '## Architecture',
        '',
        'Supports **bold**, *italic*, <u>underlined</u>, `code()`, and [links](https://example.com).',
        '',
        '> Keep it local-first.',
        '',
        '```ts',
        'const ready = true;',
        '```',
      ].join('\n')
    );
  });
});

describe('triggerFileDownload', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('routes downloads through window.IdeaMineNative.exportFile on Android', () => {
    const exportFile = vi.fn(() => true);
    const createObjectURL = vi.fn();
    vi.stubGlobal('window', { IdeaMineNative: { exportFile } });
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL: vi.fn() });

    triggerFileDownload('ideamine-note.md', '# Note', 'text/markdown;charset=utf-8');

    expect(exportFile).toHaveBeenCalledWith(
      'ideamine-note.md',
      '# Note',
      'text/markdown;charset=utf-8'
    );
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('throws when native Android export fails', () => {
    const exportFile = vi.fn(() => false);
    vi.stubGlobal('window', { IdeaMineNative: { exportFile } });

    expect(() =>
      triggerFileDownload('ideamine-note.json', '{}', 'application/json')
    ).toThrow(/Could not save export to Downloads/i);
  });

  it('throws an update message on older Android shells without exportFile', () => {
    vi.stubGlobal('window', { IdeaMineNative: {} });

    expect(() =>
      triggerFileDownload('ideamine-note.md', '# Note', 'text/markdown;charset=utf-8')
    ).toThrow(/Update the IdeaMine Android app/i);
  });

  it('falls back to Blob download in standard browsers', () => {
    const click = vi.fn();
    const anchor = { href: '', download: '', click };
    const appendChild = vi.fn();
    const removeChild = vi.fn();
    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn();

    vi.stubGlobal('window', {});
    vi.stubGlobal('document', {
      createElement: vi.fn(() => anchor),
      body: { appendChild, removeChild },
    });
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });

    triggerFileDownload('ideamine-note.md', '# Note', 'text/markdown;charset=utf-8');

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(anchor.href).toBe('blob:mock-url');
    expect(anchor.download).toBe('ideamine-note.md');
    expect(appendChild).toHaveBeenCalledWith(anchor);
    expect(click).toHaveBeenCalledOnce();
    expect(removeChild).toHaveBeenCalledWith(anchor);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });
});

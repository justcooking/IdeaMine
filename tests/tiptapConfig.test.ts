import { describe, expect, it } from 'vitest';
import { getTaskStats, plainTextToHtml } from '../src/components/editor/tiptapConfig';

describe('tiptapConfig', () => {
  it('returns zero counts for null, undefined, or non-task content', () => {
    expect(getTaskStats(null)).toEqual({ completed: 0, total: 0 });
    expect(getTaskStats(undefined)).toEqual({ completed: 0, total: 0 });
    expect(
      getTaskStats({
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Plain note' }] }],
      })
    ).toEqual({ completed: 0, total: 0 });
  });

  it('counts checked and unchecked task items including nested lists', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'taskList',
          content: [
            {
              type: 'taskItem',
              attrs: { checked: true },
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Mechanical keyboard' }] }],
            },
            {
              type: 'taskItem',
              attrs: { checked: false },
              content: [
                { type: 'paragraph', content: [{ type: 'text', text: 'Desk setup' }] },
                {
                  type: 'taskList',
                  content: [
                    {
                      type: 'taskItem',
                      attrs: { checked: true },
                      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Monitor arm' }] }],
                    },
                    {
                      type: 'taskItem',
                      attrs: { checked: false },
                      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Cable tray' }] }],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

    expect(getTaskStats(doc)).toEqual({ completed: 2, total: 4 });
  });

  it('escapes HTML characters when converting plain text to HTML', () => {
    expect(plainTextToHtml('a < b & c > d\nline 2')).toBe(
      '<p>a &lt; b &amp; c &gt; d</p><p>line 2</p>'
    );
  });
});

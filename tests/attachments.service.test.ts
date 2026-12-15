import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/lib/supabase', () => ({
  supabase: {},
  isSupabaseConfigured: false,
}));

import {
  formatFileSize,
  MAX_ATTACHMENT_SIZE_BYTES,
  uploadAttachment,
} from '../src/services/attachments.service';

describe('attachments.service', () => {
  it('formats byte sizes cleanly', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB');
  });

  it('rejects files larger than 10 MB', async () => {
    const oversized = {
      name: 'huge.pdf',
      size: MAX_ATTACHMENT_SIZE_BYTES + 1,
      type: 'application/pdf',
    } as File;

    await expect(uploadAttachment('u1', 'idea-1', oversized)).rejects.toThrow(
      /10 MB size limit/i
    );
  });

  it('rejects unsupported MIME types', async () => {
    const exe = {
      name: 'payload.exe',
      size: 1024,
      type: 'application/x-msdownload',
    } as File;

    await expect(uploadAttachment('u1', 'idea-1', exe)).rejects.toThrow(
      /Unsupported file type/i
    );
  });
});

import { supabase } from '../lib/supabase';
import type { Attachment } from '../types/domain';

const BUCKET = 'idea-attachments';
export const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'application/pdf',
  'text/plain',
  'text/markdown',
  'application/json',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function listAttachments(ideaId: string): Promise<Attachment[]> {
  const { data, error } = await supabase
    .from('attachments')
    .select('*')
    .eq('idea_id', ideaId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Attachment[];
}

export async function uploadAttachment(
  userId: string,
  ideaId: string,
  file: File
): Promise<Attachment> {
  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    throw new Error('File exceeds the 10 MB size limit.');
  }

  const mimeType = file.type || 'application/octet-stream';
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error(
      `Unsupported file type (${mimeType}). Allowed: images, PDF, TXT, Markdown, JSON, DOCX.`
    );
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = `${userId}/${ideaId}/${crypto.randomUUID()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file, { contentType: mimeType, upsert: false });

  if (uploadError) throw new Error(uploadError.message);

  const { data, error: dbError } = await supabase
    .from('attachments')
    .insert({
      user_id: userId,
      idea_id: ideaId,
      file_name: file.name,
      file_path: filePath,
      mime_type: mimeType,
      file_size: file.size,
    })
    .select('*')
    .single();

  if (dbError) {
    // Clean up orphaned storage object on DB failure
    await supabase.storage.from(BUCKET).remove([filePath]);
    throw new Error(dbError.message);
  }

  return data as Attachment;
}

export async function getAttachmentSignedUrl(filePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(filePath, 300); // 5 minutes

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Failed to generate download link.');
  }

  return data.signedUrl;
}

export async function deleteAttachment(attachment: Attachment): Promise<void> {
  const { error: storageError } = await supabase.storage
    .from(BUCKET)
    .remove([attachment.file_path]);

  if (storageError) throw new Error(storageError.message);

  const { error: dbError } = await supabase
    .from('attachments')
    .delete()
    .eq('id', attachment.id);

  if (dbError) throw new Error(dbError.message);
}

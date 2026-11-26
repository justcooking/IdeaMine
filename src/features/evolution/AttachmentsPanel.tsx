import React, { useRef, useState } from 'react';
import { Download, FileText, Paperclip, Trash2, Upload } from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import {
  deleteAttachment,
  formatFileSize,
  getAttachmentSignedUrl,
  uploadAttachment,
} from '../../services/attachments.service';
import type { Attachment } from '../../types/domain';
import { Button } from '../../components/ui/Button';

interface AttachmentsPanelProps {
  ideaId: string;
  attachments: Attachment[];
  onChange: (next: Attachment[]) => void;
}

export function AttachmentsPanel({
  ideaId,
  attachments,
  onChange,
}: AttachmentsPanelProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    e.target.value = '';

    setUploading(true);
    try {
      const uploaded = await uploadAttachment(user.id, ideaId, file);
      onChange([uploaded, ...attachments]);
      showToast(`Attached "${uploaded.file_name}".`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleOpen = async (attachment: Attachment) => {
    try {
      const url = await getAttachmentSignedUrl(attachment.file_path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to open file.', 'error');
    }
  };

  const handleDelete = async (attachment: Attachment) => {
    try {
      await deleteAttachment(attachment);
      onChange(attachments.filter((a) => a.id !== attachment.id));
      showToast('Attachment removed.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete attachment.', 'error');
    }
  };

  return (
    <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Paperclip className="h-4 w-4 text-zinc-400" />
          <span>Attachments</span>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFileChange}
          accept="image/*,.pdf,.txt,.md,.json,.docx"
        />
        <Button
          size="sm"
          variant="ghost"
          loading={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Upload</span>
        </Button>
      </div>

      {attachments.length === 0 ? (
        <p className="text-xs text-zinc-400">
          No files attached (max 10 MB; images, PDF, Markdown, TXT, JSON, DOCX).
        </p>
      ) : (
        <div className="space-y-2">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-zinc-100 dark:border-zinc-800/80 px-3 py-2"
            >
              <button
                type="button"
                onClick={() => handleOpen(att)}
                className="flex items-center gap-2 min-w-0 text-left hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
              >
                <FileText className="h-4 w-4 shrink-0 text-zinc-400" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{att.file_name}</p>
                  <p className="text-[11px] text-zinc-400">{formatFileSize(att.file_size)}</p>
                </div>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpen(att)}
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                  aria-label={`Open ${att.file_name}`}
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(att)}
                  className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 cursor-pointer"
                  aria-label={`Delete ${att.file_name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

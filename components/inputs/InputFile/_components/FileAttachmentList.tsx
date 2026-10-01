'use client'

import { ReactNode, useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import fe, { cn } from '@/externals/utils/fe'
import { DownloadSimpleIcon, FileTextIcon, TrashIcon, XIcon } from "@phosphor-icons/react"

export interface FileAttachmentListProps {
  files?: (File | string)[];
  fm?: any;
  name?: string;
  isBulk?: boolean;
  accept?: string;
  disabled?: boolean;
  readOnly?: boolean;
  noUnset?: boolean;
  errors?: Record<string, string[]> | ((index: number, itemKey?: string) => string | undefined);
  onDelete?: (index: number) => void;
  className?: string;
  renderAfter?: ReactNode;
}

export interface FileAttachmentItemProps {
  file: File | string;
  name?: string;
  accept?: string;
  disabled?: boolean;
  readOnly?: boolean;
  noUnset?: boolean;
  error?: string;
  className?: string;
  onDelete?: () => void;
  onPreview?: (url: string) => void;
}

export function FileAttachmentPreviewModal({
  url,
  onClose,
  alt = "Preview Fullscreen",
}: {
  url: string | null;
  onClose: () => void;
  alt?: string;
}) {
  useEffect(() => {
    if (url) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [url, onClose]);

  if (!url || typeof window === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-9999 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 select-none animate-in fade-in duration-150"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 p-2 text-white/80 hover:text-white rounded-full bg-black/40 hover:bg-black/60 transition-colors z-10"
        title="Tutup (Esc)"
      >
        <XIcon className="text-2xl" weight="bold" />
      </button>
      <img
        src={url}
        alt={alt}
        className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl transition-transform duration-200"
        onClick={(e) => e.stopPropagation()}
      />
    </div>,
    document.body
  );
}

export function FileAttachmentItem({
  file,
  name,
  accept,
  disabled,
  readOnly,
  noUnset,
  error,
  className,
  onDelete,
  onPreview,
}: FileAttachmentItemProps) {
  const [hasImageError, setHasImageError] = useState(false);
  const isFile = file instanceof File;

  const isImage = isFile
    ? (file.type.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(file.name))
    : (typeof file === 'string' && (
        file.startsWith('data:image/') ||
        file.startsWith('blob:') ||
        /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)(\?.*)?$/i.test(file) ||
        /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(file.split('?')[0]) ||
        file.includes('images.unsplash.com')
      ));

  const fileName = isFile ? file.name : (String(file).split('/').pop()?.split('?')[0] || 'File');
  const fileSize = isFile ? fe.formatFileSize(file.size) : '-';

  const fileUrl = useMemo(() => {
    if (isFile) return URL.createObjectURL(file);
    return typeof file === 'string' ? file : '';
  }, [file, isFile]);

  useEffect(() => {
    return () => {
      if (isFile && fileUrl && fileUrl.startsWith('blob:')) {
        URL.revokeObjectURL(fileUrl);
      }
    };
  }, [isFile, fileUrl]);

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      {name && (
        <input
          type={isFile ? "file" : "hidden"}
          name={name}
          style={{ display: "none" }}
          accept={accept}
          disabled={disabled}
          readOnly={readOnly}
          value={!isFile ? String(file) : undefined}
          ref={(el) => {
            if (el && isFile) {
              setTimeout(() => {
                if (el.files?.[0] !== file) {
                  const dataTransfer = new DataTransfer();
                  dataTransfer.items.add(file);
                  el.files = dataTransfer.files;
                }
              }, 0);
            }
          }}
        />
      )}

      <div className={cn("rounded-xl border flex items-center px-2 sm:px-4 py-3 sm:py-4 gap-2 sm:gap-3 bg-white", { "border-danger bg-danger/5": Boolean(error) })}>
        {isImage && !hasImageError ? (
          <div
            className="w-14 h-14 rounded-lg overflow-hidden shrink-0 border bg-gray-100 cursor-zoom-in hover:opacity-90 transition-opacity"
            onClick={() => onPreview?.(fileUrl)}
            title="Perbesar gambar"
          >
            <img
              src={fileUrl}
              alt={fileName}
              className="w-full h-full object-cover"
              onError={() => setHasImageError(true)}
            />
          </div>
        ) : (
          <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-500">
            <FileTextIcon className="text-3xl" weight="duotone" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium truncate max-w-full sm:max-w-md" title={fileName}>
            {fileName}
          </div>
          <div className="text-xs text-gray-500 font-medium">{fileSize}</div>
          <div className="flex items-center text-xs gap-4 mt-2">
            {!noUnset && onDelete && (
              <button
                type="button"
                className="flex items-center gap-1 font-medium text-danger cursor-pointer rounded hover:bg-danger/10 py-0.5 transition-colors"
                onClick={onDelete}
              >
                <TrashIcon weight="bold" />
                <span>Delete</span>
              </button>
            )}
            <a
              className="flex items-center gap-1 font-medium text-primary rounded hover:bg-primary/10 py-0.5 transition-colors"
              target="_blank"
              rel="noreferrer"
              download={fileName}
              href={fileUrl}
            >
              <DownloadSimpleIcon weight="bold" />
              <span>Download</span>
            </a>
          </div>
        </div>
      </div>

      {error && <div className="invalid-message">{error}</div>}
    </div>
  );
}

export default function FileAttachmentList({
  files,
  fm,
  name,
  isBulk = true,
  accept,
  disabled,
  readOnly,
  noUnset,
  errors,
  onDelete,
  className,
  renderAfter,
}: FileAttachmentListProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const rawVal = fm && name ? fm.getValue(name) : undefined;
  const resolvedFiles: (File | string)[] = files ?? (
    isBulk
      ? (Array.isArray(rawVal) ? rawVal : (rawVal ? [rawVal] : []))
      : (rawVal ? [rawVal] : [])
  );

  const handleDelete = (index: number) => {
    if (onDelete) {
      onDelete(index);
      return;
    }
    if (fm && name) {
      if (!isBulk) {
        fm.removeValue(name);
      } else {
        const currentList = Array.isArray(rawVal) ? rawVal : (rawVal ? [rawVal] : []);
        const updated = currentList.filter((_: any, i: number) => i !== index);
        if (updated.length === 0) fm.removeValue(name);
        else fm.setValue(name, updated);
      }
    }
  };

  if (!resolvedFiles.length && !renderAfter) return null;

  return (
    <>
      <div className={cn("flex flex-col gap-3", className)}>
        {resolvedFiles.map((item, index) => {
          const itemKey = name ? (isBulk ? `${name}[${index + 1}]` : name) : undefined;
          const itemError = typeof errors === 'function'
            ? errors(index, itemKey)
            : (itemKey ? errors?.[itemKey]?.[0] : undefined)
              ?? (itemKey && fm?.invalids ? fm.invalids[itemKey]?.[0] : undefined)
              ?? (index === 0 && name && fm?.invalids ? fm.invalids[name]?.[0] : undefined);

          return (
            <FileAttachmentItem
              key={index}
              file={item}
              name={itemKey}
              accept={accept}
              disabled={disabled}
              readOnly={readOnly}
              noUnset={noUnset}
              error={itemError}
              onDelete={!disabled && !readOnly ? () => handleDelete(index) : undefined}
              onPreview={(url) => setPreviewUrl(url)}
            />
          );
        })}

        {renderAfter}
      </div>

      <FileAttachmentPreviewModal
        url={previewUrl}
        onClose={() => setPreviewUrl(null)}
      />
    </>
  );
}

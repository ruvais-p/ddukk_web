/* eslint-disable @next/next/no-img-element */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Crop,
  Edit,
  Eye,
  EyeOff,
  Trash2,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useImageCrop } from '@/components/ImageCropProvider';

export interface QueuedMediaItem {
  id: string;
  file: File;
  previewUrl: string;
  label: string;
}

export function useUploadQueue(options: { deriveLabel?: boolean; onError?: (msg: string | null) => void } = {}) {
  const { deriveLabel = false, onError } = options;
  const { cropImage } = useImageCrop();
  const [items, setItems] = useState<QueuedMediaItem[]>([]);
  const itemsRef = useRef<QueuedMediaItem[]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, []);

  const clear = useCallback(() => {
    setItems((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      return [];
    });
  }, []);

  const enqueue = useCallback(
    (files: File[]) => {
      const valid = files.filter((file) => {
        const mimeOk =
          file.type.startsWith('image/') ||
          /\.(jpe?g|png|webp|avif|gif|bmp|tiff?)$/i.test(file.name);
        return mimeOk && file.size > 0 && file.size <= 10 * 1024 * 1024;
      });
      onError?.(
        valid.length < files.length
          ? 'Some files were skipped (only image files up to 10 MB are allowed).'
          : null
      );
      if (valid.length === 0) return;

      const next: QueuedMediaItem[] = valid.map((file, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        label: deriveLabel
          ? file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()
          : '',
      }));
      setItems((prev) => [...prev, ...next]);
    },
    [deriveLabel, onError]
  );

  const remove = useCallback((id: string) => {
    setItems((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const updateLabel = useCallback((id: string, label: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, label } : i)));
  }, []);

  const crop = useCallback(
    async (id: string, aspectRatio = 4 / 3) => {
      const target = itemsRef.current.find((i) => i.id === id);
      if (!target) return;
      const cropped = await cropImage(target.file, { aspectRatio, title: 'Crop Image (4:3)' });
      if (!cropped) return;
      const nextPreview = URL.createObjectURL(cropped);
      setItems((prev) =>
        prev.map((i) => {
          if (i.id !== id) return i;
          URL.revokeObjectURL(i.previewUrl);
          return { ...i, file: cropped, previewUrl: nextPreview };
        })
      );
    },
    [cropImage]
  );

  return { items, enqueue, remove, clear, updateLabel, crop };
}

interface MultiImageDropzoneProps {
  queue: ReturnType<typeof useUploadQueue>;
  variant?: 'photo' | 'logo';
  allowCrop?: boolean;
  labelPlaceholder?: string;
  labelRequired?: boolean;
  helperText?: string;
}

export function MultiImageDropzone({
  queue,
  variant = 'photo',
  allowCrop = false,
  labelPlaceholder = 'Optional caption...',
  labelRequired = false,
  helperText = 'Drag & drop or select multiple JPG, PNG, or WebP files (up to 10 MB each).',
}: MultiImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          if (e.target.files?.length) queue.enqueue(Array.from(e.target.files));
          e.target.value = '';
        }}
        className="hidden"
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files?.length) queue.enqueue(Array.from(e.dataTransfer.files));
        }}
        className={`p-5 rounded-xl border-2 border-dashed text-center space-y-2 transition-colors ${
          dragging ? 'border-oxford bg-oxford/5' : 'border-slate-200 bg-slate-50/70'
        }`}
      >
        <UploadCloud className="w-7 h-7 mx-auto text-slate-400" />
        <Button
          type="button"
          variant="outline"
          onClick={() => inputRef.current?.click()}
          className="rounded-xl gap-1.5"
        >
          <Upload className="w-4 h-4" />
          {queue.items.length > 0 ? 'Add More Images' : 'Select Images'}
        </Button>
        <p className="text-xs text-slate-500">{helperText}</p>
      </div>

      {queue.items.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Badge variant="secondary">
              {queue.items.length} {queue.items.length === 1 ? 'file' : 'files'} queued
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={queue.clear}
              className="h-7 px-2 text-xs text-slate-500 hover:text-red-600"
            >
              Clear All
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
            {queue.items.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
              >
                <div
                  className={
                    variant === 'logo'
                      ? 'h-20 bg-slate-50 relative flex items-center justify-center p-2'
                      : 'aspect-[4/3] bg-slate-900 relative'
                  }
                >
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className={
                      variant === 'logo'
                        ? 'max-h-full max-w-full object-contain'
                        : 'w-full h-full object-cover'
                    }
                  />
                  {variant === 'photo' && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-white text-[11px] font-mono">
                      #{idx + 1}
                    </span>
                  )}
                  <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                    {allowCrop && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        onClick={() => queue.crop(item.id)}
                        className="h-7 w-7 rounded-lg bg-white/90 hover:bg-white shadow-xs"
                        title="Crop 4:3"
                      >
                        <Crop className="w-3.5 h-3.5 text-slate-700" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      onClick={() => queue.remove(item.id)}
                      className="h-7 w-7 rounded-lg bg-white/90 hover:bg-red-50 shadow-xs"
                      title="Remove"
                    >
                      <X className="w-3.5 h-3.5 text-red-600" />
                    </Button>
                  </div>
                </div>
                <div className="p-2">
                  <Input
                    value={item.label}
                    onChange={(e) => queue.updateLabel(item.id, e.target.value)}
                    placeholder={labelPlaceholder}
                    className="h-8 text-xs"
                    required={labelRequired}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface ItemActionBarProps {
  index: number;
  total: number;
  isVisible: boolean;
  disabled?: boolean;
  onMove: (direction: -1 | 1) => void;
  onToggleVisible: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function ItemActionBar({
  index,
  total,
  isVisible,
  disabled = false,
  onMove,
  onToggleVisible,
  onEdit,
  onDelete,
}: ItemActionBarProps) {
  return (
    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
      <div className="flex items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          disabled={index <= 0 || disabled}
          onClick={() => onMove(-1)}
          title="Move earlier"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          disabled={index >= total - 1 || disabled}
          onClick={() => onMove(1)}
          title="Move later"
        >
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      </div>

      <div className="flex items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={onToggleVisible}
          title={isVisible ? 'Hide from website' : 'Show on website'}
        >
          {isVisible ? (
            <Eye className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <EyeOff className="w-3.5 h-3.5 text-slate-400" />
          )}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={onEdit}
          title="Edit"
        >
          <Edit className="w-3.5 h-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-red-600 hover:text-red-700 hover:bg-red-50"
          onClick={onDelete}
          title="Delete"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}

interface ConfirmDeleteDialogProps {
  open: boolean;
  title?: string;
  label?: string;
  warning?: string;
  busy?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteDialog({
  open,
  title = 'Confirm Deletion',
  label,
  warning = 'This action cannot be undone.',
  busy = false,
  onClose,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-red-700">{title}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-slate-600">
          Are you sure you want to delete <strong>{label}</strong>? {warning}
        </p>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={busy}
            onClick={onConfirm}
            className="rounded-xl"
          >
            {busy ? 'Deleting...' : 'Delete Permanently'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

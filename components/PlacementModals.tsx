'use client';

import { useRef } from 'react';
import { Crop, FileText, Upload } from 'lucide-react';
import { MultiImageDropzone, type useUploadQueue } from '@/components/CmsMediaControls';
import { useImageCrop } from '@/components/ImageCropProvider';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';

interface UploadModalBaseProps {
  open: boolean;
  busy: boolean;
  queue: ReturnType<typeof useUploadQueue>;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function RecruiterAddModal({
  open,
  busy,
  queue,
  website,
  setWebsite,
  onClose,
  onSubmit,
}: UploadModalBaseProps & { website: string; setWebsite: (v: string) => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-2xl rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif">Add Recruiting Partner Logo(s)</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <MultiImageDropzone
            queue={queue}
            variant="logo"
            labelPlaceholder="Company Name"
            labelRequired
            helperText="Upload one or multiple PNG/WebP logos. Transparency is preserved."
          />
          {queue.items.length === 1 && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Company Website (Optional)
              </label>
              <Input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://company.com"
              />
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy || queue.items.length === 0}
              className="rounded-xl bg-oxford"
            >
              {busy
                ? 'Uploading...'
                : queue.items.length > 1
                  ? `Add ${queue.items.length} Recruiters`
                  : 'Add Recruiter'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PlacementPhotoAddModal({
  open,
  busy,
  queue,
  batch,
  setBatch,
  existingBatches,
  onClose,
  onSubmit,
}: UploadModalBaseProps & {
  batch: string;
  setBatch: (v: string) => void;
  existingBatches: string[];
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-2xl rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif">Upload Placement Photos</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Batch Year</label>
            <Input
              list="placement-batch-suggestions"
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              placeholder="e.g. 2024–26"
              required
            />
            <datalist id="placement-batch-suggestions">
              {existingBatches.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </div>
          <MultiImageDropzone
            queue={queue}
            allowCrop
            labelPlaceholder="Optional caption / student & company..."
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy || queue.items.length === 0}
              className="rounded-xl bg-oxford"
            >
              {busy
                ? 'Uploading...'
                : queue.items.length > 1
                  ? `Upload ${queue.items.length} Photos`
                  : 'Upload Photo'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface SimpleEditModalProps {
  open: boolean;
  title: string;
  busy: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  children: React.ReactNode;
}

export function PlacementFormModal({
  open,
  title,
  busy,
  onClose,
  onSubmit,
  children,
}: SimpleEditModalProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif">{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          {children}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">
              Cancel
            </Button>
            <Button type="submit" disabled={busy} className="rounded-xl bg-oxford">
              {busy ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function FilePickControl({
  accept,
  label,
  selectedName,
  crop4x3 = false,
  icon = 'upload',
  onSelect,
}: {
  accept: string;
  label: string;
  selectedName?: string;
  crop4x3?: boolean;
  icon?: 'upload' | 'crop' | 'pdf';
  onSelect: (file: File) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const { cropImage } = useImageCrop();
  const Icon = icon === 'pdf' ? FileText : icon === 'crop' ? Crop : Upload;

  return (
    <div>
      <input
        ref={ref}
        type="file"
        accept={accept}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          if (crop4x3) {
            const cropped = await cropImage(file, { aspectRatio: 4 / 3, title: 'Crop Photo (4:3)' });
            if (cropped) onSelect(cropped);
          } else {
            onSelect(file);
          }
        }}
        className="hidden"
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => ref.current?.click()}
        className="rounded-xl gap-1.5"
      >
        <Icon className="w-3.5 h-3.5" />
        {selectedName || label}
      </Button>
    </div>
  );
}

export function VisibilitySwitchRow({
  label = 'Visible on Website',
  checked,
  onChange,
}: {
  label?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
      <span className="text-sm font-medium text-slate-800">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

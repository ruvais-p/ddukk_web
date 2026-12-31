/* eslint-disable @next/next/no-img-element */
'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crop,
  Edit,
  ExternalLink,
  FolderOpen,
  Images,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ConfirmDeleteDialog,
  ItemActionBar,
  MultiImageDropzone,
  useUploadQueue,
} from '@/components/CmsMediaControls';
import { useImageCrop } from '@/components/ImageCropProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { usePanelData } from '@/lib/use-panel-data';

interface GalleryImageRecord {
  id: number;
  albumId: string;
  imagePath: string;
  caption: string | null;
  sortOrder: number;
  isVisible: boolean;
}

interface GalleryAlbumRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  images: GalleryImageRecord[];
}

type DeleteTarget =
  | { type: 'album'; id: string; label: string }
  | { type: 'image'; id: number; label: string };

export default function GalleryManagementSection() {
  const { cropImage } = useImageCrop();
  const [albums, setAlbums] = useState<GalleryAlbumRecord[]>([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [albumModalOpen, setAlbumModalOpen] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<GalleryAlbumRecord | null>(null);
  const [albumForm, setAlbumForm] = useState({ name: '', description: '', isActive: true });

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadAlbumId, setUploadAlbumId] = useState('');
  const uploadQueue = useUploadQueue({ onError: setError });

  const [editingImage, setEditingImage] = useState<GalleryImageRecord | null>(null);
  const [imageForm, setImageForm] = useState({
    albumId: '',
    caption: '',
    isVisible: true,
    replacementFile: null as File | null,
  });
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const notify = (msg: string) => {
    setError(null);
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const loadAlbums = useCallback(async (signal: AbortSignal) => {
    try {
      const res = await fetch('/api/admin/gallery/albums', { cache: 'no-store', signal });
      if (!res.ok) throw new Error('Failed to load gallery categories');
      const data = await res.json();
      const fetched: GalleryAlbumRecord[] = Array.isArray(data.albums) ? data.albums : [];
      setAlbums(fetched);
      setSelectedAlbumId((prev) =>
        prev && fetched.some((a) => a.id === prev) ? prev : (fetched[0]?.id ?? null)
      );
    } catch (err) {
      if (!signal.aborted) {
        setError(err instanceof Error ? err.message : 'Failed to load gallery');
      }
    }
  }, []);

  const { loading, refresh } = usePanelData(loadAlbums);

  const selectedAlbum = useMemo(
    () => albums.find((a) => a.id === selectedAlbumId) ?? albums[0] ?? null,
    [albums, selectedAlbumId]
  );

  const totalPhotos = useMemo(
    () => albums.reduce((sum, album) => sum + album.images.length, 0),
    [albums]
  );

  const runAction = async (fn: () => Promise<string | void>) => {
    setBusy(true);
    setError(null);
    try {
      const msg = await fn();
      await refresh();
      if (msg) notify(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAlbum = (e: React.FormEvent) => {
    e.preventDefault();
    if (!albumForm.name.trim()) return setError('Category name is required.');

    void runAction(async () => {
      const url = editingAlbum
        ? `/api/admin/gallery/albums/${editingAlbum.id}`
        : '/api/admin/gallery/albums';
      const res = await fetch(url, {
        method: editingAlbum ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: albumForm.name.trim(),
          description: albumForm.description.trim() || null,
          isActive: albumForm.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save category');
      if (data.album?.id) setSelectedAlbumId(data.album.id);
      setAlbumModalOpen(false);
      return editingAlbum ? 'Category updated.' : 'Category created.';
    });
  };

  const handleMoveAlbum = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= albums.length) return;
    const reordered = [...albums];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    setAlbums(reordered.map((item, idx) => ({ ...item, sortOrder: idx })));

    try {
      const res = await fetch('/api/admin/gallery/albums/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: reordered.map((item, idx) => ({ id: item.id, sortOrder: idx })),
        }),
      });
      if (!res.ok) throw new Error('Failed to reorder categories');
      notify('Category order saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reorder categories');
      await refresh();
    }
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadAlbumId) return setError('Please create or select a category first.');
    if (uploadQueue.items.length === 0) return setError('Please add at least one image.');

    void runAction(async () => {
      const fd = new FormData();
      fd.append('albumId', uploadAlbumId);
      uploadQueue.items.forEach((item) => {
        fd.append('files', item.file);
        fd.append('captions', item.label.trim());
      });
      const res = await fetch('/api/admin/gallery/images', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to upload photos');
      setSelectedAlbumId(uploadAlbumId);
      uploadQueue.clear();
      setUploadModalOpen(false);
      return data.count > 1 ? `${data.count} photos added to gallery.` : 'Photo added to gallery.';
    });
  };

  const handleSaveImageEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingImage) return;

    void runAction(async () => {
      let res: Response;
      if (imageForm.replacementFile) {
        const fd = new FormData();
        fd.append('albumId', imageForm.albumId);
        fd.append('caption', imageForm.caption.trim());
        fd.append('isVisible', String(imageForm.isVisible));
        fd.append('file', imageForm.replacementFile);
        res = await fetch(`/api/admin/gallery/images/${editingImage.id}`, {
          method: 'PUT',
          body: fd,
        });
      } else {
        res = await fetch(`/api/admin/gallery/images/${editingImage.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            albumId: imageForm.albumId,
            caption: imageForm.caption.trim() || null,
            isVisible: imageForm.isVisible,
          }),
        });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update photo');
      setEditingImage(null);
      return 'Photo updated.';
    });
  };

  const handleMoveImage = async (index: number, direction: -1 | 1) => {
    if (!selectedAlbum) return;
    const target = index + direction;
    if (target < 0 || target >= selectedAlbum.images.length) return;
    const reordered = [...selectedAlbum.images];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    setAlbums((prev) =>
      prev.map((a) =>
        a.id === selectedAlbum.id
          ? { ...a, images: reordered.map((img, idx) => ({ ...img, sortOrder: idx })) }
          : a
      )
    );

    try {
      const res = await fetch('/api/admin/gallery/images/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: reordered.map((img, idx) => ({ id: img.id, sortOrder: idx })),
        }),
      });
      if (!res.ok) throw new Error('Failed to reorder photos');
      notify('Photo order updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reorder photos');
      await refresh();
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    void runAction(async () => {
      const url =
        deleteTarget.type === 'album'
          ? `/api/admin/gallery/albums/${deleteTarget.id}`
          : `/api/admin/gallery/images/${deleteTarget.id}`;
      const res = await fetch(url, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      const kind = deleteTarget.type;
      setDeleteTarget(null);
      return kind === 'album' ? 'Category deleted.' : 'Photo deleted from gallery.';
    });
  };

  return (
    <div className="space-y-6">
      <Card className="border-slate-200 shadow-xs rounded-2xl">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-oxford text-white flex items-center justify-center">
              <Images className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold text-slate-900 font-serif">
                Campus Photo Gallery
              </CardTitle>
              <p className="text-xs text-slate-500">
                {albums.length} {albums.length === 1 ? 'category' : 'categories'} &middot;{' '}
                {totalPhotos} {totalPhotos === 1 ? 'photo' : 'photos'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refresh()}
              disabled={loading || busy}
              className="rounded-xl gap-1.5"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button type="button" variant="outline" size="sm" asChild className="rounded-xl gap-1.5">
              <Link href="/gallery" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4" />
                View Gallery
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingAlbum(null);
                setAlbumForm({ name: '', description: '', isActive: true });
                setAlbumModalOpen(true);
              }}
              className="rounded-xl gap-1.5"
            >
              <Plus className="w-4 h-4" />
              New Category
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={albums.length === 0}
              onClick={() => {
                setUploadAlbumId(selectedAlbum?.id ?? albums[0]?.id ?? '');
                uploadQueue.clear();
                setUploadModalOpen(true);
              }}
              className="rounded-xl gap-1.5 bg-oxford hover:bg-oxford/90"
            >
              <Upload className="w-4 h-4" />
              Upload Photos
            </Button>
          </div>
        </CardHeader>

        {(error || successMsg) && (
          <CardContent className="pt-0 pb-4">
            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {successMsg && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}
          </CardContent>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-4 border-slate-200 shadow-xs rounded-2xl">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-oxford" />
              Categories
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 space-y-2">
            {albums.map((album, idx) => (
              <div
                key={album.id}
                onClick={() => setSelectedAlbumId(album.id)}
                className={`p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                  selectedAlbum?.id === album.id
                    ? 'border-oxford bg-slate-50 shadow-xs'
                    : 'border-slate-200/80 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-slate-900 truncate">
                        {album.name}
                      </span>
                      {!album.isActive && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                          Hidden
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {album.images.length} {album.images.length === 1 ? 'photo' : 'photos'} &middot; /{album.slug}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      disabled={idx === 0 || busy}
                      onClick={() => handleMoveAlbum(idx, -1)}
                    >
                      <ChevronUp className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      disabled={idx === albums.length - 1 || busy}
                      onClick={() => handleMoveAlbum(idx, 1)}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div
                  className="flex items-center justify-between pt-1 border-t border-slate-100"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={album.isActive}
                      onCheckedChange={() =>
                        void runAction(async () => {
                          const res = await fetch(`/api/admin/gallery/albums/${album.id}`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ isActive: !album.isActive }),
                          });
                          if (!res.ok) throw new Error('Failed to update visibility');
                          return !album.isActive
                            ? `"${album.name}" is now visible.`
                            : `"${album.name}" hidden.`;
                        })
                      }
                    />
                    <span className="text-xs text-slate-500">
                      {album.isActive ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => {
                        setEditingAlbum(album);
                        setAlbumForm({
                          name: album.name,
                          description: album.description || '',
                          isActive: album.isActive,
                        });
                        setAlbumModalOpen(true);
                      }}
                    >
                      <Edit className="w-3.5 h-3.5 mr-1" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-red-600 hover:bg-red-50"
                      onClick={() =>
                        setDeleteTarget({
                          type: 'album',
                          id: album.id,
                          label: `${album.name} (${album.images.length} photos)`,
                        })
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-8 border-slate-200 shadow-xs rounded-2xl">
          <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold text-slate-900">
                {selectedAlbum ? selectedAlbum.name : 'Select a Category'}
              </CardTitle>
              {selectedAlbum?.description && (
                <p className="text-xs text-slate-500 mt-1">{selectedAlbum.description}</p>
              )}
            </div>
            {selectedAlbum && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setUploadAlbumId(selectedAlbum.id);
                  uploadQueue.clear();
                  setUploadModalOpen(true);
                }}
                className="rounded-xl gap-1.5 shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add to {selectedAlbum.name}
              </Button>
            )}
          </CardHeader>

          <CardContent className="p-4">
            {!selectedAlbum ? (
              <p className="text-center py-12 text-sm text-slate-500">
                Select or create a category on the left to manage its photos.
              </p>
            ) : selectedAlbum.images.length === 0 ? (
              <div className="text-center py-14 border-2 border-dashed border-slate-200 rounded-2xl space-y-3">
                <Images className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-sm text-slate-500">
                  No photos in <strong>{selectedAlbum.name}</strong> yet.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setUploadAlbumId(selectedAlbum.id);
                    uploadQueue.clear();
                    setUploadModalOpen(true);
                  }}
                  className="rounded-xl gap-1.5"
                >
                  <Upload className="w-4 h-4" />
                  Upload Photos
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {selectedAlbum.images.map((img, idx) => (
                  <div
                    key={img.id}
                    className="rounded-xl border border-slate-200 overflow-hidden bg-white flex flex-col shadow-2xs"
                  >
                    <div className="aspect-[4/3] bg-slate-900 relative overflow-hidden">
                      <img
                        src={img.imagePath}
                        alt={img.caption || `${selectedAlbum.name} photo ${idx + 1}`}
                        className={`w-full h-full object-cover ${
                          !img.isVisible ? 'opacity-45 grayscale' : ''
                        }`}
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-white text-[11px] font-mono">
                        #{idx + 1}
                      </span>
                    </div>

                    <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                      <p className="text-xs text-slate-700 line-clamp-2 min-h-[2rem]">
                        {img.caption || <span className="text-slate-400 italic">No caption</span>}
                      </p>
                      <ItemActionBar
                        index={idx}
                        total={selectedAlbum.images.length}
                        isVisible={img.isVisible}
                        disabled={busy}
                        onMove={(dir) => handleMoveImage(idx, dir)}
                        onToggleVisible={() =>
                          void runAction(async () => {
                            const res = await fetch(`/api/admin/gallery/images/${img.id}`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ isVisible: !img.isVisible }),
                            });
                            if (!res.ok) throw new Error('Failed to toggle photo visibility');
                            return !img.isVisible ? 'Photo is now visible.' : 'Photo hidden.';
                          })
                        }
                        onEdit={() => {
                          setEditingImage(img);
                          setImageForm({
                            albumId: img.albumId,
                            caption: img.caption || '',
                            isVisible: img.isVisible,
                            replacementFile: null,
                          });
                        }}
                        onDelete={() =>
                          setDeleteTarget({
                            type: 'image',
                            id: img.id,
                            label: img.caption || `Photo #${idx + 1}`,
                          })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Category Modal */}
      <Dialog open={albumModalOpen} onOpenChange={setAlbumModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif">
              {editingAlbum ? 'Edit Gallery Category' : 'New Gallery Category'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveAlbum} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Category Name</label>
              <Input
                value={albumForm.name}
                onChange={(e) => setAlbumForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Workshops & Seminars"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Description (Optional)</label>
              <textarea
                rows={3}
                value={albumForm.description}
                onChange={(e) =>
                  setAlbumForm((prev) => ({ ...prev, description: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-sm font-medium text-slate-800">Visible on Public Gallery</span>
              <Switch
                checked={albumForm.isActive}
                onCheckedChange={(checked) =>
                  setAlbumForm((prev) => ({ ...prev, isActive: checked }))
                }
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAlbumModalOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button type="submit" disabled={busy} className="rounded-xl bg-oxford">
                {busy ? 'Saving...' : editingAlbum ? 'Save Changes' : 'Create Category'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Multi-Photo Upload Modal */}
      <Dialog
        open={uploadModalOpen}
        onOpenChange={(open) => {
          if (!open) uploadQueue.clear();
          setUploadModalOpen(open);
        }}
      >
        <DialogContent className="sm:max-w-2xl rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif">Upload Photos to Gallery</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Target Category</label>
              <select
                value={uploadAlbumId}
                onChange={(e) => setUploadAlbumId(e.target.value)}
                className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm bg-white"
                required
              >
                {albums.map((album) => (
                  <option key={album.id} value={album.id}>
                    {album.name}
                  </option>
                ))}
              </select>
            </div>

            <MultiImageDropzone queue={uploadQueue} allowCrop />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  uploadQueue.clear();
                  setUploadModalOpen(false);
                }}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={busy || uploadQueue.items.length === 0}
                className="rounded-xl bg-oxford"
              >
                {busy
                  ? 'Uploading...'
                  : uploadQueue.items.length > 1
                    ? `Upload ${uploadQueue.items.length} Photos`
                    : 'Upload Photo'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Photo Edit Modal */}
      <Dialog open={Boolean(editingImage)} onOpenChange={(open) => !open && setEditingImage(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif">Edit Photo Details</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveImageEdit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Category</label>
              <select
                value={imageForm.albumId}
                onChange={(e) => setImageForm((prev) => ({ ...prev, albumId: e.target.value }))}
                className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm bg-white"
              >
                {albums.map((album) => (
                  <option key={album.id} value={album.id}>
                    {album.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Caption</label>
              <Input
                value={imageForm.caption}
                onChange={(e) => setImageForm((prev) => ({ ...prev, caption: e.target.value }))}
                placeholder="Photo caption..."
              />
            </div>
            <div>
              <input
                ref={replaceInputRef}
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const cropped = await cropImage(file, {
                    aspectRatio: 4 / 3,
                    title: 'Crop Replacement Photo (4:3)',
                  });
                  if (cropped) setImageForm((prev) => ({ ...prev, replacementFile: cropped }));
                }}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => replaceInputRef.current?.click()}
                className="rounded-xl gap-1.5"
              >
                <Crop className="w-3.5 h-3.5" />
                {imageForm.replacementFile ? imageForm.replacementFile.name : 'Upload & Crop New Image'}
              </Button>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-sm font-medium text-slate-800">Visible in Public Gallery</span>
              <Switch
                checked={imageForm.isVisible}
                onCheckedChange={(checked) =>
                  setImageForm((prev) => ({ ...prev, isVisible: checked }))
                }
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingImage(null)} className="rounded-xl">
                Cancel
              </Button>
              <Button type="submit" disabled={busy} className="rounded-xl bg-oxford">
                {busy ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.type === 'album' ? 'Delete Gallery Category?' : 'Delete Photo?'}
        label={deleteTarget?.label}
        warning={
          deleteTarget?.type === 'album'
            ? 'All photos inside this category will also be permanently deleted.'
            : 'This action cannot be undone.'
        }
        busy={busy}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

/* eslint-disable @next/next/no-img-element */
'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileText,
  Images,
  Mail,
  Plus,
  RefreshCw,
  Upload,
  Users,
} from 'lucide-react';
import {
  ConfirmDeleteDialog,
  ItemActionBar,
  useUploadQueue,
} from '@/components/CmsMediaControls';
import {
  FilePickControl,
  PlacementFormModal,
  PlacementPhotoAddModal,
  RecruiterAddModal,
  VisibilitySwitchRow,
} from '@/components/PlacementModals';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { PlacementItemType } from '@/lib/placement-defaults';
import { usePanelData } from '@/lib/use-panel-data';

interface RecruiterRecord {
  id: number;
  name: string;
  logoPath: string;
  websiteUrl: string | null;
  sortOrder: number;
  isVisible: boolean;
}

interface PlacementItemRecord {
  id: number;
  type: PlacementItemType;
  title: string;
  subtitle: string | null;
  batch: string | null;
  filePath: string;
  contactEmail: string | null;
  sortOrder: number;
  isVisible: boolean;
}

type PlacementSubTab = 'recruiters' | 'photos' | 'coordinators' | 'brochures';
type DeleteTarget =
  | { kind: 'recruiter'; id: number; label: string }
  | { kind: 'item'; id: number; label: string };

export default function PlacementManagementSection() {
  const [activeTab, setActiveTab] = useState<PlacementSubTab>('recruiters');
  const [recruiters, setRecruiters] = useState<RecruiterRecord[]>([]);
  const [items, setItems] = useState<PlacementItemRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [batchFilter, setBatchFilter] = useState('all');

  const recruiterQueue = useUploadQueue({ deriveLabel: true, onError: setError });
  const photoQueue = useUploadQueue({ onError: setError });

  const [recruiterAddOpen, setRecruiterAddOpen] = useState(false);
  const [recruiterWebsite, setRecruiterWebsite] = useState('');
  const [photoAddOpen, setPhotoAddOpen] = useState(false);
  const [photoBatch, setPhotoBatch] = useState('2024–26');

  const [editingRecruiter, setEditingRecruiter] = useState<RecruiterRecord | null>(null);
  const [recruiterForm, setRecruiterForm] = useState({
    name: '',
    websiteUrl: '',
    isVisible: true,
    logoFile: null as File | null,
  });

  const [coordModalOpen, setCoordModalOpen] = useState(false);
  const [editingCoord, setEditingCoord] = useState<PlacementItemRecord | null>(null);
  const [coordForm, setCoordForm] = useState({
    title: '',
    subtitle: '',
    contactEmail: '',
    isVisible: true,
    file: null as File | null,
  });

  const [editingPhoto, setEditingPhoto] = useState<PlacementItemRecord | null>(null);
  const [photoForm, setPhotoForm] = useState({
    title: '',
    batch: '',
    isVisible: true,
    file: null as File | null,
  });

  const [brochureModalOpen, setBrochureModalOpen] = useState(false);
  const [editingBrochure, setEditingBrochure] = useState<PlacementItemRecord | null>(null);
  const [brochureForm, setBrochureForm] = useState({
    title: '',
    subtitle: '',
    isVisible: true,
    file: null as File | null,
  });

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const notify = (msg: string) => {
    setError(null);
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const loadData = useCallback(async (signal: AbortSignal) => {
    try {
      const [recRes, itemRes] = await Promise.all([
        fetch('/api/admin/placement/recruiters', { cache: 'no-store', signal }),
        fetch('/api/admin/placement/items', { cache: 'no-store', signal }),
      ]);
      if (!recRes.ok || !itemRes.ok) throw new Error('Failed to load placement cell data');
      const [recData, itemData] = await Promise.all([recRes.json(), itemRes.json()]);
      setRecruiters(Array.isArray(recData.recruiters) ? recData.recruiters : []);
      setItems(Array.isArray(itemData.items) ? itemData.items : []);
    } catch (err) {
      if (!signal.aborted) {
        setError(err instanceof Error ? err.message : 'Failed to load placement data');
      }
    }
  }, []);

  const { loading, refresh } = usePanelData(loadData);

  const coordinators = useMemo(() => items.filter((i) => i.type === 'COORDINATOR'), [items]);
  const photos = useMemo(() => items.filter((i) => i.type === 'PLACEMENT_PHOTO'), [items]);
  const brochures = useMemo(() => items.filter((i) => i.type === 'BROCHURE'), [items]);

  const existingBatches = useMemo(() => {
    const set = new Set<string>();
    photos.forEach((p) => p.batch?.trim() && set.add(p.batch.trim()));
    return Array.from(set);
  }, [photos]);

  const filteredPhotos = useMemo(
    () =>
      batchFilter === 'all'
        ? photos
        : photos.filter((p) => (p.batch?.trim() || 'Uncategorized') === batchFilter),
    [batchFilter, photos]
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

  const handleMove = async <T extends { id: number }>(
    list: T[],
    index: number,
    direction: -1 | 1,
    endpoint: string,
    msg: string
  ) => {
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const reordered = [...list];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    await runAction(async () => {
      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: reordered.map((item, idx) => ({ id: item.id, sortOrder: idx })),
        }),
      });
      if (!res.ok) throw new Error('Failed to reorder items');
      return msg;
    });
  };

  const toggleVisibility = (url: string, current: boolean, label: string) =>
    void runAction(async () => {
      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVisible: !current }),
      });
      if (!res.ok) throw new Error('Failed to update visibility');
      return !current ? `${label} published.` : `${label} hidden.`;
    });

  return (
    <div className="space-y-6">
      <Card className="border-slate-200 shadow-xs rounded-2xl">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-oxford text-white flex items-center justify-center">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold text-slate-900 font-serif">
                Placement Cell Management
              </CardTitle>
              <p className="text-xs text-slate-500">
                {recruiters.length} recruiters &middot; {photos.length} batch photos &middot;{' '}
                {coordinators.length} coordinators &middot; {brochures.length} brochures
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
              <Link href="/placement" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4" />
                View Placement Page
              </Link>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-0 space-y-4">
          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
            {[
              { id: 'recruiters' as const, label: `Recruiters (${recruiters.length})`, icon: Building2 },
              { id: 'photos' as const, label: `Placement Photos (${photos.length})`, icon: Images },
              { id: 'coordinators' as const, label: `Coordinators (${coordinators.length})`, icon: Users },
              { id: 'brochures' as const, label: `Brochures (${brochures.length})`, icon: FileText },
            ].map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                type="button"
                size="sm"
                variant={activeTab === id ? 'default' : 'outline'}
                onClick={() => setActiveTab(id)}
                className={`rounded-xl gap-1.5 ${activeTab === id ? 'bg-oxford' : ''}`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Button>
            ))}
          </div>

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
      </Card>

      {activeTab === 'recruiters' && (
        <Card className="border-slate-200 shadow-xs rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <div>
              <CardTitle className="text-base font-bold">Recruiting Partners</CardTitle>
              <p className="text-xs text-slate-500">
                Displayed on both the homepage and /placement.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                recruiterQueue.clear();
                setRecruiterWebsite('');
                setRecruiterAddOpen(true);
              }}
              className="rounded-xl gap-1.5 bg-oxford shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Recruiter Logo(s)
            </Button>
          </CardHeader>
          <CardContent className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
            {recruiters.map((rec, idx) => (
              <div key={rec.id} className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
                <div className="h-24 bg-slate-50 p-3 flex items-center justify-center relative border-b border-slate-100">
                  <img
                    src={rec.logoPath}
                    alt={rec.name}
                    className={`max-h-full max-w-full object-contain ${!rec.isVisible ? 'opacity-40 grayscale' : ''}`}
                  />
                  <span className="absolute top-1.5 left-1.5 text-[10px] font-mono bg-slate-800/75 text-white px-1.5 py-0.5 rounded">
                    #{idx + 1}
                  </span>
                </div>
                <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900 truncate" title={rec.name}>
                    {rec.name}
                  </p>
                  <ItemActionBar
                    index={idx}
                    total={recruiters.length}
                    isVisible={rec.isVisible}
                    disabled={busy}
                    onMove={(dir) =>
                      void handleMove(
                        recruiters,
                        idx,
                        dir,
                        '/api/admin/placement/recruiters/reorder',
                        'Recruiter order saved.'
                      )
                    }
                    onToggleVisible={() =>
                      toggleVisibility(
                        `/api/admin/placement/recruiters/${rec.id}`,
                        rec.isVisible,
                        `"${rec.name}"`
                      )
                    }
                    onEdit={() => {
                      setEditingRecruiter(rec);
                      setRecruiterForm({
                        name: rec.name,
                        websiteUrl: rec.websiteUrl || '',
                        isVisible: rec.isVisible,
                        logoFile: null,
                      });
                    }}
                    onDelete={() =>
                      setDeleteTarget({ kind: 'recruiter', id: rec.id, label: rec.name })
                    }
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {activeTab === 'photos' && (
        <Card className="border-slate-200 shadow-xs rounded-2xl">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={batchFilter === 'all' ? 'default' : 'outline'}
                onClick={() => setBatchFilter('all')}
                className="rounded-xl h-8 text-xs"
              >
                All ({photos.length})
              </Button>
              {existingBatches.map((b) => (
                <Button
                  key={b}
                  type="button"
                  size="sm"
                  variant={batchFilter === b ? 'default' : 'outline'}
                  onClick={() => setBatchFilter(b)}
                  className="rounded-xl h-8 text-xs"
                >
                  {b}
                </Button>
              ))}
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                photoQueue.clear();
                setPhotoBatch(existingBatches[0] || '2024–26');
                setPhotoAddOpen(true);
              }}
              className="rounded-xl gap-1.5 bg-oxford shrink-0"
            >
              <Upload className="w-4 h-4" />
              Upload Placement Photos
            </Button>
          </CardHeader>
          <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredPhotos.map((photo) => {
              const fullIdx = photos.findIndex((p) => p.id === photo.id);
              return (
                <div key={photo.id} className="rounded-xl border border-slate-200 overflow-hidden bg-white flex flex-col">
                  <div className="aspect-[4/3] bg-slate-900 relative overflow-hidden">
                    <img
                      src={photo.filePath}
                      alt={photo.title}
                      className={`w-full h-full object-cover ${!photo.isVisible ? 'opacity-45 grayscale' : ''}`}
                    />
                    {photo.batch && (
                      <Badge className="absolute top-2 left-2 bg-black/75 text-white text-[10px]">
                        {photo.batch}
                      </Badge>
                    )}
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <p className="text-xs font-medium text-slate-800 line-clamp-2">{photo.title}</p>
                    <ItemActionBar
                      index={fullIdx}
                      total={photos.length}
                      isVisible={photo.isVisible}
                      disabled={busy}
                      onMove={(dir) =>
                        void handleMove(
                          photos,
                          fullIdx,
                          dir,
                          '/api/admin/placement/items/reorder',
                          'Order updated.'
                        )
                      }
                      onToggleVisible={() =>
                        toggleVisibility(
                          `/api/admin/placement/items/${photo.id}`,
                          photo.isVisible,
                          'Photo'
                        )
                      }
                      onEdit={() => {
                        setEditingPhoto(photo);
                        setPhotoForm({
                          title: photo.title,
                          batch: photo.batch || '',
                          isVisible: photo.isVisible,
                          file: null,
                        });
                      }}
                      onDelete={() =>
                        setDeleteTarget({ kind: 'item', id: photo.id, label: photo.title })
                      }
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {activeTab === 'coordinators' && (
        <Card className="border-slate-200 shadow-xs rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <div>
              <CardTitle className="text-base font-bold">Faculty &amp; Student Coordinators</CardTitle>
              <p className="text-xs text-slate-500">
                Faculty coordinator emails populate the contact button on /placement.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingCoord(null);
                setCoordForm({ title: '', subtitle: '', contactEmail: '', isVisible: true, file: null });
                setCoordModalOpen(true);
              }}
              className="rounded-xl gap-1.5 bg-oxford shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Coordinator
            </Button>
          </CardHeader>
          <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {coordinators.map((person, idx) => (
              <div key={person.id} className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
                <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                  <img
                    src={person.filePath}
                    alt={person.title}
                    className={`w-full h-full object-cover object-top ${!person.isVisible ? 'opacity-45 grayscale' : ''}`}
                  />
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900">{person.title}</p>
                    {person.subtitle && <p className="text-xs text-slate-500">{person.subtitle}</p>}
                    {person.contactEmail && (
                      <p className="text-[11px] text-cyan-dark flex items-center gap-1 break-all">
                        <Mail className="w-3 h-3 shrink-0" />
                        {person.contactEmail}
                      </p>
                    )}
                  </div>
                  <ItemActionBar
                    index={idx}
                    total={coordinators.length}
                    isVisible={person.isVisible}
                    disabled={busy}
                    onMove={(dir) =>
                      void handleMove(
                        coordinators,
                        idx,
                        dir,
                        '/api/admin/placement/items/reorder',
                        'Order updated.'
                      )
                    }
                    onToggleVisible={() =>
                      toggleVisibility(
                        `/api/admin/placement/items/${person.id}`,
                        person.isVisible,
                        `"${person.title}"`
                      )
                    }
                    onEdit={() => {
                      setEditingCoord(person);
                      setCoordForm({
                        title: person.title,
                        subtitle: person.subtitle || '',
                        contactEmail: person.contactEmail || '',
                        isVisible: person.isVisible,
                        file: null,
                      });
                      setCoordModalOpen(true);
                    }}
                    onDelete={() =>
                      setDeleteTarget({ kind: 'item', id: person.id, label: person.title })
                    }
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {activeTab === 'brochures' && (
        <Card className="border-slate-200 shadow-xs rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <div>
              <CardTitle className="text-base font-bold">Placement Brochures (PDF)</CardTitle>
              <p className="text-xs text-slate-500">
                Upload programme-wise PDF brochures displayed on /placement.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingBrochure(null);
                setBrochureForm({ title: '', subtitle: '', isVisible: true, file: null });
                setBrochureModalOpen(true);
              }}
              className="rounded-xl gap-1.5 bg-oxford shrink-0"
            >
              <Upload className="w-4 h-4" />
              Upload Brochure
            </Button>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {brochures.map((doc, idx) => (
              <div
                key={doc.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-oxford/10 text-oxford flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{doc.title}</p>
                    {doc.subtitle && <p className="text-xs text-slate-500">{doc.subtitle}</p>}
                    <a
                      href={doc.filePath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-cyan-dark hover:underline inline-flex items-center gap-1 mt-1"
                    >
                      Open PDF
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
                <div className="sm:w-52 shrink-0">
                  <ItemActionBar
                    index={idx}
                    total={brochures.length}
                    isVisible={doc.isVisible}
                    disabled={busy}
                    onMove={(dir) =>
                      void handleMove(
                        brochures,
                        idx,
                        dir,
                        '/api/admin/placement/items/reorder',
                        'Order updated.'
                      )
                    }
                    onToggleVisible={() =>
                      toggleVisibility(
                        `/api/admin/placement/items/${doc.id}`,
                        doc.isVisible,
                        `"${doc.title}"`
                      )
                    }
                    onEdit={() => {
                      setEditingBrochure(doc);
                      setBrochureForm({
                        title: doc.title,
                        subtitle: doc.subtitle || '',
                        isVisible: doc.isVisible,
                        file: null,
                      });
                      setBrochureModalOpen(true);
                    }}
                    onDelete={() =>
                      setDeleteTarget({ kind: 'item', id: doc.id, label: doc.title })
                    }
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <RecruiterAddModal
        open={recruiterAddOpen}
        busy={busy}
        queue={recruiterQueue}
        website={recruiterWebsite}
        setWebsite={setRecruiterWebsite}
        onClose={() => {
          recruiterQueue.clear();
          setRecruiterAddOpen(false);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          if (recruiterQueue.items.length === 0) return setError('Please select a logo.');
          void runAction(async () => {
            const fd = new FormData();
            if (recruiterQueue.items.length === 1 && recruiterWebsite.trim()) {
              fd.append('websiteUrl', recruiterWebsite.trim());
            }
            recruiterQueue.items.forEach((q) => {
              fd.append('files', q.file);
              fd.append('names', q.label.trim());
            });
            const res = await fetch('/api/admin/placement/recruiters', { method: 'POST', body: fd });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to add recruiters');
            recruiterQueue.clear();
            setRecruiterWebsite('');
            setRecruiterAddOpen(false);
            return data.count > 1 ? `${data.count} recruiters added.` : 'Recruiter added.';
          });
        }}
      />

      <PlacementPhotoAddModal
        open={photoAddOpen}
        busy={busy}
        queue={photoQueue}
        batch={photoBatch}
        setBatch={setPhotoBatch}
        existingBatches={existingBatches}
        onClose={() => {
          photoQueue.clear();
          setPhotoAddOpen(false);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          if (photoQueue.items.length === 0) return setError('Please add a placement photo.');
          void runAction(async () => {
            const fd = new FormData();
            fd.append('type', 'PLACEMENT_PHOTO');
            if (photoBatch.trim()) fd.append('batch', photoBatch.trim());
            photoQueue.items.forEach((q) => {
              fd.append('files', q.file);
              fd.append('titles', q.label.trim());
            });
            const res = await fetch('/api/admin/placement/items', { method: 'POST', body: fd });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to upload photos');
            photoQueue.clear();
            setPhotoAddOpen(false);
            return data.count > 1 ? `${data.count} placement photos added.` : 'Placement photo added.';
          });
        }}
      />

      <PlacementFormModal
        open={Boolean(editingRecruiter)}
        title="Edit Recruiter"
        busy={busy}
        onClose={() => setEditingRecruiter(null)}
        onSubmit={(e) => {
          e.preventDefault();
          if (!editingRecruiter || !recruiterForm.name.trim()) return;
          void runAction(async () => {
            let res: Response;
            if (recruiterForm.logoFile) {
              const fd = new FormData();
              fd.append('name', recruiterForm.name.trim());
              fd.append('websiteUrl', recruiterForm.websiteUrl.trim());
              fd.append('isVisible', String(recruiterForm.isVisible));
              fd.append('file', recruiterForm.logoFile);
              res = await fetch(`/api/admin/placement/recruiters/${editingRecruiter.id}`, {
                method: 'PUT',
                body: fd,
              });
            } else {
              res = await fetch(`/api/admin/placement/recruiters/${editingRecruiter.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  name: recruiterForm.name.trim(),
                  websiteUrl: recruiterForm.websiteUrl.trim() || null,
                  isVisible: recruiterForm.isVisible,
                }),
              });
            }
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to update recruiter');
            setEditingRecruiter(null);
            return 'Recruiter updated.';
          });
        }}
      >
        <Input
          value={recruiterForm.name}
          onChange={(e) => setRecruiterForm((p) => ({ ...p, name: e.target.value }))}
          placeholder="Company Name"
          required
        />
        <Input
          type="url"
          value={recruiterForm.websiteUrl}
          onChange={(e) => setRecruiterForm((p) => ({ ...p, websiteUrl: e.target.value }))}
          placeholder="https://company.com (optional)"
        />
        <FilePickControl
          accept="image/*"
          label="Replace Logo (Optional)"
          selectedName={recruiterForm.logoFile?.name}
          onSelect={(file) => setRecruiterForm((p) => ({ ...p, logoFile: file }))}
        />
        <VisibilitySwitchRow
          checked={recruiterForm.isVisible}
          onChange={(checked) => setRecruiterForm((p) => ({ ...p, isVisible: checked }))}
        />
      </PlacementFormModal>

      <PlacementFormModal
        open={Boolean(editingPhoto)}
        title="Edit Placement Photo"
        busy={busy}
        onClose={() => setEditingPhoto(null)}
        onSubmit={(e) => {
          e.preventDefault();
          if (!editingPhoto || !photoForm.title.trim()) return;
          void runAction(async () => {
            let res: Response;
            if (photoForm.file) {
              const fd = new FormData();
              fd.append('title', photoForm.title.trim());
              fd.append('batch', photoForm.batch.trim());
              fd.append('isVisible', String(photoForm.isVisible));
              fd.append('file', photoForm.file);
              res = await fetch(`/api/admin/placement/items/${editingPhoto.id}`, {
                method: 'PUT',
                body: fd,
              });
            } else {
              res = await fetch(`/api/admin/placement/items/${editingPhoto.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  title: photoForm.title.trim(),
                  batch: photoForm.batch.trim() || null,
                  isVisible: photoForm.isVisible,
                }),
              });
            }
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to update placement photo');
            setEditingPhoto(null);
            return 'Placement photo updated.';
          });
        }}
      >
        <Input
          value={photoForm.title}
          onChange={(e) => setPhotoForm((p) => ({ ...p, title: e.target.value }))}
          placeholder="Caption / Title"
          required
        />
        <Input
          list="placement-batch-suggestions"
          value={photoForm.batch}
          onChange={(e) => setPhotoForm((p) => ({ ...p, batch: e.target.value }))}
          placeholder="Batch Year"
        />
        <FilePickControl
          accept="image/*"
          crop4x3
          icon="crop"
          label="Replace & Crop Photo"
          selectedName={photoForm.file?.name}
          onSelect={(file) => setPhotoForm((p) => ({ ...p, file }))}
        />
        <VisibilitySwitchRow
          checked={photoForm.isVisible}
          onChange={(checked) => setPhotoForm((p) => ({ ...p, isVisible: checked }))}
        />
      </PlacementFormModal>

      <PlacementFormModal
        open={coordModalOpen}
        title={editingCoord ? 'Edit Placement Coordinator' : 'Add Placement Coordinator'}
        busy={busy}
        onClose={() => setCoordModalOpen(false)}
        onSubmit={(e) => {
          e.preventDefault();
          if (!coordForm.title.trim()) return setError('Coordinator name is required.');
          if (!editingCoord && !coordForm.file) return setError('Please select a photo.');
          void runAction(async () => {
            const fd = new FormData();
            if (!editingCoord) fd.append('type', 'COORDINATOR');
            fd.append('title', coordForm.title.trim());
            fd.append('subtitle', coordForm.subtitle.trim());
            fd.append('contactEmail', coordForm.contactEmail.trim());
            fd.append('isVisible', String(coordForm.isVisible));
            if (coordForm.file) fd.append('file', coordForm.file);
            const url = editingCoord
              ? `/api/admin/placement/items/${editingCoord.id}`
              : '/api/admin/placement/items';
            const res = await fetch(url, { method: editingCoord ? 'PUT' : 'POST', body: fd });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to save coordinator');
            setCoordModalOpen(false);
            return editingCoord ? 'Coordinator updated.' : 'Coordinator added.';
          });
        }}
      >
        <Input
          value={coordForm.title}
          onChange={(e) => setCoordForm((p) => ({ ...p, title: e.target.value }))}
          placeholder="Full Name"
          required
        />
        <Input
          value={coordForm.subtitle}
          onChange={(e) => setCoordForm((p) => ({ ...p, subtitle: e.target.value }))}
          placeholder="Role / Programme"
        />
        <Input
          type="email"
          value={coordForm.contactEmail}
          onChange={(e) => setCoordForm((p) => ({ ...p, contactEmail: e.target.value }))}
          placeholder="Contact Email (optional)"
        />
        <FilePickControl
          accept="image/*"
          crop4x3
          icon="crop"
          label={editingCoord ? 'Replace Photo' : 'Upload Photo'}
          selectedName={coordForm.file?.name}
          onSelect={(file) => setCoordForm((p) => ({ ...p, file }))}
        />
        <VisibilitySwitchRow
          checked={coordForm.isVisible}
          onChange={(checked) => setCoordForm((p) => ({ ...p, isVisible: checked }))}
        />
      </PlacementFormModal>

      <PlacementFormModal
        open={brochureModalOpen}
        title={editingBrochure ? 'Edit Placement Brochure' : 'Upload Placement Brochure'}
        busy={busy}
        onClose={() => setBrochureModalOpen(false)}
        onSubmit={(e) => {
          e.preventDefault();
          if (!brochureForm.title.trim()) return setError('Brochure title is required.');
          if (!editingBrochure && !brochureForm.file) return setError('Please choose a PDF file.');
          void runAction(async () => {
            const fd = new FormData();
            if (!editingBrochure) fd.append('type', 'BROCHURE');
            fd.append('title', brochureForm.title.trim());
            fd.append('subtitle', brochureForm.subtitle.trim());
            fd.append('isVisible', String(brochureForm.isVisible));
            if (brochureForm.file) fd.append('file', brochureForm.file);
            const url = editingBrochure
              ? `/api/admin/placement/items/${editingBrochure.id}`
              : '/api/admin/placement/items';
            const res = await fetch(url, { method: editingBrochure ? 'PUT' : 'POST', body: fd });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to save brochure');
            setBrochureModalOpen(false);
            return editingBrochure ? 'Brochure updated.' : 'Brochure uploaded.';
          });
        }}
      >
        <Input
          value={brochureForm.title}
          onChange={(e) => setBrochureForm((p) => ({ ...p, title: e.target.value }))}
          placeholder="Brochure Title"
          required
        />
        <Input
          value={brochureForm.subtitle}
          onChange={(e) => setBrochureForm((p) => ({ ...p, subtitle: e.target.value }))}
          placeholder="Programme / Subtitle (optional)"
        />
        <FilePickControl
          accept="application/pdf"
          icon="pdf"
          label={editingBrochure ? 'Replace PDF Document' : 'Choose PDF File (up to 20 MB)'}
          selectedName={brochureForm.file?.name}
          onSelect={(file) => setBrochureForm((p) => ({ ...p, file }))}
        />
        <VisibilitySwitchRow
          checked={brochureForm.isVisible}
          onChange={(checked) => setBrochureForm((p) => ({ ...p, isVisible: checked }))}
        />
      </PlacementFormModal>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        label={deleteTarget?.label}
        busy={busy}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() =>
          deleteTarget &&
          void runAction(async () => {
            const url =
              deleteTarget.kind === 'recruiter'
                ? `/api/admin/placement/recruiters/${deleteTarget.id}`
                : `/api/admin/placement/items/${deleteTarget.id}`;
            const res = await fetch(url, { method: 'DELETE' });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Delete failed');
            setDeleteTarget(null);
            return 'Deleted successfully.';
          })
        }
      />
    </div>
  );
}

'use client';

import Image from 'next/image';
import { useState, useCallback, useRef } from 'react';
import { usePanelData } from '@/lib/use-panel-data';
import {
  Sparkles,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  Check,
  GripVertical,
  ChevronUp,
  ChevronDown,
  Search,
  Upload,
  Image as ImageIcon,
  ExternalLink,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import EntityGallerySection, {
  type QueuedGalleryImage,
  uploadQueuedGalleryImages,
} from '@/components/EntityGallerySection';
import { useImageCrop } from '@/components/ImageCropProvider';
import { slugifyClubName } from '@/lib/club-utils';

interface FacultyOption {
  id: string;
  name: string;
  designation?: string | null;
}

interface ClubData {
  id: string;
  slug: string;
  name: string;
  tagline?: string | null;
  category?: string | null;
  description: string;
  image?: string | null;
  coordinatorName?: string | null;
  coordinatorEmail?: string | null;
  joinLink?: string | null;
  isActive: boolean;
  sortOrder?: number;
  faculties?: FacultyOption[];
  images?: Array<{ id: number }>;
}

export default function ClubManagementSection() {
  const { cropImage } = useImageCrop();
  const [clubs, setClubs] = useState<ClubData[]>([]);
  const [facultyList, setFacultyList] = useState<FacultyOption[]>([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClub, setEditingClub] = useState<ClubData | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    tagline: '',
    category: 'Student Club',
    description: '',
    coordinatorName: '',
    coordinatorEmail: '',
    joinLink: '',
    isActive: true,
    imageFile: null as File | null,
    imageUrl: '',
    removeImage: false,
    selectedFacultyIds: [] as string[],
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<QueuedGalleryImage[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isReordering, setIsReordering] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const loadData = useCallback(async (signal: AbortSignal) => {
    try {
      const [clubsRes, facultyRes] = await Promise.all([
        fetch('/api/clubs?includeInactive=1', { cache: 'no-store', signal }),
        fetch('/api/public/faculty', { signal }),
      ]);

      if (clubsRes.ok) {
        const data = await clubsRes.json();
        setClubs(Array.isArray(data) ? data : []);
      }
      if (facultyRes.ok) {
        const fData: FacultyOption[] = await facultyRes.json();
        setFacultyList(fData.map((f) => ({ id: f.id, name: f.name, designation: f.designation })));
      }
    } catch (err) {
      if (signal.aborted) return;
      console.error('Failed to fetch clubs or faculty:', err);
    }
  }, []);

  const { loading, refresh: fetchData } = usePanelData(loadData);

  const persistOrder = async (updatedList: ClubData[]) => {
    const itemsToUpdate = updatedList.map((item, idx) => ({
      id: item.id,
      sortOrder: idx + 1,
    }));

    setClubs(updatedList.map((item, idx) => ({ ...item, sortOrder: idx + 1 })));
    setIsReordering(true);

    try {
      const res = await fetch('/api/admin/clubs/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: itemsToUpdate }),
      });

      if (!res.ok) throw new Error('Failed to save club order');
      setSuccessMsg('Club arrangement updated successfully');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Failed to reorder clubs:', err);
      fetchData();
    } finally {
      setIsReordering(false);
    }
  };

  const handleDragStart = (e: React.DragEvent<HTMLTableRowElement>, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (e: React.DragEvent<HTMLTableRowElement>, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIndex !== index) setDragOverIndex(index);
  };

  const handleDrop = async (e: React.DragEvent<HTMLTableRowElement>, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const updatedList = [...clubs];
    const [draggedItem] = updatedList.splice(draggedIndex, 1);
    updatedList.splice(targetIndex, 0, draggedItem);
    setDraggedIndex(null);
    setDragOverIndex(null);
    await persistOrder(updatedList);
  };

  const moveClub = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= clubs.length) return;
    const updatedList = [...clubs];
    [updatedList[index], updatedList[targetIndex]] = [updatedList[targetIndex], updatedList[index]];
    await persistOrder(updatedList);
  };

  const openAddModal = () => {
    setError(null);
    setEditingClub(null);
    setSlugTouched(false);
    setFormData({
      name: '',
      slug: '',
      tagline: '',
      category: 'Student Club',
      description: '### About the Club\n\nDescribe the club mission, student activities, and how students can participate...',
      coordinatorName: '',
      coordinatorEmail: '',
      joinLink: '',
      isActive: true,
      imageFile: null,
      imageUrl: '',
      removeImage: false,
      selectedFacultyIds: [],
    });
    setImagePreview(null);
    setGalleryFiles([]);
    setIsModalOpen(true);
  };

  const openEditModal = (club: ClubData) => {
    setError(null);
    setEditingClub(club);
    setSlugTouched(true);
    setFormData({
      name: club.name || '',
      slug: club.slug || '',
      tagline: club.tagline || '',
      category: club.category || 'Student Club',
      description: club.description || '',
      coordinatorName: club.coordinatorName || '',
      coordinatorEmail: club.coordinatorEmail || '',
      joinLink: club.joinLink || '',
      isActive: club.isActive,
      imageFile: null,
      imageUrl: club.image || '',
      removeImage: false,
      selectedFacultyIds: club.faculties ? club.faculties.map((f) => f.id) : [],
    });
    setImagePreview(club.image || null);
    setGalleryFiles([]);
    setIsModalOpen(true);
  };

  const toggleFacultySelection = (facultyId: string) => {
    setFormData((prev) => {
      const exists = prev.selectedFacultyIds.includes(facultyId);
      return {
        ...prev,
        selectedFacultyIds: exists
          ? prev.selectedFacultyIds.filter((id) => id !== facultyId)
          : [...prev.selectedFacultyIds, facultyId],
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!formData.name.trim()) {
      setError('Club name is required');
      return;
    }
    if (!formData.description.trim()) {
      setError('Club description is required');
      return;
    }

    setSaving(true);

    try {
      const isEdit = !!editingClub;
      const url = isEdit ? `/api/clubs/${editingClub.id}` : '/api/clubs';
      const method = isEdit ? 'PUT' : 'POST';

      const payload = new FormData();
      payload.append('name', formData.name.trim());
      payload.append('slug', (formData.slug.trim() || slugifyClubName(formData.name)));
      payload.append('tagline', formData.tagline.trim());
      payload.append('category', formData.category.trim() || 'Student Club');
      payload.append('description', formData.description.trim());
      payload.append('coordinatorName', formData.coordinatorName.trim());
      payload.append('coordinatorEmail', formData.coordinatorEmail.trim());
      payload.append('joinLink', formData.joinLink.trim());
      payload.append('isActive', String(formData.isActive));
      payload.append('facultyIds', JSON.stringify(formData.selectedFacultyIds));

      if (formData.removeImage) {
        payload.append('removeImage', 'true');
      } else if (formData.imageFile) {
        payload.append('image', formData.imageFile);
      } else if (formData.imageUrl.trim()) {
        payload.append('imageUrl', formData.imageUrl.trim());
      }

      const res = await fetch(url, { method, body: payload });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to save club record.');
        return;
      }

      const savedClubId = isEdit ? editingClub.id : data?.club?.id;
      if (savedClubId && galleryFiles.length > 0) {
        const galleryErr = await uploadQueuedGalleryImages('clubs', savedClubId, galleryFiles);
        if (galleryErr) {
          alert(`Club details saved, but gallery photos failed to upload: ${galleryErr}`);
        }
      }

      setSuccessMsg(isEdit ? 'Club updated successfully!' : 'New club created!');
      setGalleryFiles([]);
      setIsModalOpen(false);
      await fetchData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      console.error('Error saving club:', err);
      setError('An unexpected error occurred while saving.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/clubs/${deletingId}`, { method: 'DELETE' });
      if (res.ok) {
        setSuccessMsg('Club deleted successfully.');
        setDeletingId(null);
        await fetchData();
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete club.');
      }
    } catch (err) {
      console.error('Failed to delete club:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredClubs = clubs.filter((club) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      club.name.toLowerCase().includes(term) ||
      club.slug.toLowerCase().includes(term) ||
      (club.category || '').toLowerCase().includes(term) ||
      (club.coordinatorName || '').toLowerCase().includes(term) ||
      (club.faculties || []).some((f) => f.name.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold font-serif text-slate-900 flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-oxford" />
            <span>Student Clubs &amp; Societies</span>
            <Badge variant="outline" className="ml-1 font-mono text-xs border-oxford text-oxford">
              {clubs.length} Clubs
            </Badge>
          </h2>
          <p className="text-slate-600 text-sm mt-1">
            Create and manage student clubs, dedicated club pages, coordinators, and photo galleries.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            size="icon"
            onClick={fetchData}
            className="h-10 w-10 text-slate-700 hover:text-slate-950"
            title="Refresh Clubs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <Button
            variant="default"
            onClick={openAddModal}
            className="h-10 px-4 flex items-center gap-2 font-semibold rounded-xl shadow-xs transition-all text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Club</span>
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search by club name, category, or coordinator..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 text-sm h-10 w-full"
          />
        </div>
        {!searchTerm && clubs.length > 1 && (
          <div className="flex items-center gap-2 px-3.5 py-2 bg-indigo-50 border border-indigo-200/80 rounded-xl text-indigo-800 text-xs font-sans font-medium whitespace-nowrap shadow-xs">
            <GripVertical className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Drag rows to reorder public listing</span>
          </div>
        )}
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-emerald-800 text-sm font-semibold animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <Card className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <CardHeader className="p-6 pb-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-xl font-bold font-serif text-slate-900 flex items-center gap-2">
            <span>Registered Clubs</span>
            <Badge variant="outline" className="border-oxford/30 text-oxford text-xs ml-1 font-mono">
              {clubs.length} Clubs
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-slate-500 space-y-3">
              <RefreshCw className="w-7 h-7 animate-spin mx-auto text-oxford" />
              <p className="text-xs">Loading clubs...</p>
            </div>
          ) : clubs.length === 0 ? (
            <div className="p-12 text-center text-slate-500 space-y-3">
              <Sparkles className="w-10 h-10 mx-auto text-slate-400" />
              <p className="text-sm font-semibold text-slate-800">No clubs added in the database yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                The public site shows default DDUKK clubs until you create or seed club records here.
              </p>
              <Button onClick={openAddModal} variant="default" size="sm" className="mt-2 text-xs">
                <Plus className="w-3.5 h-3.5 mr-1" /> Add First Club
              </Button>
            </div>
          ) : (
            <Table className="text-sm">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-32 text-base font-bold">Order</TableHead>
                  <TableHead className="font-bold w-24">Cover</TableHead>
                  <TableHead className="font-bold">Club &amp; Slug</TableHead>
                  <TableHead className="font-bold">Coordinators &amp; Gallery</TableHead>
                  <TableHead className="font-bold">Status</TableHead>
                  <TableHead className="text-right font-bold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClubs.map((club, idx) => {
                  const isDragging = draggedIndex === idx;
                  const isDragOver = dragOverIndex === idx && draggedIndex !== idx;

                  return (
                    <TableRow
                      key={club.id}
                      draggable={!searchTerm}
                      onDragStart={(e) => handleDragStart(e, idx)}
                      onDragOver={(e) => handleDragOver(e, idx)}
                      onDrop={(e) => handleDrop(e, idx)}
                      onDragEnd={() => {
                        setDraggedIndex(null);
                        setDragOverIndex(null);
                      }}
                      className={`transition-all duration-200 select-none ${
                        isDragging
                          ? 'opacity-30 bg-slate-200 scale-[0.99] border-2 border-dashed border-oxford'
                          : isDragOver
                          ? 'border-t-4 border-oxford bg-oxford/10 shadow-lg'
                          : 'hover:bg-slate-50/60'
                      }`}
                    >
                      <TableCell className="py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div
                            className={`p-1 rounded transition-colors ${
                              searchTerm
                                ? 'opacity-30 cursor-not-allowed text-slate-300'
                                : 'cursor-grab active:cursor-grabbing text-slate-400 hover:text-oxford hover:bg-slate-200/60'
                            }`}
                            title={searchTerm ? 'Clear search filter to reorder' : 'Drag to reorder club'}
                          >
                            <GripVertical className="w-4 h-4" />
                          </div>

                          <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md min-w-[32px] text-center shadow-2xs">
                            #{idx + 1}
                          </span>

                          {!searchTerm && (
                            <div className="flex flex-col -space-y-0.5 ml-1">
                              <button
                                type="button"
                                disabled={idx === 0 || isReordering}
                                onClick={() => moveClub(idx, 'up')}
                                className="text-slate-400 hover:text-oxford disabled:opacity-20 p-0.5 rounded cursor-pointer"
                                aria-label={`Move ${club.name} up`}
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === clubs.length - 1 || isReordering}
                                onClick={() => moveClub(idx, 'down')}
                                className="text-slate-400 hover:text-oxford disabled:opacity-20 p-0.5 rounded cursor-pointer"
                                aria-label={`Move ${club.name} down`}
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="w-16 h-11 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 relative shrink-0">
                          <Image
                            unoptimized
                            width={320}
                            height={220}
                            src={club.image || '/ddu/archive/gallery4.webp'}
                            alt={club.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="font-bold text-slate-900 text-base font-serif">{club.name}</div>
                        <div className="text-xs text-cyan-dark font-mono font-medium mt-0.5">
                          /clubs/{club.slug}
                        </div>
                        {club.category && (
                          <span className="inline-block mt-1 text-[11px] font-semibold text-slate-500">
                            {club.category}
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="space-y-1.5">
                          {club.coordinatorName && (
                            <div className="text-xs font-semibold text-slate-700">{club.coordinatorName}</div>
                          )}
                          {club.faculties && club.faculties.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {club.faculties.map((f) => (
                                <span
                                  key={f.id}
                                  className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200"
                                >
                                  {f.name}
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="text-xs text-slate-500 font-mono">
                            {club.images?.length ?? 0} gallery photo(s)
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="py-4">
                        <Badge
                          variant="outline"
                          className={
                            club.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }
                        >
                          {club.isActive ? 'Published' : 'Hidden'}
                        </Badge>
                      </TableCell>

                      <TableCell className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                        <a
                          href={`/clubs/${club.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-950 transition-all"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Page
                        </a>
                        <Button
                          variant="secondary"
                          size="icon"
                          onClick={() => openEditModal(club)}
                          className="h-9 w-9 text-slate-600 hover:text-slate-900"
                          title="Edit Club"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="icon"
                          onClick={() => setDeletingId(club.id)}
                          className="h-9 w-9"
                          title="Delete Club"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Club Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="bg-white border border-slate-200 text-slate-900 max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 rounded-2xl shadow-2xl">
          <DialogHeader className="border-b border-slate-100 pb-4">
            <DialogTitle className="text-xl sm:text-2xl font-serif font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-oxford" />
              <span>{editingClub ? 'Edit Student Club' : 'Add New Student Club'}</span>
            </DialogTitle>
          </DialogHeader>

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-sm font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-5 pt-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-800">
                  Club Name <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="e.g. Kaushal Ideate"
                  value={formData.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setFormData((prev) => ({
                      ...prev,
                      name: nextName,
                      slug: slugTouched ? prev.slug : slugifyClubName(nextName),
                    }));
                  }}
                  className="text-base font-serif"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-800">
                  Page URL Slug
                </label>
                <Input
                  type="text"
                  placeholder="e.g. kaushal-ideate"
                  value={formData.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setFormData({ ...formData, slug: e.target.value });
                  }}
                  className="text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-800">Tagline</label>
                <Input
                  type="text"
                  placeholder="e.g. Entrepreneurship Development Club"
                  value={formData.tagline}
                  onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                  className="text-sm font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-800">Category</label>
                <Input
                  type="text"
                  placeholder="e.g. Technical / Community Service / Arts"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="text-sm font-sans"
                />
              </div>
            </div>

            {/* Cover Image Upload */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-2">
                Club Cover Image (Optional)
              </label>
              <div className="flex items-center gap-4">
                <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                  {imagePreview ? (
                    <Image
                      unoptimized
                      width={600}
                      height={400}
                      src={imagePreview}
                      alt="Cover Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                      <ImageIcon className="w-6 h-6 mb-1 opacity-50" />
                      <span className="text-[10px] font-medium">No photo</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{imagePreview ? 'Change Photo' : 'Upload Photo'}</span>
                    </Button>

                    {imagePreview && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            imageFile: null,
                            imageUrl: '',
                            removeImage: true,
                          });
                          setImagePreview(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="text-xs text-rose-600 hover:text-rose-700 font-semibold rounded-xl cursor-pointer"
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0] || null;
                      e.target.value = '';
                      if (file) {
                        const cropped = await cropImage(file, { aspectRatio: 4 / 3, title: 'Crop Club Cover Image' });
                        if (!cropped) return;
                        setFormData({
                          ...formData,
                          imageFile: cropped,
                          imageUrl: '',
                          removeImage: false,
                        });
                        setImagePreview(URL.createObjectURL(cropped));
                      }
                    }}
                    className="hidden"
                  />
                  <p className="text-[11px] text-slate-500">
                    Supports JPG, PNG, or WebP. Auto-optimized to WebP.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-800">
                Full Description (Markdown Supported) <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={7}
                placeholder="Write about the club, activities, milestones, and membership..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-xl p-3.5 text-sm text-slate-900 font-sans focus:outline-none focus:ring-2 focus:ring-oxford leading-relaxed"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-800">Coordinator / Lead Name</label>
                <Input
                  type="text"
                  placeholder="e.g. Sukrutha A.K."
                  value={formData.coordinatorName}
                  onChange={(e) => setFormData({ ...formData, coordinatorName: e.target.value })}
                  className="text-sm font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-800">Contact Email</label>
                <Input
                  type="email"
                  placeholder="e.g. club@cusat.ac.in"
                  value={formData.coordinatorEmail}
                  onChange={(e) => setFormData({ ...formData, coordinatorEmail: e.target.value })}
                  className="text-sm font-sans"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                  <span>External / Registration Link</span>
                </label>
                <Input
                  type="text"
                  placeholder="https://..."
                  value={formData.joinLink}
                  onChange={(e) => setFormData({ ...formData, joinLink: e.target.value })}
                  className="text-sm font-sans"
                />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 mt-4 sm:mt-6">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Publish on Website</span>
                  <span className="text-[11px] text-slate-500">Show on /clubs directory</span>
                </div>
                <Switch
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-bold text-slate-800">Faculty Advisors (Optional)</label>
                <span className="text-xs text-slate-500 font-mono">
                  {formData.selectedFacultyIds.length} selected
                </span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl max-h-40 overflow-y-auto space-y-1.5">
                {facultyList.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No faculty members found in database.</p>
                ) : (
                  facultyList.map((fac) => {
                    const isSelected = formData.selectedFacultyIds.includes(fac.id);
                    return (
                      <button
                        key={fac.id}
                        type="button"
                        onClick={() => toggleFacultySelection(fac.id)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-oxford text-white border border-oxford shadow-xs'
                            : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                        }`}
                      >
                        <span>{fac.name} ({fac.designation || 'Faculty'})</span>
                        {isSelected ? (
                          <Check className="w-4 h-4 text-white" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Club Photo Gallery */}
            <EntityGallerySection
              entityId={editingClub ? editingClub.id : null}
              entityType="clubs"
              title="Club Photo Gallery"
              createButtonLabel="Create Club"
              updateButtonLabel="Save Changes"
              queuedFiles={galleryFiles}
              setQueuedFiles={setGalleryFiles}
            />

            <DialogFooter className="border-t border-slate-100 pt-4 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                disabled={saving}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-oxford hover:bg-slate-800 text-white font-semibold cursor-pointer"
              >
                {saving ? (
                  <span className="flex items-center gap-1.5">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </span>
                ) : editingClub ? (
                  'Save Changes'
                ) : (
                  'Create Club'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={!!deletingId} onOpenChange={() => setDeletingId(null)}>
        <DialogContent className="max-w-md bg-white border border-slate-200 p-6 rounded-2xl shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-rose-600 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              <span>Confirm Club Deletion</span>
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600 leading-relaxed">
            Are you sure you want to delete this club and all of its gallery photos? This action cannot be undone.
          </p>
          <DialogFooter className="pt-4 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeletingId(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? 'Deleting...' : 'Delete Club'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

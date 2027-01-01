'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit,
  Eye,
  EyeOff,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import FacultyPostPreviewCard from '@/components/FacultyPostPreviewCard';
import { detectPostPlatform, type FacultyPostItem, type PostPreviewResult } from '@/lib/faculty-posts';
import { sanitizeWebUrl } from '@/lib/url-security';

interface FacultyPostsSectionProps {
  facultyName?: string;
  facultyImage?: string | null;
  facultyDesignation?: string;
  onCountChange?: (count: number) => void;
}

export default function FacultyPostsSection({
  facultyName,
  facultyImage,
  facultyDesignation,
  onCountChange,
}: FacultyPostsSectionProps) {
  const [posts, setPosts] = useState<FacultyPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<FacultyPostItem | null>(null);

  const [postUrl, setPostUrl] = useState('');
  const [platform, setPlatform] = useState('LinkedIn');
  const [siteName, setSiteName] = useState('LinkedIn');
  const [previewTitle, setPreviewTitle] = useState('');
  const [previewDescription, setPreviewDescription] = useState('');
  const [previewImage, setPreviewImage] = useState('');
  const [caption, setCaption] = useState('');
  const [isVisible, setIsVisible] = useState(true);

  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [previewInfo, setPreviewInfo] = useState<{ status: 'ok' | 'partial' | 'blocked'; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const lastFetchedUrlRef = useRef<string>('');

  const loadPosts = useCallback(async () => {
    const res = await fetch('/api/faculty/posts');
    if (!res.ok) {
      throw new Error('Failed to load shared posts.');
    }
    return (await res.json()) as FacultyPostItem[];
  }, []);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loadPosts();
      setPosts(data);
      onCountChange?.(data.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shared posts.');
    } finally {
      setLoading(false);
    }
  }, [loadPosts, onCountChange]);

  useEffect(() => {
    let active = true;
    loadPosts()
      .then((data) => {
        if (!active) return;
        setPosts(data);
        setError(null);
        onCountChange?.(data.length);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load shared posts.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadPosts, onCountChange]);

  const showToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const runPreviewFetch = useCallback(async (targetUrl: string) => {
    const clean = sanitizeWebUrl(targetUrl, false);
    if (!clean) {
      setModalError('Enter a valid public URL starting with https:// or http://');
      return;
    }

    setFetchingPreview(true);
    setModalError(null);
    lastFetchedUrlRef.current = clean;

    try {
      const res = await fetch('/api/faculty/posts/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: clean }),
      });

      const data = (await res.json()) as PostPreviewResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not fetch link preview.');
      }

      setPostUrl(data.postUrl);
      setPlatform(data.platform);
      setSiteName(data.siteName);
      setPreviewTitle(data.previewTitle || '');
      setPreviewDescription(data.previewDescription || '');
      setPreviewImage(data.previewImage || '');
      setPreviewInfo({
        status: data.fetchStatus,
        message: data.statusMessage,
      });
    } catch (err) {
      setPreviewInfo({
        status: 'blocked',
        message: err instanceof Error ? err.message : 'Could not fetch preview automatically.',
      });
    } finally {
      setFetchingPreview(false);
    }
  }, []);

  const handlePostUrlChange = (value: string) => {
    setPostUrl(value);
    const clean = sanitizeWebUrl(value, false);
    if (clean) {
      const detected = detectPostPlatform(clean);
      setPlatform(detected.platform);
      setSiteName(detected.siteName);
    }
  };

  // Automatically fetch link preview cleanly when a new http(s) URL is pasted/typed
  useEffect(() => {
    if (!isModalOpen) return;
    const clean = sanitizeWebUrl(postUrl, false);
    if (!clean || clean === lastFetchedUrlRef.current) return;

    const timer = setTimeout(() => {
      runPreviewFetch(clean);
    }, 550);

    return () => clearTimeout(timer);
  }, [postUrl, isModalOpen, runPreviewFetch]);

  const openAddModal = () => {
    setEditingPost(null);
    setPostUrl('');
    setPlatform('LinkedIn');
    setSiteName('LinkedIn');
    setPreviewTitle('');
    setPreviewDescription('');
    setPreviewImage('');
    setCaption('');
    setIsVisible(true);
    setPreviewInfo(null);
    setModalError(null);
    lastFetchedUrlRef.current = '';
    setIsModalOpen(true);
  };

  const openEditModal = (post: FacultyPostItem) => {
    setEditingPost(post);
    setPostUrl(post.postUrl);
    setPlatform(post.platform);
    setSiteName(post.siteName || '');
    setPreviewTitle(post.previewTitle || '');
    setPreviewDescription(post.previewDescription || '');
    setPreviewImage(post.previewImage || '');
    setCaption(post.caption || '');
    setIsVisible(post.isVisible);
    setPreviewInfo(null);
    setModalError(null);
    lastFetchedUrlRef.current = post.postUrl;
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    const cleanUrl = sanitizeWebUrl(postUrl, false);
    if (!cleanUrl) {
      setModalError('Please enter a valid post link starting with https:// or http://.');
      return;
    }

    setSaving(true);
    try {
      const endpoint = editingPost ? `/api/faculty/posts/${editingPost.id}` : '/api/faculty/posts';
      const method = editingPost ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postUrl: cleanUrl,
          platform,
          siteName: siteName.trim() || null,
          previewTitle: previewTitle.trim() || null,
          previewDescription: previewDescription.trim() || null,
          previewImage: previewImage.trim() || null,
          caption: caption.trim() || null,
          isVisible,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save shared post.');
      }

      await fetchPosts();
      setIsModalOpen(false);
      showToast(editingPost ? 'Post updated on your public profile.' : 'Post link added to your public profile.');
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Failed to save shared post.');
    } finally {
      setSaving(false);
    }
  };

  const handleRefreshSavedPreview = async (post: FacultyPostItem) => {
    setRefreshingId(post.id);
    setError(null);
    try {
      const previewRes = await fetch('/api/faculty/posts/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: post.postUrl }),
      });
      const preview = (await previewRes.json()) as PostPreviewResult & { error?: string };
      if (!previewRes.ok) {
        throw new Error(preview.error || 'Failed to refresh preview.');
      }

      const patchRes = await fetch(`/api/faculty/posts/${post.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: preview.platform,
          siteName: preview.siteName,
          previewTitle: preview.previewTitle || post.previewTitle,
          previewDescription: preview.previewDescription || post.previewDescription,
          previewImage: preview.previewImage || post.previewImage,
        }),
      });
      if (!patchRes.ok) {
        throw new Error('Failed to save refreshed preview.');
      }

      await fetchPosts();
      showToast('Post preview metadata refreshed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh preview.');
    } finally {
      setRefreshingId(null);
    }
  };

  const handleToggleVisibility = async (post: FacultyPostItem) => {
    try {
      const res = await fetch(`/api/faculty/posts/${post.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVisible: !post.isVisible }),
      });
      if (res.ok) {
        await fetchPosts();
      }
    } catch (err) {
      console.error('Toggle visibility error:', err);
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= posts.length) return;

    const reordered = [...posts];
    [reordered[index], reordered[swapIndex]] = [reordered[swapIndex], reordered[index]];
    setPosts(reordered);

    try {
      await fetch('/api/faculty/posts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: reordered.map((p) => p.id) }),
      });
    } catch (err) {
      console.error('Reorder posts error:', err);
      await fetchPosts();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this shared post link from your profile?')) return;
    try {
      const res = await fetch(`/api/faculty/posts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchPosts();
        showToast('Shared post removed.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete shared post.');
    }
  };

  const filteredPosts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.postUrl.toLowerCase().includes(q) ||
        p.platform.toLowerCase().includes(q) ||
        (p.previewTitle || '').toLowerCase().includes(q) ||
        (p.previewDescription || '').toLowerCase().includes(q) ||
        (p.caption || '').toLowerCase().includes(q)
    );
  }, [posts, searchTerm]);

  const liveDraftPreview = {
    postUrl: sanitizeWebUrl(postUrl, false) || 'https://www.linkedin.com',
    platform: platform || 'External Post',
    siteName: siteName || platform || 'External Link',
    previewTitle: previewTitle.trim() || null,
    previewDescription: previewDescription.trim() || null,
    previewImage: sanitizeWebUrl(previewImage, false),
    caption: caption.trim() || null,
    createdAt: editingPost?.createdAt || new Date().toISOString(),
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold font-serif text-slate-900 flex items-center gap-2.5">
            <Share2 className="w-6 h-6 text-oxford" />
            <span>Shared Social &amp; External Posts</span>
            <Badge variant="outline" className="ml-1 font-mono text-xs border-oxford text-oxford">
              {posts.length} Posts
            </Badge>
          </h2>
          <p className="text-slate-600 text-sm mt-1">
            Paste a link from LinkedIn or another platform to display a live preview card with the direct post link on your public profile.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="icon"
            onClick={fetchPosts}
            className="h-10 w-10 text-slate-700 hover:text-slate-950"
            title="Refresh Shared Posts"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <Button
            variant="default"
            onClick={openAddModal}
            className="flex items-center gap-2 h-10 px-4 font-semibold rounded-xl shadow-xs transition-all text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Share Post Link</span>
          </Button>
        </div>
      </div>

      {/* Status Alerts */}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Search */}
      {posts.length > 0 && (
        <div className="relative max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            type="text"
            placeholder="Search shared posts by platform, title, or note..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 text-sm h-10 bg-white"
          />
        </div>
      )}

      {/* Posts Feed */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-oxford" />
          <span className="text-sm font-medium">Loading your shared posts...</span>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 space-y-3 shadow-xs">
          <Share2 className="w-10 h-10 mx-auto text-slate-400" />
          <p className="text-base font-semibold text-slate-800">
            {posts.length === 0 ? 'No shared post links yet.' : 'No shared posts matched your search.'}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {posts.length === 0
              ? 'Click "Share Post Link" and paste a LinkedIn, YouTube, X, or article URL to show it with a rich preview on your public profile.'
              : 'Try clearing or adjusting your search query.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredPosts.map((post, idx) => (
            <FacultyPostPreviewCard
              key={post.id}
              post={post}
              authorName={facultyName}
              authorImage={facultyImage}
              authorDesignation={facultyDesignation}
              badgeSlot={
                <Badge
                  variant="outline"
                  className={
                    post.isVisible
                      ? 'text-[10px] font-semibold bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'text-[10px] font-semibold bg-slate-100 text-slate-600 border-slate-200'
                  }
                >
                  {post.isVisible ? 'Visible' : 'Hidden'}
                </Badge>
              }
              actions={
                <div className="flex items-center gap-1">
                  {!searchTerm && (
                    <div className="inline-flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5 mr-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, 'up')}
                        className="p-1 text-slate-600 hover:text-slate-950 disabled:opacity-30"
                        title="Move Up"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === posts.length - 1}
                        onClick={() => handleMove(idx, 'down')}
                        className="p-1 text-slate-600 hover:text-slate-950 disabled:opacity-30"
                        title="Move Down"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRefreshSavedPreview(post)}
                    disabled={refreshingId === post.id}
                    className="p-1.5 text-slate-500 hover:text-oxford rounded-lg hover:bg-slate-100"
                    title="Re-fetch Link Preview"
                  >
                    <RefreshCw className={`w-4 h-4 ${refreshingId === post.id ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleVisibility(post)}
                    className="p-1.5 text-slate-500 hover:text-oxford rounded-lg hover:bg-slate-100"
                    title={post.isVisible ? 'Hide from Public Profile' : 'Show on Public Profile'}
                  >
                    {post.isVisible ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(post)}
                    className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
                    title="Edit Post"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(post.id)}
                    className="p-1.5 text-rose-600 hover:text-rose-700 rounded-lg hover:bg-rose-50"
                    title="Delete Post"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              }
            />
          ))}
        </div>
      )}

      {/* Share / Edit External Post Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="w-[95vw] sm:max-w-3xl max-h-[90vh] overflow-y-auto no-scrollbar bg-white border border-slate-200 p-6 sm:p-8 rounded-2xl shadow-xl font-sans text-slate-900">
          <DialogHeader className="border-b border-slate-100 pb-4">
            <DialogTitle className="text-xl font-bold font-serif text-slate-900 flex items-center gap-2">
              <Share2 className="w-5 h-5 text-oxford" />
              <span>{editingPost ? 'Edit Shared Post' : 'Share External Post Link'}</span>
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5 pt-2">
            {modalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            {/* Step 1: Paste Post URL */}
            <div className="space-y-2">
              <label htmlFor="faculty-post-url" className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Post Link (LinkedIn, X, YouTube, Article, etc.)
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Link2 className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="faculty-post-url"
                    type="url"
                    required
                    value={postUrl}
                    onChange={(e) => handlePostUrlChange(e.target.value)}
                    placeholder="https://www.linkedin.com/posts/..."
                    className="pl-10 h-10 text-sm"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={fetchingPreview || !postUrl.trim()}
                  onClick={() => runPreviewFetch(postUrl)}
                  className="h-10 px-4 rounded-xl text-xs font-semibold shrink-0 flex items-center gap-1.5"
                >
                  {fetchingPreview ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-oxford" />
                  )}
                  <span>{fetchingPreview ? 'Fetching...' : 'Fetch Preview'}</span>
                </Button>
              </div>
              {previewInfo && (
                <p
                  className={`text-xs px-3 py-2 rounded-lg border ${
                    previewInfo.status === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  {previewInfo.message}
                </p>
              )}
            </div>

            {/* Optional Personal Note */}
            <div className="space-y-1.5">
              <label htmlFor="faculty-post-caption" className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Your Note / Context (Optional)
              </label>
              <textarea
                id="faculty-post-caption"
                rows={2}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write a short note to show above this post link (optional)..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-oxford/20 focus:border-oxford resize-none"
              />
            </div>

            {/* Live Public Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Live Public Profile Preview
                </span>
                <span className="text-[11px] text-slate-500">Shown directly on your profile&apos;s Posts tab</span>
              </div>
              <div className="p-3 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <FacultyPostPreviewCard
                  post={liveDraftPreview}
                  authorName={facultyName}
                  authorImage={facultyImage}
                  authorDesignation={facultyDesignation}
                />
              </div>
            </div>

            {/* Optional Editable Fallback Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="faculty-post-title" className="block text-xs font-semibold text-slate-700">
                  Preview Headline <span className="text-slate-400 font-normal">(auto-filled when available; editable fallback)</span>
                </label>
                <Input
                  id="faculty-post-title"
                  value={previewTitle}
                  onChange={(e) => setPreviewTitle(e.target.value)}
                  placeholder="Optional headline if source platform restricts preview tags"
                  className="h-10 text-sm"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="faculty-post-desc" className="block text-xs font-semibold text-slate-700">
                  Preview Snippet <span className="text-slate-400 font-normal">(optional summary fallback)</span>
                </label>
                <textarea
                  id="faculty-post-desc"
                  rows={2}
                  value={previewDescription}
                  onChange={(e) => setPreviewDescription(e.target.value)}
                  placeholder="Optional short excerpt shown inside the link preview card..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-oxford/20 focus:border-oxford resize-none"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="faculty-post-image" className="block text-xs font-semibold text-slate-700">
                  Preview Image URL <span className="text-slate-400 font-normal">(auto-extracted when available; optional fallback)</span>
                </label>
                <Input
                  id="faculty-post-image"
                  type="url"
                  value={previewImage}
                  onChange={(e) => setPreviewImage(e.target.value)}
                  placeholder="https://..."
                  className="h-10 text-sm"
                />
              </div>
            </div>

            {/* Visibility & Save */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100 pt-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                  className="rounded border-slate-300 text-oxford focus:ring-oxford"
                />
                <span>Show on public faculty profile</span>
              </label>

              <div className="flex items-center justify-end gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                  className="h-10 px-4 rounded-xl text-sm"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={saving || !postUrl.trim()}
                  className="h-10 px-5 rounded-xl text-sm font-semibold"
                >
                  {saving ? 'Saving...' : editingPost ? 'Save Changes' : 'Share to Profile'}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

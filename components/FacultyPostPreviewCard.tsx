'use client';

import React, { useState } from 'react';
import { ExternalLink, Globe, Share2, Video } from 'lucide-react';
import { getUrlHostname, type FacultyPostItem } from '@/lib/faculty-posts';
import { sanitizeWebUrl } from '@/lib/url-security';

export interface FacultyPostPreviewProps {
  post: Pick<
    FacultyPostItem,
    'postUrl' | 'platform' | 'siteName' | 'previewTitle' | 'previewDescription' | 'previewImage' | 'caption'
  > & {
    createdAt?: string | null;
  };
  authorName?: string;
  authorImage?: string | null;
  authorDesignation?: string;
  actions?: React.ReactNode;
  badgeSlot?: React.ReactNode;
}

function PlatformIcon({ platform }: { platform: string }) {
  const lower = platform.toLowerCase();
  if (lower.includes('linkedin')) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className="w-3.5 h-3.5 shrink-0"
      >
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
      </svg>
    );
  }
  if (lower.includes('youtube')) {
    return <Video className="w-3.5 h-3.5 shrink-0" />;
  }
  if (lower.includes('twitter') || lower === 'x (twitter)') {
    return <Share2 className="w-3.5 h-3.5 shrink-0" />;
  }
  return <Globe className="w-3.5 h-3.5 shrink-0" />;
}

export default function FacultyPostPreviewCard({
  post,
  authorName,
  authorImage,
  authorDesignation,
  actions,
  badgeSlot,
}: FacultyPostPreviewProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const safePostUrl = sanitizeWebUrl(post.postUrl, false) || '#';
  const safePreviewImage = post.previewImage ? sanitizeWebUrl(post.previewImage, false) : null;
  const safeAuthorImage = authorImage ? sanitizeWebUrl(authorImage) : null;
  const showImage = Boolean(safePreviewImage && failedImageUrl !== safePreviewImage);
  const hostname = getUrlHostname(safePostUrl);
  const displaySite = post.siteName || hostname || post.platform || 'External Link';
  const displayTitle =
    post.previewTitle?.trim() ||
    (post.platform === 'LinkedIn' ? 'Shared LinkedIn Post' : `Post shared from ${displaySite}`);

  const formattedDate = post.createdAt
    ? new Date(post.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : null;

  return (
    <article className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4 font-sans transition-colors hover:border-slate-300">
      <div className="space-y-3.5">
        {/* Top author / platform header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {safeAuthorImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={safeAuthorImage}
                alt={authorName || 'Faculty'}
                className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0 bg-slate-100"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-oxford/10 text-oxford border border-oxford/15 flex items-center justify-center shrink-0">
                <PlatformIcon platform={post.platform} />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-slate-900 truncate">
                  {authorName || post.platform}
                </span>
                {badgeSlot}
              </div>
              <p className="text-xs text-slate-500 truncate">
                {[authorDesignation, formattedDate].filter(Boolean).join(' • ') || displaySite}
              </p>
            </div>
          </div>

          {actions && <div className="flex items-center gap-1 shrink-0">{actions}</div>}
        </div>

        {/* Optional faculty note/caption */}
        {post.caption && (
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {post.caption}
          </p>
        )}

        {/* Clickable rich external post preview card */}
        <a
          href={safePostUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block group rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-oxford/40 overflow-hidden transition-all"
        >
          {showImage && safePreviewImage && (
            <div className="w-full h-48 bg-slate-100 border-b border-slate-200 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={safePreviewImage}
                alt={displayTitle}
                referrerPolicy="no-referrer"
                onError={() => setFailedImageUrl(safePreviewImage)}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
          )}

          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-oxford bg-oxford/8 border border-oxford/15 px-2.5 py-0.5 rounded-full">
                <PlatformIcon platform={post.platform} />
                <span>{post.platform}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500 group-hover:text-oxford font-medium transition-colors">
                <span>View original</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </span>
            </div>

            <h4 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-oxford leading-snug line-clamp-2 transition-colors">
              {displayTitle}
            </h4>

            {post.previewDescription && (
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                {post.previewDescription}
              </p>
            )}

            <p className="text-[11px] text-slate-400 font-mono truncate pt-0.5">
              {hostname || safePostUrl}
            </p>
          </div>
        </a>
      </div>
    </article>
  );
}

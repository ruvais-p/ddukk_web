export interface FacultyPostItem {
  id: string;
  postUrl: string;
  platform: string;
  siteName: string | null;
  previewTitle: string | null;
  previewDescription: string | null;
  previewImage: string | null;
  caption: string | null;
  isVisible: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PostPreviewResult {
  postUrl: string;
  platform: string;
  siteName: string;
  previewTitle: string | null;
  previewDescription: string | null;
  previewImage: string | null;
  fetchStatus: 'ok' | 'partial' | 'blocked';
  statusMessage: string;
}

export function getUrlHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return '';
  }
}

export function detectPostPlatform(rawUrl: string): { platform: string; siteName: string } {
  const host = getUrlHostname(rawUrl);
  if (!host) {
    return { platform: 'External Post', siteName: 'External Link' };
  }

  if (host === 'lnkd.in' || host.endsWith('linkedin.com')) {
    return { platform: 'LinkedIn', siteName: 'LinkedIn' };
  }
  if (host === 'x.com' || host.endsWith('.x.com') || host === 'twitter.com' || host.endsWith('.twitter.com')) {
    return { platform: 'X (Twitter)', siteName: 'X' };
  }
  if (host === 'youtu.be' || host.endsWith('youtube.com')) {
    return { platform: 'YouTube', siteName: 'YouTube' };
  }
  if (host === 'medium.com' || host.endsWith('.medium.com')) {
    return { platform: 'Medium', siteName: 'Medium' };
  }
  if (host === 'substack.com' || host.endsWith('.substack.com')) {
    return { platform: 'Substack', siteName: 'Substack' };
  }
  if (host === 'researchgate.net' || host.endsWith('.researchgate.net')) {
    return { platform: 'ResearchGate', siteName: 'ResearchGate' };
  }
  if (host === 'scholar.google.com' || host.startsWith('scholar.google.')) {
    return { platform: 'Google Scholar', siteName: 'Google Scholar' };
  }
  if (host === 'instagram.com' || host.endsWith('.instagram.com')) {
    return { platform: 'Instagram', siteName: 'Instagram' };
  }
  if (host === 'github.com' || host.endsWith('.github.com')) {
    return { platform: 'GitHub', siteName: 'GitHub' };
  }

  return { platform: 'External Post', siteName: host };
}

export function isMediaUrlSafe(url: string): boolean {
  try {
    // Root-relative media resolves on this app's origin; reject protocol-relative URLs.
    if (url.startsWith('/') && !url.startsWith('//')) return true;
    const parsed = new URL(url);
    return parsed.protocol.toLowerCase() === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeMediaUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (!isMediaUrlSafe(trimmed)) return '';
  return trimmed;
}

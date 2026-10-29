import type { MediaResource } from '../lib/media/types';

export const mediaCatalog: MediaResource[] = [
  {
    id: 'pain-reflects-emotions',
    type: 'video',
    title: 'Pain Reflects Emotions',
    description: 'A brief overview of how emotional states can manifest as physical tension patterns.',
    url: 'https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev/video/invisible-one/Pain_Reflects_Emotions.mp4',
    sourceLabel: 'R2 Development',
    isPremium: false,
  },
];

/**
 * DEVELOPMENT-ONLY media fixture swap.
 *
 * `?mediaFixture=local` serves audio/video from a repo-local asset instead of the
 * remote R2 URL, so the player's progress behaviour can be verified in a browser
 * without depending on a third-party host being reachable. Inert in production.
 */
/**
 * The fixture is a real, long-form, repo-local narrated teaching file
 * (`public/audio/patterns/…`, ~6.5 minutes). It is deliberately long: the
 * progress rules are duration-sensitive (a 15-second completion tail means any
 * position in a ten-second clip counts as complete), so a short clip cannot
 * exercise unfinished media honestly.
 */
const LOCAL_FIXTURE: { url: string; type: 'audio' } = {
  url: '/audio/patterns/Why-unwept-grief-causes-back-pai.mp3',
  type: 'audio',
};

function devFixture(): { url: string; type: 'audio' } | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('mediaFixture') === 'local'
    ? LOCAL_FIXTURE
    : null;
}

export function getMediaById(id: string): MediaResource | undefined {
  const found = mediaCatalog.find(item => item.id === id);
  if (!found) return undefined;
  const fixture = devFixture();
  if (!fixture) return found;
  if (found.type !== 'video' && found.type !== 'audio') return found;
  return { ...found, url: fixture.url, type: fixture.type } as MediaResource;
}

export function getMediaByEntity(
  entityType: string,
  entityId: string
): MediaResource[] {
  return mediaCatalog.filter(
    item => item.relatedEntityType === entityType && item.relatedEntityId === entityId
  );
}

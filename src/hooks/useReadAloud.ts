// Browser Read aloud — prototype.
//
// Uses the Web Speech API (speechSynthesis) only. No network, no audio files,
// no stored audio, nothing sent anywhere. Where the browser has no
// speechSynthesis, `supported` is false and the button renders nothing — the
// page never offers a control that cannot work.
//
// One utterance at a time: starting a new key cancels the previous one, and
// unmounting stops playback so a reader navigating away is never talked over.

import { useCallback, useEffect, useRef, useState } from 'react';
import { CHAPTER_FILM_PAUSE_EVENT } from '../satire/ChapterFilm';

export interface ReadAloudState {
  supported: boolean;
  /** Key of the utterance currently being read, or null. */
  speakingKey: string | null;
  speak: (key: string, text: string) => void;
  stop: () => void;
}

const MAX_CHARS = 12_000;

function speechSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
}

export function useReadAloud(): ReadAloudState {
  const [supported] = useState<boolean>(() => speechSupported());
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = useCallback(() => {
    if (!speechSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* a browser refusing cancel must not break the page */
    }
    utteranceRef.current = null;
    setSpeakingKey(null);
  }, []);

  const speak = useCallback(
    (key: string, text: string) => {
      if (!speechSupported()) return;
      const body = text.trim().slice(0, MAX_CHARS);
      if (!body) return;
      try {
        window.speechSynthesis.cancel();
        // A new utterance pauses every mounted video first, so the two
        // soundtracks can never overlap.
        window.dispatchEvent(new CustomEvent(CHAPTER_FILM_PAUSE_EVENT, { detail: null }));
        const utterance = new window.SpeechSynthesisUtterance(body);
        utterance.onend = () => setSpeakingKey(null);
        utterance.onerror = () => setSpeakingKey(null);
        utteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
        setSpeakingKey(key);
      } catch {
        setSpeakingKey(null);
      }
    },
    [],
  );

  useEffect(() => () => {
    if (!speechSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }, []);

  return { supported, speakingKey, speak, stop };
}

/** Flatten one guide chapter into plain text for reading aloud. */
export function guideChapterText(
  guide: { title: string; sections: { id: string; heading: string; level?: 2 | 3; paragraphs?: string[]; bullets?: string[] }[] },
  sectionId: string,
): string {
  const index = guide.sections.findIndex((section) => section.id === sectionId);
  if (index === -1) return '';
  const section = guide.sections[index];
  const parts: string[] = [`${guide.title}. ${section.heading}.`];
  for (const paragraph of section.paragraphs ?? []) parts.push(paragraph);
  if (section.paragraphs === undefined && section.bullets?.length) {
    parts.push(section.bullets.join('. '));
  }
  // Sub-headings that belong to this chapter (level 3) are spoken with it.
  for (let i = index + 1; i < guide.sections.length; i += 1) {
    const next = guide.sections[i];
    if ((next.level ?? 2) <= 2) break;
    parts.push(next.heading);
    for (const paragraph of next.paragraphs ?? []) parts.push(paragraph);
  }
  return parts.filter((part) => part.trim().length > 0).join('\n\n');
}

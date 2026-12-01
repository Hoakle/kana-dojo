/**
 * Looks up whether a kana string (e.g. "かさ", "テレビ") is a real word in the
 * JLPT vocabulary data, so kana drills can show its meaning.
 *
 * Reads the public /data-vocab/*.json files directly (static assets shared by
 * the app) instead of the Vocabulary feature's internal service.
 */

export interface KanaWordMatch {
  /** Usual written form (kanji when there is one, otherwise the kana). */
  word: string;
  meanings: string[];
  /** JLPT level index: 0 = N5 (most common) ... 4 = N1. */
  levelIndex: number;
}

/** Single kana match many rare words; only keep common ones (N5/N4). */
const MAX_LEVEL_FOR_SINGLE_KANA = 1;

interface RawVocabEntry {
  kana: string;
  kanji: string;
  waller_definition: string;
}

const LEVELS = ['n5', 'n4', 'n3', 'n2', 'n1'] as const;

let indexPromise: Promise<Map<string, KanaWordMatch>> | null = null;

const splitMeanings = (definition: string): string[] =>
  definition
    .split(/[;,]/)
    .map(piece => piece.trim())
    .filter(Boolean);

async function buildIndex(): Promise<Map<string, KanaWordMatch>> {
  const index = new Map<string, KanaWordMatch>();
  const levels = await Promise.all(
    LEVELS.map(level =>
      fetch(`/data-vocab/${level}.json`)
        .then(res => (res.ok ? (res.json() as Promise<RawVocabEntry[]>) : []))
        .catch(() => [] as RawVocabEntry[]),
    ),
  );
  // Easiest level first: the first match wins.
  levels.forEach((entries, levelIndex) => {
    for (const entry of entries) {
      const kana = entry.kana?.trim();
      if (!kana || index.has(kana)) continue;
      const meanings = splitMeanings(entry.waller_definition ?? '');
      if (meanings.length === 0) continue;
      index.set(kana, {
        word: entry.kanji?.trim() || kana,
        meanings,
        levelIndex,
      });
    }
  });
  return index;
}

export async function lookupKanaWord(
  kana: string,
): Promise<KanaWordMatch | null> {
  if (!kana) return null;
  if (!indexPromise) {
    indexPromise = buildIndex().catch(error => {
      indexPromise = null;
      throw error;
    });
  }
  const index = await indexPromise;
  const match = index.get(kana) ?? null;
  if (match && [...kana].length === 1) {
    return match.levelIndex <= MAX_LEVEL_FOR_SINGLE_KANA ? match : null;
  }
  return match;
}

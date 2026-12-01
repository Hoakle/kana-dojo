import { describe, expect, it, vi } from 'vitest';
import { lookupKanaWord } from './kanaWordLookup';

const data: Record<string, unknown[]> = {
  n5: [
    { kana: 'かさ', kanji: '傘', waller_definition: 'umbrella' },
    { kana: 'き', kanji: '木', waller_definition: 'tree, wood' },
    { kana: 'テレビ', kanji: '', waller_definition: 'television' },
  ],
  n4: [{ kana: 'かさ', kanji: '笠', waller_definition: 'bamboo hat' }],
  n3: [{ kana: 'か', kanji: '可', waller_definition: 'passable' }],
  n2: [],
  n1: [],
};

vi.stubGlobal(
  'fetch',
  vi.fn(async (url: string) => {
    const level = url.match(/(n\d)\.json$/)?.[1] ?? '';
    return { ok: true, json: async () => data[level] ?? [] };
  }),
);

describe('lookupKanaWord', () => {
  it('finds a word and keeps the most common level', async () => {
    expect(await lookupKanaWord('かさ')).toMatchObject({
      word: '傘',
      meanings: ['umbrella'],
    });
  });

  it('uses the kana as the word when there is no kanji', async () => {
    expect(await lookupKanaWord('テレビ')).toMatchObject({
      word: 'テレビ',
      meanings: ['television'],
    });
  });

  it('keeps common single-kana words only', async () => {
    expect(await lookupKanaWord('き')).toMatchObject({ word: '木' });
    expect(await lookupKanaWord('か')).toBeNull();
  });

  it('returns null for random kana', async () => {
    expect(await lookupKanaWord('ぬほ')).toBeNull();
  });
});

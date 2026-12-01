'use client';

import { useEffect, useState } from 'react';
import { toRomaji } from 'wanakana';
import SSRAudioButton from '@/shared/ui-composite/audio/SSRAudioButton';
import {
  lookupKanaWord,
  type KanaWordMatch,
} from '@/features/Kana/lib/kanaWordLookup';

interface KanaWordInsightProps {
  /** The kana of the current question (prompt or expected answer). */
  kana: string;
  /** Only shown once the answer has been checked, to avoid giving it away. */
  revealed: boolean;
}

/**
 * After a kana drill answer: pronunciation button, and the meaning when the
 * kana sequence happens to be a real word (e.g. かさ → umbrella, 傘).
 */
const KanaWordInsight = ({ kana, revealed }: KanaWordInsightProps) => {
  const [match, setMatch] = useState<{
    kana: string;
    word: KanaWordMatch | null;
  } | null>(null);

  useEffect(() => {
    if (!revealed || !kana) return;
    let cancelled = false;
    lookupKanaWord(kana)
      .then(word => {
        if (!cancelled) setMatch({ kana, word });
      })
      .catch(() => {
        if (!cancelled) setMatch({ kana, word: null });
      });
    return () => {
      cancelled = true;
    };
  }, [kana, revealed]);

  if (!revealed || !kana) return null;

  const word = match?.kana === kana ? match.word : null;

  return (
    <div className='flex min-h-10 flex-col items-center gap-1 text-center'>
      <div className='flex flex-row items-center gap-2 text-(--secondary-color)'>
        <SSRAudioButton
          text={kana}
          variant='icon-only'
          size='sm'
          className='bg-(--card-color) text-(--secondary-color)'
        />
        <span className='text-lg' translate='no'>
          {toRomaji(kana)}
        </span>
      </div>
      {word && (
        <p className='max-w-xs text-base text-(--main-color) sm:max-w-md'>
          {word.word !== kana && (
            <span className='mr-2 text-xl' lang='ja' translate='no'>
              {word.word}
            </span>
          )}
          {word.meanings.slice(0, 3).join(', ')}
        </p>
      )}
    </div>
  );
};

export default KanaWordInsight;

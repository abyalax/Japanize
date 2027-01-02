import { makeCard } from '@japanize/core';
import type { WebStringKey } from '@japanize/i18n';
import { useState } from 'react';
import { useRepositories } from '@/data/context';
import { CardError, type CardErrorCode, type CardRecord, type NewCard } from '@/data/types';
import { useT } from '@/lib/i18n';

const CARD_ERROR_KEYS: Record<CardErrorCode, WebStringKey> = {
  'not-found': 'cardNotFound',
  'lesson-file': 'cardLessonFileWord',
  duplicate: 'cardDuplicate',
};

export interface WordFormOptions {
  /** undefined = kata baru */
  record: CardRecord | undefined;
  defaultLesson: number;
  /** dipanggil setelah data tersimpan, dengan pesan untuk pengguna */
  onDone: (message: string, lesson: number) => void;
}

export function useWordForm({ record, defaultLesson, onDone }: WordFormOptions) {
  const load = useRepositories();
  const t = useT();
  const [ja, setJa] = useState(record?.card.ja ?? '');
  const [idn, setIdn] = useState(record?.card.idn ?? '');
  const [lesson, setLesson] = useState(String(record?.card.lesson ?? defaultLesson));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const number = /^[1-9]\d*$/.test(lesson.trim()) ? Number(lesson.trim()) : null;
  const valid = ja.trim() !== '' && idn.trim() !== '' && number !== null;

  const run = async (work: () => Promise<{ message: string; lesson: number }>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const done = await work();
      onDone(done.message, done.lesson);
    } catch (cause) {
      console.error(cause);
      setError(cause instanceof CardError ? t(CARD_ERROR_KEYS[cause.code], cause.params) : t('wordSaveErr'));
      setBusy(false);
    }
  };

  const save = () => {
    if (!valid || number === null) return;
    void run(async () => {
      const { index: _, ...card }: NewCard & { index: number } = makeCard(number, 0, ja, idn);
      const { vocabulary } = await load();
      if (record) await vocabulary.updateCard(record.card.lesson, record.card.index, card);
      else await vocabulary.addCard(card);
      return { message: record ? t('savedWord', { ja: card.ja }) : t('addedWord', { ja: card.ja }), lesson: number };
    });
  };

  const remove = () => {
    if (!record) return;
    void run(async () => {
      const { vocabulary } = await load();
      const removed = await vocabulary.deleteCard(record.card.lesson, record.card.index);
      return { message: t('deletedWord', { ja: removed.ja }), lesson: removed.lesson };
    });
  };

  return { ja, setJa, idn, setIdn, lesson, setLesson, error, busy, valid, save, remove };
}

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DataError, deckFromCsv } from '../src/index.js';

const source = { root: 'test', csvFile: 'kosakata.csv' };

describe('parser kosakata.csv (baca kolom berdasarkan nama header)', () => {
  it('membaca file lama 7 kolom tanpa arti_en', () => {
    const csv = 'id,word,category,subcategory,arti,lesson,notes\nv1,わたし,pronoun,,saya,1,\n';
    const [card] = deckFromCsv(csv, source).lessons.get(1) ?? [];
    assert.equal(card.ja, 'わたし');
    assert.equal(card.idn, 'saya');
    assert.equal(card.en, undefined);
    assert.equal(card.enVariants, undefined);
  });

  it('membaca file 11 kolom lama (verb_group dst.)', () => {
    const csv =
      'id,word,category,subcategory,arti,lesson,notes,verb_group,dictionary_form,time_type,require_ni\n' +
      'v5,たべる,verb,,makan,6,,2,食べる,,\n';
    const [card] = deckFromCsv(csv, source).lessons.get(6) ?? [];
    assert.equal(card.idn, 'makan');
  });

  it('urutan kolom boleh berbeda dari urutan standar', () => {
    const csv = 'lesson,arti,word,id\n2,anda,あなた,v2\n';
    const [card] = deckFromCsv(csv, source).lessons.get(2) ?? [];
    assert.equal(card.ja, 'あなた');
    assert.equal(card.idn, 'anda');
  });

  it('kolom arti_en dibaca ke en dan enVariants', () => {
    const csv = 'id,word,arti,lesson,notes,arti_en\nv1,わたし,saya,1,,"I, me"\nv2,あなた,anda,1,,\n';
    const [first, second] = deckFromCsv(csv, source).lessons.get(1) ?? [];
    assert.equal(first.en, 'I, me');
    assert.deepEqual([...(first.enVariants ?? [])], ['i', 'me']);
    assert.equal(second.en, undefined, 'sel kosong tidak menghasilkan field en');
  });

  it('header tanpa kolom wajib ditolak dengan pesan yang jelas', () => {
    assert.throws(
      () => deckFromCsv('id,word,lesson\nv1,わたし,1\n', source),
      (err: unknown) => {
        assert.ok(err instanceof DataError);
        assert.match((err as Error).message, /kolom 'arti' tidak ada/);
        return true;
      },
    );
  });
});

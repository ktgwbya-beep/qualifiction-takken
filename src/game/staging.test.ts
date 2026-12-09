import { describe, expect, it } from 'vitest';
import { characterOfSpeaker, sceneOf, splitSpeaker } from './staging';
import type { DialogueStep, QuestionStep } from './types';

const talk: DialogueStep = {
  type: 'dialogue',
  id: 't',
  phase: '導入',
  lines: [
    { speaker: '社長', text: 'a', character: 'president', expression: 'smile' },
    { speaker: '主人公', text: 'b', character: 'hero' },
    { speaker: '電話', text: 'c', offscreen: true },
    { speaker: '社長', text: 'd', character: 'president', expression: 'troubled', background: 'town' },
  ],
};

describe('sceneOf（場面の演出）', () => {
  it('会話：それまでに出た人を登場順に並べ、話している人だけ明るくする', () => {
    const s = sceneOf(talk, 1);
    expect(s.characters).toEqual([
      { id: 'president', expression: 'smile', active: false },
      { id: 'hero', expression: 'normal', active: true },
    ]);
    expect(s.background).toBe('office');
    expect(s.bgm).toBe('bright');
  });

  it('姿の見えない話者のときは誰も明るくしない。行の背景指定と最新の表情を使う', () => {
    expect(sceneOf(talk, 2).characters.every((c) => !c.active)).toBe(true);
    const s = sceneOf(talk, 3);
    expect(s.background).toBe('town');
    expect(s.characters[0]).toEqual({ id: 'president', expression: 'troubled', active: true });
  });

  it('会話以外：場面の指定 → 調べている場所の指定 → 反応の表情の順で上書きする', () => {
    const q: QuestionStep = { type: 'question', id: 'q', phase: '解決', questionId: 'x', character: 'yamada' };
    expect(sceneOf(q).characters).toEqual([{ id: 'yamada', expression: 'normal', active: true }]);
    expect(sceneOf(q).background).toBe('room');
    expect(sceneOf(q).bgm).toBe('tense');
    const s = sceneOf(q, 0, { background: 'cityhall', character: 'fumi' }, 'smile');
    expect(s.background).toBe('cityhall');
    expect(s.characters[0]).toEqual({ id: 'fumi', expression: 'smile', active: true });
  });

  it('会話以外で指定がなければ先輩が立つ', () => {
    const q: QuestionStep = { type: 'question', id: 'q', phase: '導入', questionId: 'x' };
    expect(sceneOf(q).characters[0].id).toBe('azusa');
  });
});

describe('splitSpeaker / characterOfSpeaker', () => {
  it('「話者：本文」を分け、話者から立ち絵を引く', () => {
    expect(splitSpeaker('山田夫妻：娘の近くに越すんです。')).toEqual({ speaker: '山田夫妻', text: '娘の近くに越すんです。' });
    expect(splitSpeaker('市役所の窓口で確認した。')).toEqual({ text: '市役所の窓口で確認した。' });
    expect(characterOfSpeaker('三島先輩')).toBe('azusa');
    expect(characterOfSpeaker('大林社長')).toBe('president');
    expect(characterOfSpeaker('電話の声')).toBeUndefined();
  });
});

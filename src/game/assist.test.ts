import { describe, expect, it } from 'vitest';
import chapter01 from '../data/chapter01.json';
import {
  autoDelayMs,
  buildGlossary,
  chapterStatus,
  isRead,
  markRead,
  parseFlag,
  parseReadMap,
  parseTextSize,
  readLog,
  recapOf,
  RECAP_LINES,
} from './assist';
import { collectEvidence, createEmptySave, MASTERY_THRESHOLD } from './engine';
import type { Chapter, DialogueStep } from './types';

const ch = chapter01 as unknown as Chapter;
const dialogueIndexes = ch.steps.map((s, i) => (s.type === 'dialogue' ? i : -1)).filter((i) => i >= 0);
const secondDialogue = dialogueIndexes[1];
const firstLines = (ch.steps[dialogueIndexes[0]] as DialogueStep).lines;

describe('会話ログ', () => {
  it('最初の会話の途中なら、読んだ行までを出す', () => {
    const log = readLog(ch, dialogueIndexes[0], 1);
    expect(log).toEqual(firstLines.slice(0, 2));
  });

  it('終わった会話ステップは全部の行を出し、まだのステップは出さない', () => {
    const log = readLog(ch, secondDialogue, -1);
    const expected = ch.steps
      .slice(0, secondDialogue)
      .flatMap((s) => (s.type === 'dialogue' ? s.lines : []));
    expect(log).toEqual(expected);
    expect(log.length).toBeGreaterThan(0);
  });
});

describe('これまでのあらすじ', () => {
  const evidence = collectEvidence(ch);

  it('始めていない章とクリアした章には出さない', () => {
    expect(recapOf(ch, createEmptySave(ch.id), evidence)).toBeNull();
    expect(recapOf(ch, { ...createEmptySave(ch.id), stepIndex: 3, cleared: true }, evidence)).toBeNull();
  });

  it('途中の章では、今のフェーズ・集めた証拠・直前の会話を出す', () => {
    const e = evidence[0];
    const save = { ...createEmptySave(ch.id), stepIndex: secondDialogue, evidenceIds: [e.id] };
    const recap = recapOf(ch, save, evidence)!;
    expect(recap.phase).toBe(ch.steps[secondDialogue].phase);
    expect(recap.evidence).toEqual([e]);
    expect(recap.lastLines).toEqual(readLog(ch, secondDialogue, -1).slice(-RECAP_LINES));
  });
});

describe('章の進み具合', () => {
  const base = createEmptySave(ch.id);
  it('未着手・途中・クリア・習得を見分ける', () => {
    expect(chapterStatus(base)).toBe('new');
    expect(chapterStatus({ ...base, stepIndex: 2 })).toBe('playing');
    expect(chapterStatus({ ...base, cleared: true, confirmationCorrect: 0 })).toBe('cleared');
    expect(chapterStatus({ ...base, cleared: true, confirmationCorrect: MASTERY_THRESHOLD })).toBe('mastered');
  });
});

describe('用語手帳', () => {
  it('クリアした章だけ用語が載る', () => {
    const cleared = buildGlossary([ch], () => ({ ...createEmptySave(ch.id), cleared: true }));
    expect(cleared[0].unlocked).toBe(true);
    expect(cleared[0].terms).toEqual(ch.terms);
    const notYet = buildGlossary([ch], () => createEmptySave(ch.id));
    expect(notYet[0].unlocked).toBe(false);
    expect(notYet[0].terms).toEqual([]);
  });
});

describe('文字サイズ', () => {
  it('知らない値は「中」にする', () => {
    expect(parseTextSize('large')).toBe('large');
    expect(parseTextSize(null)).toBe('medium');
    expect(parseTextSize('huge')).toBe('medium');
  });
});

describe('既読・オート送り・設定', () => {
  it('最後まで読んだ会話ステップを章ごとに覚える', () => {
    let read = markRead({}, 'ch01', 's1');
    read = markRead(read, 'ch01', 's1');
    expect(read).toEqual({ ch01: ['s1'] });
    expect(isRead(read, 'ch01', 's1')).toBe(true);
    expect(isRead(read, 'ch02', 's1')).toBe(false);
  });

  it('壊れた既読データは空として読む', () => {
    expect(parseReadMap('{"ch01":["a",3]}')).toEqual({ ch01: ['a'] });
    expect(parseReadMap('[1]')).toEqual({});
    expect(parseReadMap('xx')).toEqual({});
    expect(parseReadMap(null)).toEqual({});
  });

  it('オート送りは長い台詞ほど長く待ち、上限がある', () => {
    expect(autoDelayMs('あ')).toBeLessThan(autoDelayMs('あ'.repeat(40)));
    expect(autoDelayMs('あ'.repeat(1000))).toBe(6000);
  });

  it('オン・オフの設定', () => {
    expect(parseFlag('on', false)).toBe(true);
    expect(parseFlag('off', true)).toBe(false);
    expect(parseFlag(null, true)).toBe(true);
  });
});

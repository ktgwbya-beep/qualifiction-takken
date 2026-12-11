import { describe, expect, it } from 'vitest';
import chapter01 from '../data/chapter01.json';
import chapters from '../data/chapters.json';
import type { Chapter, ChapterSummary } from './types';
import { validateChapter } from './validateChapter';
import { bank } from './questionData';

const map = chapters as ChapterSummary[];
const base = () => structuredClone(chapter01) as unknown as Chapter;

// 検証そのものが正しく働くかを、わざと壊したデータで確かめる
describe('validateChapter（検証ロジック）', () => {
  it('第1章はエラーなし', () => {
    expect(validateChapter(base(), map).errors).toEqual([]);
  });

  it('フェーズが欠けているとエラー', () => {
    const c = base();
    c.steps = c.steps.filter((s) => s.phase !== '解決');
    expect(validateChapter(c, map).errors.join('\n')).toContain('フェーズ「解決」');
  });

  it('フェーズの逆戻りはエラー', () => {
    const c = base();
    // 聞き取りの場面を先頭に移し、導入より前に置く
    const hearingAt = c.steps.findIndex((s) => s.phase === '聞き取り');
    const [hearing] = c.steps.splice(hearingAt, 1);
    c.steps.unshift(hearing);
    expect(validateChapter(c, map).errors.join('\n')).toContain('逆戻り');
  });

  it('ステップIDと証拠IDの重複はエラー', () => {
    const c = base();
    c.steps[1].id = c.steps[0].id;
    const ex = c.steps.find((s) => s.type === 'explore');
    if (ex?.type === 'explore' && ex.spots[1].evidence && ex.spots[0].evidence) {
      ex.spots[1].evidence.id = ex.spots[0].evidence.id;
    }
    const errors = validateChapter(c, map).errors.join('\n');
    expect(errors).toContain('ステップID');
    expect(errors).toContain('証拠ID');
  });

  it('問題データにない questionId は参照切れエラー', () => {
    const c = base();
    const q = c.steps.find((s) => s.type === 'question');
    if (q?.type !== 'question') throw new Error('question がない');
    q.questionId = 'takken-gyoho-nai-999';
    expect(validateChapter(c, map).errors.join('\n')).toContain('参照切れ');
  });

  it('監修済みの章が未監修の問題を使うとエラー', () => {
    const c = base();
    c.reviewed = true;
    // 問題データ側を未監修に戻した写しで確かめる
    const draftBank = new Map([...bank].map(([id, q]) => [id, { ...q, review: { ...q.review, reviewed: false } }]));
    expect(validateChapter(c, map, draftBank).errors.join('\n')).toContain('未監修の問題');
  });

  it('prompt が空文字ならエラー', () => {
    const c = base();
    const q = c.steps.find((s) => s.type === 'question');
    if (q?.type !== 'question') throw new Error('question がない');
    q.prompt = '';
    expect(validateChapter(c, map).errors.join('\n')).toContain('prompt が空文字');
  });

  it('物語内の問題で、誤答の反応文が欠けているとエラー', () => {
    const c = base();
    const q = c.steps.find((s) => s.type === 'question' && !s.confirmation);
    if (q?.type !== 'question' || !q.wrongFeedback) throw new Error('反応文つきの問題がない');
    const firstKey = Object.keys(q.wrongFeedback)[0];
    delete q.wrongFeedback[firstKey];
    expect(validateChapter(c, map).errors.join('\n')).toContain('反応文 wrongFeedback がありません');
  });

  it('反応文の番号が正解・範囲外を指すとエラー', () => {
    const c = base();
    const q = c.steps.find((s) => s.type === 'question' && !s.confirmation);
    if (q?.type !== 'question' || !q.wrongFeedback) throw new Error('反応文つきの問題がない');
    const line = [{ speaker: 'x', text: 'y' }];
    q.wrongFeedback['9'] = line;
    q.wrongFeedback['0'] = line; // resolve-1 の正解は 0
    const errors = validateChapter(c, map).errors.join('\n');
    expect(errors).toContain('範囲外');
    expect(errors).toContain('正解の選択肢です');
  });

  it('物語内の問題にヒントがないとエラー、ヒントの証拠IDが章内にないと参照切れエラー', () => {
    const c = base();
    const qs = c.steps.filter((s) => s.type === 'question' && !s.confirmation);
    const [a, b] = qs;
    if (a?.type !== 'question' || b?.type !== 'question' || !b.hints) throw new Error('ヒントつきの問題がない');
    delete a.hints;
    b.hints.location.evidenceId = 'ev-nai';
    const errors = validateChapter(c, map).errors.join('\n');
    expect(errors).toContain('3段階ヒント（hints）がありません');
    expect(errors).toContain('ev-nai');
  });

  it('手順組み立て：answer が並べ替えでない・反応文が欠けるとエラー', () => {
    const c = base();
    const o = c.steps.find((s) => s.type === 'order');
    if (o?.type !== 'order') throw new Error('order がない');
    const c2 = structuredClone(c);
    o.answer = [...o.answer.slice(0, -1), o.answer[0]];
    expect(validateChapter(c, map).errors.join('\n')).toContain('並べ替えになっていません');
    const o2 = c2.steps.find((s) => s.type === 'order');
    if (o2?.type !== 'order') throw new Error('order がない');
    delete o2.wrongFeedback[o2.answer[0]];
    expect(validateChapter(c2, map).errors.join('\n')).toContain('間違えたときの反応文');
  });

  it('証拠提示：正解の証拠が必ず手に入るとは限らない・共通の反応がないとエラー', () => {
    const c = base();
    const p = c.steps.find((s) => s.type === 'present');
    const ex = c.steps.find((s) => s.type === 'explore');
    if (p?.type !== 'present' || ex?.type !== 'explore') throw new Error('present がない');
    // 正解の証拠が出るスポットを任意にする
    const spot = ex.spots.find((sp) => sp.evidence?.id === p.answerEvidenceId)!;
    spot.required = false;
    p.wrongFeedback.default = [];
    const errors = validateChapter(c, map).errors.join('\n');
    expect(errors).toContain('必ず手に入るとは限りません');
    expect(errors).toContain('wrongFeedback.default');
  });

  it('新出用語：本文に出てこない語・重複IDはエラー、数が基準外なら警告', () => {
    const c = base();
    const terms = c.terms!;
    terms.push({ id: terms[0].id, word: '出てこない言葉', meaning: 'x' });
    const r = validateChapter(c, map);
    expect(r.errors.join('\n')).toContain('重複');
    expect(r.errors.join('\n')).toContain('出てこない言葉');
    const c2 = base();
    c2.terms = c2.terms!.slice(0, 3);
    expect(validateChapter(c2, map).warnings.join('\n')).toContain('新出用語が 3語');
  });

  it('確認問題に反応文があると警告', () => {
    const c = base();
    const q = c.steps.find((s) => s.type === 'question' && s.confirmation);
    if (q?.type !== 'question') throw new Error('確認問題がない');
    q.wrongFeedback = { '0': [{ speaker: 'x', text: 'y' }] };
    expect(validateChapter(c, map).warnings.join('\n')).toContain('再挑戦しないため');
  });

  it('正解のない聞き取り選択肢は「先へ進めない」エラー', () => {
    const c = base();
    const ch = c.steps.find((s) => s.type === 'choice');
    if (ch?.type !== 'choice') throw new Error('choice がない');
    ch.options.forEach((o) => (o.correct = false));
    expect(validateChapter(c, map).errors.join('\n')).toContain('正解の選択肢がありません');
  });

  it('確認問題が1問だけならエラー', () => {
    const c = base();
    let kept = 0;
    c.steps = c.steps.filter((s) => s.type !== 'question' || !s.confirmation || kept++ < 1);
    expect(validateChapter(c, map).errors.join('\n')).toContain('確認問題が 1 問');
  });

  it('台詞や解説の本文に「監修前ドラフト」を書くとエラー（共通の注意書きにまとめる）', () => {
    const c = base();
    const line = c.steps.find((s) => s.type === 'dialogue')!;
    if (line.type === 'dialogue') line.lines[0].text += '（監修前ドラフト）';
    expect(validateChapter(c, map).errors.join('\n')).toContain('本文に「監修前ドラフト」');
  });

  it('未監修なのに「監修前ドラフト」表記がないとエラー', () => {
    const c = base();
    c.reviewed = false;
    c.draftNotice = '試作です';
    expect(validateChapter(c, map).errors.join('\n')).toContain('監修前ドラフト');
  });

  it('効果保証の表現はエラー', () => {
    const c = base();
    const d = c.steps.find((s) => s.type === 'dialogue');
    if (d?.type !== 'dialogue') throw new Error('dialogue がない');
    d.lines[0].text = 'これで合格保証だね';
    expect(validateChapter(c, map).errors.join('\n')).toContain('合格保証');
  });

  it('演出：知らない背景・立ち絵はエラー、会話の行に立ち絵がなければエラー（offscreen は例外）', () => {
    const c = base();
    const d = c.steps.find((s) => s.type === 'dialogue');
    if (d?.type !== 'dialogue') throw new Error('会話がない');
    (d as unknown as { background: string }).background = 'castle';
    (d.lines[0] as unknown as { character: string }).character = 'dragon';
    delete d.lines[1].character;
    d.lines[2] = { ...d.lines[2], character: undefined, offscreen: true };
    const errors = validateChapter(c, map).errors.join('\n');
    expect(errors).toContain('不明な background「castle」');
    expect(errors).toContain('不明な character「dragon」');
    expect(errors).toContain(`「${d.lines[1].speaker}」の行に立ち絵`);
    expect(errors).not.toContain(`「${d.lines[2].speaker}」の行に立ち絵`);
  });

  it('章マップにない章IDはエラー', () => {
    const c = base();
    c.id = 'ch99';
    expect(validateChapter(c, map).errors.join('\n')).toContain('chapters.json に章ID');
  });
});

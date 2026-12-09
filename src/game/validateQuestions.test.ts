import { describe, expect, it } from 'vitest';
import { questions, topics } from './questionData';
import type { Question } from './types';
import { validateQuestionBank, validateTopics } from './validateQuestions';

const one = () => structuredClone(questions[0]) as Question;
const errorsOf = (q: Question) => validateQuestionBank([q], topics).errors.join('\n');

// 検証そのものが正しく働くかを、わざと壊したデータで確かめる
describe('validateQuestionBank（検証ロジック）', () => {
  it('今の問題データはエラーなし', () => {
    expect(validateQuestionBank(questions, topics).errors).toEqual([]);
  });

  it('解説に「監修前ドラフト」を書くとエラー（画面の共通の注記にまとめる）', () => {
    const q = one();
    q.explanation.summary += '（監修前ドラフト）';
    expect(errorsOf(q)).toContain('監修前ドラフト');
  });

  it('問題IDの重複はエラー', () => {
    expect(validateQuestionBank([one(), one()], topics).errors.join('\n')).toContain('重複');
  });

  it('IDの形・科目・論点の食い違いはエラー', () => {
    const a = one();
    a.id = 'takken-gyoho-juyo-jiko-1';
    expect(errorsOf(a)).toContain('3桁連番');
    const b = one();
    b.subject = 'kenri';
    expect(errorsOf(b)).toContain('科目部分と subject が違います');
    const c = one();
    c.topics = ['nai-ronten'];
    expect(errorsOf(c)).toContain('topics.json にありません');
  });

  it('4択でない・answerIndex 範囲外・解説なしはエラー', () => {
    const q = one();
    q.choices = q.choices.slice(0, 3);
    q.answerIndex = 5;
    q.explanation.summary = '';
    const e = errorsOf(q);
    expect(e).toContain('4択ではありません');
    expect(e).toContain('answerIndex');
    expect(e).toContain('解説');
  });

  it('難易度・出典メモ・監修日の不備はエラー', () => {
    const q = one();
    q.difficulty = 6;
    q.source.memo = '';
    q.review = { reviewed: true, reviewedAt: null, note: '' };
    const e = errorsOf(q);
    expect(e).toContain('difficulty');
    expect(e).toContain('出典メモ');
    expect(e).toContain('reviewedAt');
  });

  it('効果保証の表現はエラー', () => {
    const q = one();
    q.explanation.summary = 'これで合格保証';
    expect(errorsOf(q)).toContain('合格保証');
  });

  it('選択肢ごとの説明が未記入・数値系で年度未確定・未使用は警告', () => {
    const q = one();
    q.explanation.choices = ['', '', '', ''];
    q.source.numeric = true;
    const w = validateQuestionBank([q], topics, new Set()).warnings.join('\n');
    expect(w).toContain('選択肢ごとの説明が未記入');
    expect(w).toContain('対象年度が未確定');
    expect(w).toContain('どの章からも使われていません');
  });
});

describe('validateTopics', () => {
  it('論点コードの重複・不明な科目はエラー', () => {
    const e = validateTopics([
      { code: 'a', subject: 'gyoho', name: 'A' },
      { code: 'a', subject: 'xxx' as never, name: 'B' },
    ]).join('\n');
    expect(e).toContain('重複');
    expect(e).toContain('不明');
  });
});

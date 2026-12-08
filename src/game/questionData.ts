// 問題データ（JSON）の読み込み。科目ファイルを増やしたらここに足す（kenri / seigen / zei）。
import gyoho from '../data/questions/takken/gyoho.json';
import topicsJson from '../data/questions/takken/topics.json';
import { createBank, type QuestionBank } from './questionBank';
import type { Question, Topic } from './types';

export const questions = [...gyoho] as Question[];
export const topics = topicsJson as Topic[];
export const bank: QuestionBank = createBank(questions);

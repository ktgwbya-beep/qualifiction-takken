// 問題データ（JSON）の読み込み。科目ファイル（kenri / gyoho / seigen / zei）は置けば自動で読み込む。
import topicsJson from '../data/questions/takken/topics.json';
import subjectsJson from '../data/questions/takken/subjects.json';
import { createBank, type QuestionBank } from './questionBank';
import type { Question, SubjectCode, Topic } from './types';

const subjectFiles = import.meta.glob<{ default: unknown[] }>('../data/questions/takken/{kenri,gyoho,seigen,zei}.json', { eager: true });
export const questions = Object.keys(subjectFiles)
  .sort()
  .flatMap((k) => subjectFiles[k].default) as Question[];
export const topics = topicsJson as Topic[];
export const bank: QuestionBank = createBank(questions);
export const subjects = subjectsJson as { code: SubjectCode; name: string }[];

const topicNames = new Map(topics.map((t) => [t.code, t.name]));
/** 論点コード → 論点の名前（見つからなければコードのまま） */
export const topicNameOf = (code: string): string => topicNames.get(code) ?? code;

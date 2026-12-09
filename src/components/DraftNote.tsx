// 監修前の解説の下に出す共通の注意書き（文言は config.ts）
import { DRAFT_EXPLANATION_NOTE } from '../config';

export function DraftNote() {
  return <p className="draft-note">{DRAFT_EXPLANATION_NOTE}</p>;
}

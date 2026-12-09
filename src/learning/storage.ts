// 復習データの保存（localStorage）。章の進行データとは別のキーに置き、
// 「最初からやり直す」で章をやり直しても、復習の記録は消さない。
import { REVIEW_KEY } from '../config';
import { createReviewState, normalizeReviewState, type ReviewState } from './review';

export function loadReviewState(): ReviewState {
  try {
    const raw = localStorage.getItem(REVIEW_KEY);
    return raw ? normalizeReviewState(JSON.parse(raw)) : createReviewState();
  } catch {
    return createReviewState();
  }
}

export function saveReviewState(state: ReviewState) {
  try {
    localStorage.setItem(REVIEW_KEY, JSON.stringify(state));
  } catch {
    // 保存できなくても遊びは止めない
  }
}

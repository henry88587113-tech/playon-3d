// PLAY ON 3D — 결과 수치 계약 테스트 (node --test tests/)
//   실행: node --test tests/result-math.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { quizSummary, quizSummaryFromResults, quizSummaryChecked } from '../js/core/result-math.js';

test('11/15 → 정답률 73% · 오답 4 (예전 오표시 89%·오답 0 재발 방지)', () => {
  assert.deepEqual(quizSummary({ asked: 15, correct: 11 }), { total: 15, correct: 11, wrong: 4, accuracy: 73 });
});

test('정답률 = Math.round(correct/total*100)', () => {
  assert.equal(quizSummary({ asked: 3, correct: 2 }).accuracy, 67);
  assert.equal(quizSummary({ asked: 3, correct: 1 }).accuracy, 33);
  assert.equal(quizSummary({ asked: 15, correct: 15 }).accuracy, 100);
  assert.equal(quizSummary({ asked: 15, correct: 0 }).accuracy, 0);
  assert.equal(quizSummary({ asked: 9, correct: 8 }).accuracy, 89);
});

test('오답 수 = total - correct · 경계값 보정', () => {
  assert.equal(quizSummary({ asked: 10, correct: 7 }).wrong, 3);
  assert.equal(quizSummary({ asked: 15, correct: 99 }).correct, 15); // 정답이 문항 수를 넘을 수 없음
  assert.equal(quizSummary({ asked: 15, correct: 99 }).wrong, 0);
  assert.equal(quizSummary({ asked: 15, correct: -3 }).correct, 0);
  assert.equal(quizSummary({ asked: 15, correct: -3 }).wrong, 15);
  assert.deepEqual(quizSummary({ asked: 0, correct: 0 }), { total: 0, correct: 0, wrong: 0, accuracy: 0 });
  assert.deepEqual(quizSummary({ asked: -5, correct: 2 }), { total: 0, correct: 0, wrong: 0, accuracy: 0 });
});

test('문항별 결과 집계와 총계가 일치해야 consistent:true', () => {
  const results = Array.from({ length: 15 }, (_, i) => ({ qid: `q${i}`, correct: i < 11 }));
  const ok = quizSummaryChecked({ asked: 15, correct: 11, results });
  assert.equal(ok.consistent, true);
  assert.equal(ok.accuracy, 73);
  assert.equal(ok.wrong, 4);
  assert.deepEqual(ok.byResults, { total: 15, correct: 11, wrong: 4, accuracy: 73 });
});

test('총계와 문항별 결과가 어긋나면 consistent:false 로 잡아낸다', () => {
  const results = Array.from({ length: 15 }, (_, i) => ({ qid: `q${i}`, correct: i < 10 }));
  const bad = quizSummaryChecked({ asked: 15, correct: 11, results });
  assert.equal(bad.consistent, false);
  assert.equal(bad.byResults.correct, 10);
  assert.equal(bad.byResults.accuracy, 67);
});

test('results 가 없으면 총계만으로 계산(consistent:true)', () => {
  const r = quizSummaryChecked({ asked: 10, correct: 8 });
  assert.equal(r.consistent, true);
  assert.equal(r.accuracy, 80);
  assert.equal(r.wrong, 2);
  assert.equal(r.byResults, null);
});

test('quizSummaryFromResults — 결과 배열만으로 계산', () => {
  const list = [{ correct: true }, { correct: false }, { correct: true }, { correct: true }];
  assert.deepEqual(quizSummaryFromResults(list), { total: 4, correct: 3, wrong: 1, accuracy: 75 });
  assert.deepEqual(quizSummaryFromResults([]), { total: 0, correct: 0, wrong: 0, accuracy: 0 });
  assert.deepEqual(quizSummaryFromResults(null), { total: 0, correct: 0, wrong: 0, accuracy: 0 });
});

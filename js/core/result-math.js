// PLAY ON 3D — 결과 수치 계산 단일 창구 (정답률·오답 수)
// 🧮 2026-12-28 result1: 결과 화면 숫자가 화면마다 어긋나지 않도록 모든 결과 계산이 이 파일 하나만 쓴다.
//   · 정답률 = Math.round(correct / total * 100)   (total 0이면 0%)
//   · 오답 수 = total - correct                    (정답 수는 항상 0..total 로 보정)
//   · 문항별 결과(results[])와 총계가 어긋나면 consistent:false 로 알려 준다.
// 이 파일은 DOM 을 쓰지 않는 순수 모듈이라 node --test 로 검증합니다.

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : 0;
};

/** 총 문항·정답 수 → { total, correct, wrong, accuracy } (모두 안전 범위로 보정) */
export function quizSummary({ asked = 0, correct = 0 } = {}) {
  const total = Math.max(0, toInt(asked));
  const ok = Math.max(0, Math.min(total, toInt(correct)));
  return {
    total,
    correct: ok,
    wrong: total - ok,
    accuracy: total ? Math.round((ok / total) * 100) : 0,
  };
}

/** 문항별 결과 배열로 직접 집계 — { total, correct, wrong, accuracy } */
export function quizSummaryFromResults(results = []) {
  const list = Array.isArray(results) ? results : [];
  const total = list.length;
  const correct = list.filter((r) => r && r.correct === true).length;
  return quizSummary({ asked: total, correct });
}

/**
 * 총계(asked·correct)와 문항별 결과(results[])가 같은지 확인하고 요약을 돌려준다.
 * results 가 비어 있으면 검사할 문항이 없으므로 consistent:true (총계만 사용).
 */
export function quizSummaryChecked({ asked = 0, correct = 0, results = null } = {}) {
  const sum = quizSummary({ asked, correct });
  if (!Array.isArray(results) || results.length === 0) {
    return { ...sum, consistent: true, byResults: null };
  }
  const byResults = quizSummaryFromResults(results);
  const consistent = byResults.total === sum.total && byResults.correct === sum.correct;
  return { ...sum, consistent, byResults };
}

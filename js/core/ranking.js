// PLAY ON 3D — 랭킹 (게임 랭킹 · 학습 랭킹 · 종합 랭킹) — 게임 점수와 학습 점수를 분리
import { buildAdminStats, studentTotals } from './store.js?v=20261223-admin-broadcast1';

export function buildRankings({ includeDemo = true } = {}) {
  const stats = buildAdminStats({ includeDemo });
  const gameScoreByPid = {};
  stats.records.games.forEach((g) => { gameScoreByPid[g.pid] = (gameScoreByPid[g.pid] || 0) + (g.gameScore || 0) + (g.success ? 80 : 0); });

  const rows = stats.students.map((s) => {
    const t = studentTotals(s);
    let gamePoints; let learnPoints;
    if (s.demo) {
      gamePoints = t.gameSuccess * 180 + t.gamePlays * 25 + Object.keys(s.games || {}).length * 40;
      learnPoints = t.correct * 12 + t.solved * 2;
    } else {
      gamePoints = gameScoreByPid[s.pid] || (t.gameSuccess * 100);
      learnPoints = t.correct * 12 + t.solved * 2;
    }
    const total = gamePoints + learnPoints;
    return { name: s.name, demo: !!s.demo, pid: s.pid, gamePoints, learnPoints, total, solved: t.solved, correct: t.correct, accuracy: t.accuracy, gamePlays: t.gamePlays, gameSuccess: t.gameSuccess, learningMs: t.learningMs };
  });
  const by = (key) => rows.slice().sort((a, b) => b[key] - a[key] || b.total - a.total);
  return { game: by('gamePoints'), learn: by('learnPoints'), total: by('total') };
}

export function rankingTableHtml(list, tab) {
  const valKey = tab === 'game' ? 'gamePoints' : tab === 'learn' ? 'learnPoints' : 'total';
  const unit = tab === 'learn' ? '학습 점수' : tab === 'game' ? '게임 점수' : '종합 점수';
  const medal = ['🥇', '🥈', '🥉'];
  return `<table class="rank-table">
    <thead><tr><th>순위</th><th>이름</th><th>${unit}</th><th>정답률</th><th>게임 성공</th></tr></thead>
    <tbody>
      ${list.slice(0, 10).map((r, i) => `<tr class="${r.demo ? '' : 'is-me'}">
        <td class="rank-no">${medal[i] || i + 1}</td>
        <td><b>${escapeHtml(r.name)}</b> ${r.demo ? '<span class="mini-tag">데모</span>' : '<span class="mini-tag me">나</span>'}</td>
        <td><b>${r[valKey]}</b>점</td>
        <td>${r.accuracy == null ? '-' : r.accuracy + '%'}</td>
        <td>${r.gameSuccess} / ${r.gamePlays}</td>
      </tr>`).join('')}
    </tbody>
  </table>`;
}
function escapeHtml(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

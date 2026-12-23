// PLAY ON 3D — 관리자 학습 결과 엑셀(.xlsx) 내보내기 (SheetJS, 로컬 번들)
import { buildAdminStats, studentTotals, missionStatus, GOAL, getDokdoStats, getVenueActivity } from './store.js?v=20261223-admin-broadcast1';
import { SUBJECTS } from '../data/questions.js?v=20261223-admin-broadcast1';
import { COURSE_MAP, COUNTRIES } from '../data/dokdo-global.js?v=20261223-admin-broadcast1';
import { TYPE_LABEL } from './question-bank.js?v=20261223-admin-broadcast1';
import { ensureXlsx } from './lazy-vendor.js?v=20261223-admin-broadcast1';

function fmtDur(ms) {
  const min = Math.floor(ms / 60000);
  const sec = Math.round((ms % 60000) / 1000);
  return min > 0 ? `${min}분 ${sec}초` : `${sec}초`;
}
function statusLabel(s) {
  return s === 'green' ? '완료' : s === 'yellow' ? '진행 중' : '미참여/미완료';
}

export function buildWorkbook({ includeDemo = true, code = null, title = null } = {}) {
  const XLSX = window.XLSX;
  if (!XLSX) throw new Error('엑셀 도구를 불러오지 못했어요.');
  const stats = buildAdminStats({ includeDemo, code });
  const { students, records } = stats;

  let totalSolved = 0; let totalCorrect = 0; let totalPlays = 0; let totalSucc = 0; let totalLearn = 0;
  let online = 0; let visits = 0;
  let green = 0; let yellow = 0; let red = 0;
  const subjAgg = {};
  students.forEach((s) => {
    const t = studentTotals(s);
    totalSolved += t.solved; totalCorrect += t.correct; totalPlays += t.gamePlays; totalSucc += t.gameSuccess; totalLearn += t.learningMs;
    visits += s.visits || 0;
    if (s.online) online += 1;
    const st = missionStatus(s);
    if (st === 'green') green += 1; else if (st === 'yellow') yellow += 1; else red += 1;
    Object.entries(s.subjects || {}).forEach(([sub, [n, c]]) => {
      if (!subjAgg[sub]) subjAgg[sub] = [0, 0];
      subjAgg[sub][0] += n; subjAgg[sub][1] += c;
    });
  });

  const wb = XLSX.utils.book_new();

  // 1) 요약
  const summary = [
    ['PLAY ON 3D — 학습 결과 보고서'],
    ['대여 공간', title || '전체'],
    ['생성 시각', new Date().toLocaleString('ko-KR')],
    ['포함 범위', includeDemo ? '실제 플레이 기록 + 데모 학생 ' + stats.demo.length + '명' : '실제 플레이 기록만'],
    [],
    ['지표', '값'],
    ['전체 학생 수', students.length],
    ['현재 접속(온라인) 학생 수', online],
    ['미접속 학생 수', students.length - online],
    ['누적 방문 횟수', visits],
    ['게임 참여 횟수', totalPlays],
    ['게임 성공 횟수', totalSucc],
    ['누적 문제 풀이 수', totalSolved],
    ['전체 정답 수', totalCorrect],
    ['전체 오답 수', totalSolved - totalCorrect],
    ['평균 정답률(%)', totalSolved ? Math.round((totalCorrect / totalSolved) * 100) : 0],
    ['전체 유효 학습시간', fmtDur(totalLearn)],
    ['전체 유효 학습시간(분)', Math.round(totalLearn / 60000)],
    [`목표(문제 ${GOAL.solved}개·정답률 ${GOAL.accuracy}%) 완료 학생`, green],
    ['학습 진행 중 학생', yellow],
    ['미참여/미완료 학생', red],
    [],
    ['과목별 정답률', '풀이', '정답', '정답률(%)'],
    ...Object.entries(subjAgg).map(([sub, [n, c]]) => [sub, n, c, n ? Math.round((c / n) * 100) : 0]),
  ];
  // 🏢 대여방 · 대여점별 활동 현황 (요약 시트에 함께 포함 — 서버 DB 미연결 한계 명시)
  const va = getVenueActivity({ includeDemo });
  const vt = va.totals;
  summary.push(
    [],
    ['대여방 · 대여점별 활동 현황 (서버 DB 미연결: 이 기기 기록 + 샘플 데이터 ' + (includeDemo ? '포함' : '제외') + ' 기준)'],
    ['총 대여방 수', vt.rooms],
    ['활성 대여점 수', vt.activeVenues],
    ['총 활동(세션) 수', vt.sessions],
    ['총 참여 인원', vt.participants],
    [],
    ['대여점 / 대여방', '참여 인원', '플레이 수', '활동(세션) 수', '평균 활동(분)', '총 활동(분)', '정답률(%)', '최근 활동'],
    ...va.venues.map((v) => [v.name, v.participants, v.plays, v.sessions, Math.round(v.avgMs / 600) / 100, Math.round(v.activeMs / 600) / 100, v.acc ?? '-', v.lastTs ? new Date(v.lastTs).toLocaleString('ko-KR') : '-']),
  );
  const wsSum = XLSX.utils.aoa_to_sheet(summary);
  wsSum['!cols'] = [{ wch: 30 }, { wch: 20 }, { wch: 10 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, wsSum, '요약');

  // 2) 학생별
  const allSubjects = [...new Set([...SUBJECTS, ...Object.keys(subjAgg)])];
  const head = ['이름', '구분', '방문 횟수', ...allSubjects.map((s) => s + ' 풀이'), '총 문제', '정답', '정답률(%)', '게임 참여', '게임 성공', '유효 학습시간(초)', '유효 학습시간', '미션 상태'];
  const rowsStu = students.map((s) => {
    const t = studentTotals(s);
    return [
      s.name, s.demo ? '데모' : '실제 기록', s.visits || 0,
      ...allSubjects.map((sub) => (s.subjects && s.subjects[sub] ? s.subjects[sub][0] : 0)),
      t.solved, t.correct, t.accuracy ?? '-', t.gamePlays, t.gameSuccess, Math.round(t.learningMs / 1000), fmtDur(t.learningMs), statusLabel(missionStatus(s)),
    ];
  });
  const wsStu = XLSX.utils.aoa_to_sheet([head, ...rowsStu]);
  wsStu['!cols'] = head.map((h) => ({ wch: Math.min(22, Math.max(8, String(h).length + 2)) }));
  XLSX.utils.book_append_sheet(wb, wsStu, '학생별');

  // 3) 게임 기록 (실제)
  const gameHead = ['시각', '이름', '방 코드', '게임', '성공', '게임 점수', '순위', '소요(초)'];
  const gameRows = records.games.slice().reverse().map((g) => [new Date(g.ts).toLocaleString('ko-KR'), g.name, g.code, g.gameId, g.success ? '성공' : '실패', g.gameScore, g.rank ?? '-', Math.round((g.timeMs || 0) / 1000)]);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([gameHead, ...gameRows]), '게임기록');

  // 4) 문제 풀이
  const ansHead = ['시각', '이름', '방 코드', '게임', '과목', '유형', '문제', '내 답', '정답', '정오', '해설', '내 문제 여부'];
  const ansRows = records.answers.slice().reverse().map((a) => [new Date(a.ts).toLocaleString('ko-KR'), a.name, a.code, a.gameId, a.subject, TYPE_LABEL[a.type] || a.type, a.q, a.given, a.expected, a.correct ? '정답' : '오답', a.explain, a.custom ? 'Y' : 'N']);
  const wsAns = XLSX.utils.aoa_to_sheet([ansHead, ...ansRows]);
  wsAns['!cols'] = [{ wch: 18 }, { wch: 10 }, { wch: 8 }, { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 44 }, { wch: 16 }, { wch: 16 }, { wch: 6 }, { wch: 30 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, wsAns, '문제풀이');

  // 5) 오답 노트
  const wrongRows = records.answers.filter((a) => !a.correct).slice().reverse().map((a) => [new Date(a.ts).toLocaleString('ko-KR'), a.name, a.subject, a.q, a.given, a.expected, a.explain]);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['시각', '이름', '과목', '문제', '내 답', '정답', '해설'], ...wrongRows]), '오답노트');

  // 6) 독도는 한글땅 (의왕시 × 의왕시 독도사랑회)
  const ds = getDokdoStats({ includeDemo });
  const dt = ds.totals;
  const cname = (code) => (COUNTRIES.find((c) => c.code === code) || { name: code || '-' }).name;
  const dokdoSummary = [
    ['🇰🇷 독도는 한글땅 — 운영 통계 (의왕시 × 의왕시 독도사랑회)'],
    ['생성 시각', new Date().toLocaleString('ko-KR')],
    [],
    ['지표', '값'],
    ['실시간 방문자 (최근 10분 활동)', dt.online],
    ['체험관 참가자(회원) 수', dt.participants],
    ['  실제 기록', dt.real],
    ['  데모 참가자', dt.demo],
    ['미션 완료 건수', dt.missionsDone],
    ['문제 풀이 / 정답 / 정답률(%)', `${dt.asked} / ${dt.correct} / ${dt.asked ? Math.round((dt.correct / dt.asked) * 100) : 0}`],
    ['독도 도착 인원', dt.arrived],
    ['행사장 집결 인원', dt.venue],
    ['명예 방문 인증서 발급', dt.cert],
    [],
    ['출발 코스', '출발', '진행 중', '울릉도 완주', '독도 도착', '행사장 집결'],
    ...ds.byCourse.map((c) => [`${c.id}코스 · ${c.name} 출발`, c.started, c.inProgress, c.completed, c.arrived, c.venue]),
    [],
    ['국가별 참여 현황', '인원'],
    ...ds.byCountry.map((c) => [c.name, c.count]),
  ];
  const wsDS = XLSX.utils.aoa_to_sheet(dokdoSummary);
  wsDS['!cols'] = [{ wch: 30 }, { wch: 16 }, { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, wsDS, '독도는한글땅_요약');

  const dHead = ['이름', '구분', '국가', '출발 코스', '미션 완료', '진행률(%)', '문제 정답률(%)', '독도 도착', '행사장 집결', '인증서 번호', '최근 활동'];
  const dRows = ds.players.map((p) => {
    const c = COURSE_MAP[p.course];
    return [p.name, p.demo ? '데모' : '실제 기록', cname(p.country), c ? `${c.id}코스 · ${c.short} 출발` : '-', `${p.doneMissions}/${p.totalMissions}`, p.progress, p.acc ?? '-', p.arrived ? 'O' : '-', p.venue ? 'O' : '-', p.cert ? p.cert.no : '-', p.lastTs ? new Date(p.lastTs).toLocaleString('ko-KR') : '-'];
  });
  const wsDP = XLSX.utils.aoa_to_sheet([dHead, ...dRows]);
  wsDP['!cols'] = dHead.map((h) => ({ wch: Math.min(22, Math.max(10, h.length + 6)) }));
  XLSX.utils.book_append_sheet(wb, wsDP, '독도는한글땅_참가자');

  const mHead = ['시각', '이름', '출발 코스', '미션', '게임', '성공', '문제 정답/문항', '게임 점수'];
  const mRows = [];
  ds.real.forEach((p) => (p.missions || []).forEach((m) => {
    const c = COURSE_MAP[p.course];
    const mi = c ? c.missions.find((x) => x.id === m.missionId) : null;
    mRows.push([new Date(m.ts).toLocaleString('ko-KR'), p.name, c ? c.id + '코스' : '-', mi ? mi.title : m.missionId, m.gameId, m.success ? '성공' : '도전', `${m.correct}/${m.asked}`, m.score]);
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([mHead, ...mRows]), '독도는한글땅_미션기록');

  return wb;
}

export async function exportLearningReport({ includeDemo = true, code = null, title = null } = {}) {
  // 엑셀 도구는 내보내기 버튼을 눌렀을 때만 내려받습니다 (첫 화면 로딩에서 제외)
  let XLSX = null;
  try { XLSX = await ensureXlsx(); } catch (_) { XLSX = window.XLSX || null; }
  if (!XLSX) throw new Error('엑셀 도구를 불러오지 못했어요.');
  const wb = buildWorkbook({ includeDemo, code, title });
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const filename = `PLAYON3D_학습결과_${stamp}.xlsx`;
  XLSX.writeFile(wb, filename);
  return { filename, sheets: wb.SheetNames };
}

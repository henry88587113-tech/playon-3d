// PLAY ON 3D — 문제은행 관리 (내장 문제 + CSV/엑셀 업로드 + 직접 추가 + 샘플 양식)
import { BUILTIN_QUESTIONS, SAMPLE_ROWS } from '../data/questions.js?v=20261223-admin-broadcast1';
import { getCustomQuestions, addCustomQuestions, normalizeText, uid } from './store.js?v=20261223-admin-broadcast1';
import { ensureXlsx } from './lazy-vendor.js?v=20261223-admin-broadcast1';

export function loadXLSX() {
  return window.XLSX || null;
}

export function getActiveBank({ includeCustom = true } = {}) {
  return includeCustom ? [...BUILTIN_QUESTIONS, ...getCustomQuestions()] : [...BUILTIN_QUESTIONS];
}

const TYPE_ALIAS = {
  '객관식': 'mcq', mcq: 'mcq', '선택': 'mcq', '선택형': 'mcq', choice: 'mcq',
  'ox': 'ox', 'ox퀴즈': 'ox', '참거짓': 'ox', '진위': 'ox',
  '빈칸': 'blank', '빈칸채우기': 'blank', blank: 'blank', '주관식': 'blank', '단답': 'blank',
  '단어배열': 'order', '배열': 'order', order: 'order', '문장배열': 'order',
};
export const TYPE_LABEL = { mcq: '객관식', ox: 'OX', blank: '빈칸', order: '단어배열' };

function normType(t) {
  const k = String(t || '').replace(/\s+/g, '').toLowerCase();
  return TYPE_ALIAS[k] || TYPE_ALIAS[String(t || '').trim()] || null;
}

function cellStr(v) {
  if (v === null || v === undefined) return '';
  return String(v).trim();
}

// 시트 행(2차원 배열)을 문제 목록으로 변환
export function rowsToQuestions(rows) {
  const errors = [];
  const questions = [];
  if (!Array.isArray(rows) || rows.length === 0) {
    errors.push('파일이 비어 있어요. 첫 줄에 머리글(과목, 유형, 문제 ...)이 있어야 해요.');
    return { questions, errors };
  }
  const header = rows[0].map((c) => cellStr(c).replace(/\s+/g, ''));
  const idx = (names) => header.findIndex((h) => names.some((n) => h.toLowerCase() === n.toLowerCase()));
  const iSub = idx(['과목', 'subject', '분류']);
  const iType = idx(['유형', 'type', '문제유형']);
  const iQ = idx(['문제', 'question', '질문']);
  const iOpts = [1, 2, 3, 4, 5, 6].map((n) => header.findIndex((h) => ['보기' + n, 'option' + n].includes(h.toLowerCase())));
  const iAns = idx(['정답', 'answer']);
  const iExp = idx(['해설', 'explain', 'explanation', '풀이']);
  if (iQ < 0 || iType < 0 || iAns < 0) {
    errors.push('머리글을 찾을 수 없어요. "과목, 유형, 문제, 보기1, 보기2, 보기3, 보기4, 정답, 해설" 형식으로 맞춰 주세요.');
    return { questions, errors };
  }

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.every((c) => cellStr(c) === '')) continue;
    const line = r + 1;
    const q = cellStr(row[iQ]);
    const rawType = cellStr(row[iType]);
    const type = normType(rawType);
    const subject = iSub >= 0 ? (cellStr(row[iSub]) || '내 문제') : '내 문제';
    const explain = iExp >= 0 ? cellStr(row[iExp]) : '';
    const rawAns = cellStr(row[iAns]);
    const opts = iOpts.map((i) => (i >= 0 ? cellStr(row[i]) : '')).filter((s) => s !== '');

    if (!q) { errors.push(`${line}번째 줄: 문제 내용이 비어 있어요.`); continue; }
    if (!type) { errors.push(`${line}번째 줄: 유형 "${rawType}"을(를) 알 수 없어요. (객관식/OX/빈칸/단어배열)`); continue; }
    if (!rawAns) { errors.push(`${line}번째 줄: 정답이 비어 있어요.`); continue; }

    if (type === 'mcq') {
      if (opts.length < 2) { errors.push(`${line}번째 줄: 객관식은 보기가 2개 이상 필요해요.`); continue; }
      if (new Set(opts).size !== opts.length) { errors.push(`${line}번째 줄: 보기에 똑같은 내용이 두 번 들어 있어요.`); continue; }
      let answer = null;
      if (/^[1-9]$/.test(rawAns)) {
        const n = Number(rawAns);
        if (n <= opts.length) answer = opts[n - 1];
        else { errors.push(`${line}번째 줄: 정답 번호 ${n}이(가) 보기 개수(${opts.length})보다 커요.`); continue; }
      } else {
        const matches = opts.filter((o) => normalizeText(o) === normalizeText(rawAns));
        if (matches.length === 1) answer = matches[0];
        else { errors.push(`${line}번째 줄: 정답 "${rawAns}"이(를) 보기에서 정확히 하나 찾을 수 없어요.`); continue; }
      }
      questions.push({ id: uid('c_'), subject, type, q, options: opts, answer, explain });
    } else if (type === 'ox') {
      const a = rawAns.toUpperCase().replace(/\s+/g, '');
      let answer = null;
      if (['O', 'TRUE', '맞다', '참', '맞음'].includes(a)) answer = 'O';
      else if (['X', 'FALSE', '틀리다', '거짓', '틀림', '아니오', '아니요'].includes(a)) answer = 'X';
      if (!answer) { errors.push(`${line}번째 줄: OX 정답은 O 또는 X로 써 주세요.`); continue; }
      questions.push({ id: uid('c_'), subject, type, q, options: ['O', 'X'], answer, explain });
    } else if (type === 'blank') {
      const answers = rawAns.split(/[|/]/).map((s) => s.trim()).filter(Boolean);
      if (!answers.length) { errors.push(`${line}번째 줄: 빈칸 정답이 비어 있어요.`); continue; }
      questions.push({ id: uid('c_'), subject, type, q, answer: answers, explain });
    } else if (type === 'order') {
      const tokens = rawAns.split(/\s+/).map((s) => s.trim()).filter(Boolean);
      if (tokens.length < 2) { errors.push(`${line}번째 줄: 단어배열 정답은 띄어쓰기로 나눈 두 단어 이상이어야 해요. (예: 학교에 갑니다)`); continue; }
      questions.push({ id: uid('c_'), subject, type, q, tokens, answer: tokens.join(' '), explain });
    }
  }
  return { questions, errors };
}

// 파일(.csv/.xlsx/.xls) → 행 배열
export async function parseQuestionFile(file) {
  // 엑셀 도구(882KB)는 파일을 올릴 때만 내려받습니다 (첫 화면 로딩에서 제외)
  let XLSX = null;
  try { XLSX = await ensureXlsx(); } catch (_) { XLSX = window.XLSX || null; }
  if (!XLSX) return { questions: [], errors: ['엑셀 도구를 불러오지 못했어요.'] };
  const buf = await file.arrayBuffer();
  let wb;
  try {
    wb = XLSX.read(buf, { type: 'array', raw: false });
  } catch (e) {
    try {
      const text = new TextDecoder('utf-8').decode(buf);
      wb = XLSX.read(text, { type: 'string', raw: false });
    } catch (e2) {
      return { questions: [], errors: ['파일을 읽을 수 없어요. CSV 또는 엑셀(.xlsx) 파일인지 확인해 주세요.'] };
    }
  }
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false });
  return rowsToQuestions(rows);
}

// CSV 텍스트 → 행 배열 (테스트/붙여넣기용)
export function parseQuestionCSV(csvText) {
  const XLSX = loadXLSX();
  if (!XLSX) return { questions: [], errors: ['엑셀 도구를 불러오지 못했어요.'] };
  const wb = XLSX.read(csvText, { type: 'string', raw: false });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false });
  return rowsToQuestions(rows);
}

export function downloadSampleCSV() {
  const csv = SAMPLE_ROWS.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, 'playon-3d-문제양식.csv');
}
export async function downloadSampleXLSX() {
  let XLSX = null;
  try { XLSX = await ensureXlsx(); } catch (_) { XLSX = window.XLSX || null; }
  if (!XLSX) return null;
  const ws = XLSX.utils.aoa_to_sheet(SAMPLE_ROWS);
  ws['!cols'] = [{ wch: 12 }, { wch: 10 }, { wch: 40 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 36 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '문제양식');
  XLSX.writeFile(wb, 'playon-3d-문제양식.xlsx');
  return wb;
}

export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.style.display = 'none';
  document.body.appendChild(a); a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
}

// 직접 추가 폼 데이터 검증 → 질문 객체
export function buildQuestionFromForm({ subject, type, q, options, answer, explain, tokensText }) {
  const errors = [];
  const question = (q || '').trim();
  if (!question) errors.push('문제 내용을 입력해 주세요.');
  if (!type || !TYPE_LABEL[type]) errors.push('문제 유형을 골라 주세요.');
  const subj = (subject || '').trim() || '내 문제';
  const exp = (explain || '').trim();
  let out = null;
  if (type === 'mcq') {
    const opts = (options || []).map((s) => (s || '').trim()).filter(Boolean);
    if (opts.length < 2) errors.push('보기를 2개 이상 입력해 주세요.');
    if (new Set(opts).size !== opts.length) errors.push('보기 내용이 서로 달라야 해요.');
    const ansIdx = Number(answer);
    if (!Number.isInteger(ansIdx) || ansIdx < 1 || ansIdx > opts.length) errors.push('정답 보기를 하나 골라 주세요.');
    if (!errors.length) out = { id: uid('c_'), subject: subj, type: 'mcq', q: question, options: opts, answer: opts[ansIdx - 1], explain: exp };
  } else if (type === 'ox') {
    const a = String(answer || '').toUpperCase();
    if (a !== 'O' && a !== 'X') errors.push('정답을 O 또는 X로 골라 주세요.');
    if (!errors.length) out = { id: uid('c_'), subject: subj, type: 'ox', q: question, options: ['O', 'X'], answer: a, explain: exp };
  } else if (type === 'blank') {
    const answers = String(answer || '').split('|').map((s) => s.trim()).filter(Boolean);
    if (!answers.length) errors.push('정답을 입력해 주세요.');
    if (!errors.length) out = { id: uid('c_'), subject: subj, type: 'blank', q: question, answer: answers, explain: exp };
  } else if (type === 'order') {
    const tokens = String(tokensText || answer || '').split(/\s+/).map((s) => s.trim()).filter(Boolean);
    if (tokens.length < 2) errors.push('단어를 2개 이상 띄어쓰기로 나눠 입력해 주세요. (예: 학교에 갑니다)');
    if (!errors.length) out = { id: uid('c_'), subject: subj, type: 'order', q: question, tokens, answer: tokens.join(' '), explain: exp };
  }
  return { question: out, errors };
}

export { addCustomQuestions };

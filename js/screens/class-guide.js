// PLAY ON 3D — 🎬 3D 수업 5단계 글로 보기 모달 (한겨레중 기준 · 영상·가이드 페이지에서 함께 사용)
import { openModal, closeModal } from '../core/ui.js?v=20261223-admin-broadcast1';

export function openClassGuideModal() {
  const html = `
    <div class="guide-modal notranslate" translate="no">
      <button type="button" class="guide-close" id="guide-close" aria-label="닫기">✕</button>
      <div class="guide-head">
        <span class="guide-kicker">🎬 수업 가이드 · 한겨레중 기준</span>
        <h3>3D 수업, 5단계면 끝나요</h3>
        <p>선생님 혼자서도 1교시 수업을 준비할 수 있어요. 아래 5단계를 그대로 따라 해 보세요.</p>
      </div>
      <ol class="guide-steps">
        <li><span class="gs-no">1</span><div><b>반 · 문제 준비</b><p>반 이름을 정하고, 기본 60문항 또는 CSV·엑셀 업로드·직접 추가로 수업 문제를 준비해요.</p></div></li>
        <li><span class="gs-no">2</span><div><b>3D 교실 탐험</b><p>한겨레중 1~3층 3D 교실을 반별로 탐험하고 미니게임 부스에 도전해요.</p></div></li>
        <li><span class="gs-no">3</span><div><b>큰 화면 16:9 중계</b><p>교실 TV·프로젝터에 16:9 골드 중계 화면을 띄워 순위와 AI 캐스터 멘트를 함께 봐요.</p></div></li>
        <li><span class="gs-no">4</span><div><b>관리자 · 엑셀 8시트</b><p>관리자 페이지에서 참여·정답률·학습시간을 보고, 엑셀(.xlsx) 8시트로 한 번에 받아요.</p></div></li>
        <li><span class="gs-no">5</span><div><b>QR로 시작</b><p>초대 링크·QR을 찍으면 설치 없이 학생 폰에서 바로 시작해요!</p></div></li>
      </ol>
      <div class="guide-actions">
        <a class="btn btn-hero" href="https://henry88587113-tech.github.io/hangyeore-3d-school/" target="_blank" rel="noopener noreferrer" id="guide-hangyeore">🏫 한겨레중 3D 체험관 바로가기 →</a>
        <a class="btn btn-gold" href="#/tournaments" id="guide-tourn">🏆 3D 대회 · 반 대항전 보기</a>
        <button type="button" class="btn btn-white" id="guide-cancel">닫기</button>
      </div>
      <p class="guide-note">※ 안내 영상(27MB)은 앱 용량을 가볍게 유지하기 위해 앱에 넣지 않고, 한겨레중 바로가기 링크로 연결해요.</p>
    </div>`;
  const modal = openModal(html, { cls: 'modal-guide' });
  if (!modal) return;
  modal.querySelector('#guide-close')?.addEventListener('click', () => closeModal());
  modal.querySelector('#guide-cancel')?.addEventListener('click', () => closeModal());
  modal.querySelector('#guide-tourn')?.addEventListener('click', () => closeModal());
}

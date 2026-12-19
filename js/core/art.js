// PLAY ON 3D — 공간·게임 카드용 카툰 썸네일 (외부 이미지 0, 인라인 SVG)
const S = (inner) => `<svg viewBox="0 0 400 240" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;

const sky = (id, a, b) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="240" fill="url(#${id})"/>`;
const cloud = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})" fill="#fff" opacity=".93"><circle cx="0" cy="0" r="15"/><circle cx="17" cy="-5" r="18"/><circle cx="37" cy="0" r="14"/><rect x="-8" y="0" width="52" height="14" rx="7"/></g>`;
const sun = (x, y) => `<circle cx="${x}" cy="${y}" r="26" fill="#ffe066" opacity=".55"/><circle cx="${x}" cy="${y}" r="17" fill="#fff3a8"/>`;

const ART = {
  school: () => S(`
    ${sky('g-school', '#5cc2ff', '#d9f3ff')}
    ${sun(336, 40)}${cloud(64, 42, 0.9)}${cloud(238, 28, 0.65)}
    <rect y="150" width="400" height="90" fill="#8ad96b"/>
    <ellipse cx="200" cy="214" rx="170" ry="26" fill="#e2694f" stroke="#fff" stroke-width="3"/>
    <ellipse cx="200" cy="214" rx="128" ry="15" fill="#8ad96b" stroke="#fff" stroke-width="2"/>
    <rect x="112" y="82" width="176" height="86" rx="8" fill="#fff3da"/>
    <path d="M100 86 L200 44 L300 86 Z" fill="#e2694f"/>
    <rect x="186" y="118" width="30" height="50" rx="3" fill="#8a5a3c"/><rect x="192" y="124" width="8" height="44" fill="#6f452c"/><rect x="202" y="124" width="8" height="44" fill="#6f452c"/>
    <rect x="196" y="62" width="18" height="18" rx="9" fill="#fff"/><path d="M205 71 L205 66 M205 71 L210 74" stroke="#33406b" stroke-width="2.5" stroke-linecap="round"/>
    <g fill="#8fd3ff" stroke="#fff" stroke-width="2.5"><rect x="124" y="100" width="24" height="24" rx="3"/><rect x="154" y="100" width="24" height="24" rx="3"/><rect x="224" y="100" width="24" height="24" rx="3"/><rect x="254" y="100" width="24" height="24" rx="3"/><rect x="124" y="132" width="24" height="24" rx="3"/><rect x="254" y="132" width="24" height="24" rx="3"/></g>
    <rect x="322" y="88" width="4" height="70" fill="#d9e3f5"/><path d="M326 90 h28 v18 h-28 z" fill="#fff"/><circle cx="340" cy="99" r="6" fill="#e8483c"/><path d="M334 99 a6 6 0 0 1 12 0 z" fill="#20408f"/>
    <rect x="42" y="140" width="12" height="34" rx="3" fill="#a8714a"/><circle cx="48" cy="128" r="24" fill="#54c95a"/><circle cx="66" cy="140" r="16" fill="#54c95a"/>
  `),
  park: () => S(`
    ${sky('g-park', '#7bd0ff', '#ffe9f4')}
    ${sun(52, 42)}${cloud(320, 36, 0.8)}
    <rect y="162" width="400" height="78" fill="#ffe08a"/>
    <g transform="translate(200,112)" stroke="#ff5fa2" stroke-width="7" fill="none"><circle r="64"/><circle r="36" stroke="#ffd23c" stroke-width="5"/><path d="M0 -64 V64 M-64 0 H64 M-45 -45 L45 45 M45 -45 L-45 45" stroke="#fff" stroke-width="4"/></g>
    <g><circle cx="200" cy="48" r="12" fill="#4f9dff"/><circle cx="264" cy="112" r="12" fill="#3ecfa0"/><circle cx="200" cy="176" r="12" fill="#ffd23c"/><circle cx="136" cy="112" r="12" fill="#ffa62b"/><circle cx="245" cy="67" r="11" fill="#ff8a5b"/><circle cx="245" cy="157" r="11" fill="#8b6cff"/><circle cx="155" cy="157" r="11" fill="#ff5fa2"/><circle cx="155" cy="67" r="11" fill="#4f9dff"/></g>
    <path d="M200 176 V196 M168 196 H232" stroke="#7c8ba8" stroke-width="7" stroke-linecap="round"/>
    <path d="M60 190 L90 128 L120 190 Z" fill="#4f9dff"/><path d="M90 128 V190" stroke="#fff" stroke-width="4" stroke-dasharray="6 4"/>
    <path d="M290 190 L318 132 L346 190 Z" fill="#3ecfa0"/><path d="M318 132 V190" stroke="#fff" stroke-width="4" stroke-dasharray="6 4"/>
    <g fill="#ff5fa2"><circle cx="58" cy="86" r="10"/><circle cx="46" cy="106" r="8"/><circle cx="72" cy="108" r="8"/><path d="M58 96 V132" stroke="#fff" stroke-width="2"/></g>
    <g fill="#ffd23c"><circle cx="342" cy="70" r="11"/><circle cx="330" cy="92" r="9"/><circle cx="356" cy="94" r="9"/><path d="M342 82 V120" stroke="#fff" stroke-width="2"/></g>
  `),
  beach: () => S(`
    ${sky('g-beach', '#48baff', '#e6f9ff')}
    ${sun(340, 44)}${cloud(80, 40, 0.85)}
    <rect y="122" width="400" height="60" fill="#2fb3e8"/>
    <path d="M0 128 q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#fff" stroke-width="3" fill="none" opacity=".8"/>
    <path d="M0 146 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#bff0ff" stroke-width="3" fill="none" opacity=".7"/>
    <path d="M0 182 Q100 164 200 178 T400 176 V240 H0 Z" fill="#ffe8b6"/>
    <g transform="translate(58,150)"><path d="M10 86 Q2 40 24 0" stroke="#b07a4a" stroke-width="12" fill="none" stroke-linecap="round"/><g fill="#3fbe6a"><ellipse cx="26" cy="-8" rx="42" ry="11" transform="rotate(-22 26 -8)"/><ellipse cx="26" cy="-8" rx="42" ry="11" transform="rotate(28 26 -8)"/><ellipse cx="26" cy="-4" rx="38" ry="10" transform="rotate(80 26 -4)"/><ellipse cx="22" cy="-10" rx="36" ry="10" transform="rotate(-75 22 -10)"/></g></g>
    <g transform="translate(300,128)"><rect x="-2" y="0" width="4" height="58" fill="#fff"/><path d="M-62 4 Q0 -34 62 4 Z" fill="#ff5fa2"/><path d="M-62 4 Q0 -10 62 4" fill="none" stroke="#fff" stroke-width="5"/><path d="M-40 4 L0 -22 L40 4 Z" fill="#ffd23c" opacity=".9"/></g>
    <g transform="translate(150,140)"><path d="M0 28 L40 28 L32 42 H8 Z" fill="#fff"/><rect x="16" y="-22" width="4" height="50" fill="#d9c7a3"/><path d="M20 -22 L20 16 L48 16 Z" fill="#fff"/><path d="M20 -18 L20 10 L4 10 Z" fill="#ffd23c"/></g>
    <circle cx="186" cy="212" r="14" fill="#fff"/><path d="M172 212 a14 14 0 0 1 28 0" fill="none" stroke="#e8483c" stroke-width="5"/><path d="M186 198 v28" stroke="#4f9dff" stroke-width="5"/>
  `),
  kitchen: () => S(`
    <rect width="400" height="240" fill="#fff2d8"/>
    <g stroke="#ffe3b8" stroke-width="2"><path d="M0 30 H400 M0 60 H400 M0 90 H400" /></g>
    <rect y="150" width="400" height="90" fill="#e0a96d"/>
    <g stroke="rgba(110,65,25,.25)" stroke-width="3"><path d="M0 180 H400 M0 210 H400 M100 150 V240 M240 150 V240"/></g>
    <rect x="24" y="150" width="352" height="62" rx="6" fill="#7fcfc0"/><rect x="20" y="142" width="360" height="14" rx="6" fill="#fff"/>
    <g fill="#fff"><rect x="90" y="158" width="4" height="46" rx="2"/><rect x="160" y="158" width="4" height="46" rx="2"/><rect x="230" y="158" width="4" height="46" rx="2"/><rect x="300" y="158" width="4" height="46" rx="2"/></g>
    <g transform="translate(120,112)"><rect x="-36" y="0" width="72" height="34" rx="8" fill="#3d4a6e"/><rect x="-42" y="-6" width="84" height="10" rx="5" fill="#556288"/><rect x="-5" y="-16" width="10" height="10" rx="3" fill="#fff"/><g fill="#fff" opacity=".85"><circle cx="-16" cy="-30" r="8"/><circle cx="4" cy="-42" r="10"/><circle cx="-8" cy="-56" r="7"/></g></g>
    <g transform="translate(238,118)"><ellipse cx="0" cy="0" rx="34" ry="10" fill="#3d4a6e"/><rect x="30" y="-6" width="46" height="10" rx="5" fill="#8a5a3c"/><circle cx="0" cy="-4" r="8" fill="#ffe066"/></g>
    <g transform="translate(58,66)"><rect x="-26" y="0" width="52" height="96" rx="8" fill="#bfe6ff"/><rect x="-26" y="42" width="52" height="5" fill="#fff"/><rect x="-20" y="14" width="6" height="22" rx="3" fill="#7a8aa8"/><rect x="-20" y="52" width="6" height="22" rx="3" fill="#7a8aa8"/><rect x="4" y="12" width="16" height="16" rx="3" fill="#ff8fb8"/></g>
    <g transform="translate(330,60)"><path d="M0 0 V26" stroke="#9aa7c2" stroke-width="3"/><ellipse cx="0" cy="32" rx="24" ry="7" fill="#e8483c"/><rect x="22" y="28" width="34" height="7" rx="3" fill="#8a5a3c"/></g>
    <g transform="translate(330,110)"><path d="M0 0 V22" stroke="#9aa7c2" stroke-width="3"/><ellipse cx="0" cy="28" rx="18" ry="6" fill="#3d4a6e"/><rect x="16" y="24" width="26" height="6" rx="3" fill="#8a5a3c"/></g>
    <rect x="180" y="26" width="96" height="52" rx="8" fill="#8fd3ff" stroke="#fff" stroke-width="6"/><path d="M228 26 V78" stroke="#fff" stroke-width="5"/>
  `),
  office: () => S(`
    <rect width="400" height="240" fill="#eef3ff"/>
    <rect y="160" width="400" height="80" fill="#9fb3d4"/>
    <g stroke="rgba(255,255,255,.35)" stroke-width="2"><path d="M0 190 H400 M0 220 H400 M80 160 V240 M200 160 V240 M320 160 V240"/></g>
    <rect x="250" y="30" width="120" height="90" rx="8" fill="#8fd3ff" stroke="#fff" stroke-width="7"/><path d="M310 30 V120 M250 75 H370" stroke="#fff" stroke-width="5"/>
    ${cloud(320, 56, 0.5)}
    <rect x="22" y="32" width="176" height="46" rx="11" fill="#4f7cff"/><text x="110" y="62" text-anchor="middle" font-size="17" font-weight="900" fill="#fff" font-family="sans-serif" letter-spacing="0.5">PLAY ON 3D</text>
    <g transform="translate(112,120)"><rect x="-74" y="0" width="148" height="12" rx="5" fill="#fff"/><rect x="-62" y="12" width="10" height="40" fill="#9aa7c2"/><rect x="52" y="12" width="10" height="40" fill="#9aa7c2"/><rect x="-22" y="-40" width="44" height="32" rx="4" fill="#22315a"/><rect x="-17" y="-35" width="34" height="22" rx="2" fill="#8fd3ff"/><rect x="-6" y="-8" width="12" height="8" fill="#22315a"/><rect x="34" y="-10" width="20" height="8" rx="3" fill="#ffe066"/></g>
    <g transform="translate(266,124)"><rect x="-66" y="0" width="132" height="12" rx="5" fill="#fff"/><rect x="-54" y="12" width="10" height="38" fill="#9aa7c2"/><rect x="44" y="12" width="10" height="38" fill="#9aa7c2"/><rect x="-20" y="-38" width="40" height="30" rx="4" fill="#22315a"/><rect x="-15" y="-33" width="30" height="20" rx="2" fill="#b8f0a0"/><rect x="-10" y="-8" width="10" height="6" fill="#22315a"/></g>
    <g transform="translate(346,168)"><path d="M0 0 C0 -26 10 -40 4 -56" stroke="#8a5a2b" stroke-width="5" fill="none"/><ellipse cx="6" cy="-62" rx="20" ry="8" fill="#3fbe6a" transform="rotate(-25 6 -62)"/><ellipse cx="-8" cy="-52" rx="18" ry="7" fill="#54d97a" transform="rotate(25 -8 -52)"/><rect x="-12" y="0" width="24" height="22" rx="5" fill="#e2694f"/></g>
    <g transform="translate(58,168)"><ellipse cx="0" cy="0" rx="30" ry="9" fill="#4f7cff"/><rect x="-24" y="-38" width="48" height="34" rx="8" fill="#4f7cff"/><rect x="-4" y="16" width="8" height="22" fill="#9aa7c2"/><rect x="-18" y="36" width="36" height="6" rx="3" fill="#9aa7c2"/></g>
  `),
  dokdo: () => S(`
    ${sky('g-dokdo', '#3fb0ff', '#e6f8ff')}
    ${sun(52, 42)}${cloud(310, 34, 0.75)}
    <rect y="132" width="400" height="108" fill="#2aa4e6"/>
    <g stroke="#fff" stroke-width="3" fill="none" opacity=".65"><path d="M20 160 q16 -8 32 0 t32 0"/><path d="M260 152 q16 -8 32 0 t32 0"/><path d="M120 206 q18 -8 36 0 t36 0"/><path d="M300 196 q16 -8 32 0 t32 0"/></g>
    <g transform="translate(128,150)"><path d="M-46 0 Q-42 -44 -24 -62 L10 -86 L40 -58 Q56 -40 58 0 Z" fill="#8f9bb3"/><path d="M-44 -8 Q-36 -40 -20 -52 L6 -68 L16 -54 Q-16 -40 -22 -8 Z" fill="#7c89a3"/><ellipse cx="8" cy="-86" rx="30" ry="13" fill="#62c95a"/><path d="M14 -96 V-126" stroke="#fff" stroke-width="3"/><path d="M14 -126 h22 v11 h-22 z" fill="#e8483c"/><circle cx="20" cy="-120.5" r="3.6" fill="#fff"/><path d="M17 -120.5 a3.6 3.6 0 0 1 7 0 z" fill="#20408f"/></g>
    <g transform="translate(258,146)"><path d="M-34 4 Q-30 -30 -16 -46 L8 -66 L30 -44 Q46 -26 48 4 Z" fill="#9aa6bd"/><path d="M-32 -4 Q-26 -28 -12 -40 L4 -52 L12 -42 Q-10 -26 -14 -4 Z" fill="#7c89a3"/><ellipse cx="6" cy="-66" rx="22" ry="10" fill="#54be4e"/><g transform="translate(-4,-66)"><rect x="-8" y="-44" width="16" height="44" rx="3" fill="#fff"/><rect x="-9" y="-34" width="18" height="7" fill="#e8483c"/><rect x="-9" y="-18" width="18" height="7" fill="#e8483c"/><rect x="-8" y="-54" width="16" height="11" rx="2" fill="#ffe066"/><path d="M-10 -54 L0 -66 L10 -54 Z" fill="#e8483c"/></g></g>
    <g transform="translate(200,58)"><rect x="-72" y="-24" width="144" height="44" rx="12" fill="#e8483c" stroke="#ffe066" stroke-width="5"/><g transform="translate(-48,0) rotate(33.69) scale(.24)"><circle r="24" fill="#ffffff"/><circle r="24" fill="#cd2e3a"/><path d="M0 0a12 12 0 1124 0 24 24 0 11-48 0 12 12 0 1024 0" fill="#0047a0"/></g><text x="8" y="7" text-anchor="middle" font-size="21" font-weight="900" fill="#fff" font-family="sans-serif">독도 행사</text></g>
    <g stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"><path d="M70 110 q10 -10 20 0 q10 -10 20 0"/><path d="M320 96 q8 -8 16 0 q8 -8 16 0"/></g>
    <g transform="translate(330,150)"><path d="M-30 20 H30 L22 36 H-22 Z" fill="#fff"/><rect x="-2" y="-20" width="6" height="42" fill="#d9c7a3"/><path d="M4 -20 V14 H32 Z" fill="#fff"/></g>
  `),

  // ---- 게임 카드 ----
  run100: () => S(`
    ${sky('g-r100', '#6ec6ff', '#dff3ff')}${sun(342, 38)}
    <rect y="110" width="400" height="130" fill="#86d867"/>
    <path d="M150 240 L196 104 H244 L300 240 Z" fill="#e2694f"/>
    <g stroke="#fff" stroke-width="4"><path d="M178 240 L210 104"/><path d="M222 240 L222 104"/><path d="M270 240 L234 104"/></g>
    <g stroke="#fff" stroke-width="8" stroke-linecap="round"><rect x="190" y="70" width="7" height="42" rx="3" fill="#fff" stroke="none"/><rect x="240" y="70" width="7" height="42" rx="3" fill="#fff" stroke="none"/><rect x="184" y="62" width="70" height="14" rx="7" fill="#ffd23c" stroke="none"/></g>
    <g transform="translate(222,168)"><circle cx="0" cy="-30" r="14" fill="#ffd9b3"/><path d="M-14 -40 a14 14 0 0 1 28 0 z" fill="#3d2b23"/><path d="M0 -16 V12" stroke="#ff8a5b" stroke-width="14" stroke-linecap="round"/><path d="M-4 12 L-20 36 M4 12 L18 34" stroke="#3d4a6e" stroke-width="8" stroke-linecap="round"/><path d="M-2 -8 L-24 -2 M2 -8 L24 -20" stroke="#ff8a5b" stroke-width="8" stroke-linecap="round"/></g>
    <path d="M140 96 l14 0 M248 96 l14 0" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  `),
  hurdle: () => S(`
    ${sky('g-hurdle', '#ffd98a', '#fff3d6')}${cloud(66, 40, 0.7)}
    <rect y="120" width="400" height="120" fill="#86d867"/>
    <path d="M60 240 L150 108 H330 L360 240 Z" fill="#e2694f"/>
    <g stroke="#fff" stroke-width="4"><path d="M130 240 L176 108"/><path d="M245 240 L238 108"/><path d="M300 240 L286 108"/></g>
    <g><rect x="150" y="128" width="6" height="50" fill="#fff"/><rect x="228" y="128" width="6" height="50" fill="#fff"/><rect x="146" y="124" width="92" height="14" rx="4" fill="#ffa62b"/><rect x="146" y="140" width="92" height="7" fill="#fff"/></g>
    <g transform="translate(214,102)"><circle cx="0" cy="-24" r="13" fill="#ffd9b3"/><path d="M-13 -34 a13 13 0 0 1 26 0 z" fill="#3d2b23"/><path d="M0 -10 V14" stroke="#4f9dff" stroke-width="13" stroke-linecap="round"/><path d="M-2 14 L-22 30 M2 14 L20 26" stroke="#3d4a6e" stroke-width="8" stroke-linecap="round"/><path d="M-2 -4 L-24 -22 M2 -4 L26 -14" stroke="#4f9dff" stroke-width="8" stroke-linecap="round"/></g>
    <circle cx="330" cy="60" r="24" fill="#fff" stroke="#4f9dff" stroke-width="5"/><text x="330" y="70" text-anchor="middle" font-size="28" font-weight="900" fill="#4f9dff" font-family="sans-serif">?</text>
  `),
  relay: () => S(`
    ${sky('g-relay', '#8fd0ff', '#e8f7ff')}${sun(54, 40)}
    <rect y="128" width="400" height="112" fill="#86d867"/>
    <path d="M40 240 L140 112 H340 L370 240 Z" fill="#e2694f"/>
    <g stroke="#fff" stroke-width="4"><path d="M112 240 L164 112"/><path d="M240 240 L240 112"/><path d="M310 240 L290 112"/></g>
    <rect x="170" y="112" width="92" height="16" fill="#ffe066" opacity=".8"/>
    <g transform="translate(176,164)"><circle cx="0" cy="-28" r="13" fill="#ffd9b3"/><path d="M-13 -38 a13 13 0 0 1 26 0 z" fill="#3d2b23"/><path d="M0 -14 V12" stroke="#ff8a5b" stroke-width="13" stroke-linecap="round"/><path d="M-2 12 L-20 34 M2 12 L18 32" stroke="#3d4a6e" stroke-width="8" stroke-linecap="round"/><path d="M2 -6 L28 -14" stroke="#ff8a5b" stroke-width="8" stroke-linecap="round"/></g>
    <g transform="rotate(-28 262 150)"><rect x="232" y="140" width="60" height="16" rx="8" fill="#ffd23c"/><rect x="256" y="140" width="12" height="16" fill="#4f9dff"/></g>
    <g transform="translate(288,178)"><circle cx="0" cy="-26" r="12" fill="#ffd9b3"/><path d="M-12 -36 a12 12 0 0 1 24 0 z" fill="#3d2b23"/><path d="M0 -13 V12" stroke="#4f9dff" stroke-width="13" stroke-linecap="round"/><path d="M-2 12 L-18 32 M2 12 L16 30" stroke="#3d4a6e" stroke-width="8" stroke-linecap="round"/></g>
    <circle cx="330" cy="58" r="20" fill="#ffd23c" stroke="#fff" stroke-width="5"/><text x="330" y="67" text-anchor="middle" font-size="22" font-weight="900" fill="#b8860b" font-family="sans-serif">1</text>
  `),
  gourd: () => S(`
    ${sky('g-gourd', '#ffe08a', '#fff6e0')}
    <rect y="176" width="400" height="64" fill="#8ad96b"/>
    <rect x="36" y="26" width="328" height="12" rx="6" fill="#c98a54"/>
    <g stroke="#8a5a2c" stroke-width="3"><path d="M110 38 V74"/><path d="M200 38 V58"/><path d="M290 38 V72"/></g>
    <g transform="translate(110,102)"><ellipse cx="0" cy="0" rx="34" ry="38" fill="#ff9a2b"/><rect x="-6" y="-46" width="12" height="14" rx="4" fill="#7a9a3a"/><path d="M-18 -4 q18 8 36 0" stroke="#fff0c9" stroke-width="4" fill="none"/></g>
    <g transform="translate(200,86)"><ellipse cx="0" cy="0" rx="34" ry="38" fill="#ff7a3c"/><rect x="-6" y="-46" width="12" height="14" rx="4" fill="#7a9a3a"/><path d="M-18 -4 q18 8 36 0" stroke="#fff0c9" stroke-width="4" fill="none"/><path d="M4 -28 l8 16 l-10 8 l8 14" stroke="#7a3b1e" stroke-width="4" fill="none"/></g>
    <g transform="translate(290,100)"><ellipse cx="0" cy="0" rx="34" ry="38" fill="#ffd23c"/><rect x="-6" y="-46" width="12" height="14" rx="4" fill="#7a9a3a"/><path d="M-18 -4 q18 8 36 0" stroke="#fff0c9" stroke-width="4" fill="none"/></g>
    <circle cx="168" cy="168" r="18" fill="#4f9dff"/><circle cx="162" cy="162" r="5" fill="#fff" opacity=".8"/>
    <path d="M140 190 q28 -18 56 0" stroke="#fff" stroke-width="4" fill="none" stroke-dasharray="4 8" stroke-linecap="round"/>
    <g transform="translate(200,60)"><path d="M-24 -10 l10 0 l-6 -14 l14 16 l10 0 l-6 -14 l14 16 l6 0" stroke="#ffe066" stroke-width="5" fill="none" stroke-linejoin="round"/></g>
    <g fill="#ff5fa2"><circle cx="52" cy="42" r="8"/><circle cx="348" cy="42" r="8"/><circle cx="70" cy="26" r="6"/><circle cx="330" cy="26" r="6"/></g>
  `),
  escape: () => S(`
    <rect width="400" height="240" fill="#2a2350"/>
    <rect x="0" y="186" width="400" height="54" fill="#4a3f7a"/>
    <g opacity=".5"><circle cx="60" cy="60" r="3" fill="#ffe066"/><circle cx="340" cy="40" r="2.5" fill="#ffe066"/><circle cx="300" cy="90" r="2" fill="#8fd3ff"/><circle cx="90" cy="120" r="2" fill="#ff8fb8"/></g>
    <rect x="128" y="52" width="144" height="170" rx="10" fill="#c98a54" stroke="#8a5a3c" stroke-width="8"/>
    <rect x="148" y="78" width="104" height="54" rx="6" fill="#b87a48"/><rect x="148" y="142" width="104" height="54" rx="6" fill="#b87a48"/>
    <circle cx="232" cy="140" r="10" fill="#ffd23c"/>
    <g transform="translate(200,28)"><rect x="-46" y="-22" width="92" height="40" rx="14" fill="#35e07a"/><text x="0" y="6" text-anchor="middle" font-size="20" font-weight="900" fill="#0d5a2c" font-family="sans-serif">OPEN!</text></g>
    <g transform="translate(60,170) rotate(-20)"><circle cx="0" cy="-20" r="14" fill="none" stroke="#ffd23c" stroke-width="8"/><rect x="-5" y="-8" width="10" height="42" rx="4" fill="#ffd23c"/><rect x="5" y="20" width="14" height="8" rx="3" fill="#ffd23c"/><rect x="5" y="4" width="10" height="8" rx="3" fill="#ffd23c"/></g>
    <g transform="translate(338,168) rotate(18)"><circle cx="0" cy="-20" r="14" fill="none" stroke="#8fd3ff" stroke-width="8"/><rect x="-5" y="-8" width="10" height="42" rx="4" fill="#8fd3ff"/><rect x="5" y="20" width="14" height="8" rx="3" fill="#8fd3ff"/></g>
  `),
};

export function spaceArt(id) { return (ART[id] || ART.school)(); }
export function gameArt(id) { return (ART[id] || ART.run100)(); }

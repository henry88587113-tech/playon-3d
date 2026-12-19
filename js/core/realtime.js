// PLAY ON 3D — 실시간 통신 어댑터 (1차: 같은 기기/같은 브라우저 탭끼리 BroadcastChannel)
// 2차에서 Firebase Realtime Database 또는 Colyseus 서버로 갈아끼울 수 있도록 인터페이스를 분리했습니다.
// 현재 1차 프로토타입은 adapter = 'local' 로 동작하며 서버 비용이 0원입니다.

export const ADAPTER_INFO = {
  local: {
    id: 'local',
    label: '로컬 모드 (1차 프로토타입)',
    description: '이 기기의 브라우저에 플레이 기록을 저장하고, 같은 브라우저의 탭끼리만 실시간으로 동기화합니다. 서버 비용 0원.',
  },
  firebase: {
    id: 'firebase',
    label: 'Firebase 실시간 DB (2차 예정)',
    ready: false,
    description: '기관별 방·학생 30명 동시 접속·실시간 순위를 위한 어댑터 자리입니다. 지금은 연결되어 있지 않습니다.',
  },
  colyseus: {
    id: 'colyseus',
    label: 'Colyseus 게임 서버 (2차 예정)',
    ready: false,
    description: '3D 캐릭터 위치 동기화와 게임 판정을 서버 기준으로 처리하기 위한 어댑터 자리입니다. 지금은 연결되어 있지 않습니다.',
  },
};

class LocalAdapter {
  constructor() {
    this.id = 'local';
    this.channel = null;
    this.handlers = [];
    this.roomCode = null;
  }
  connect(roomCode, onEvent) {
    this.roomCode = roomCode;
    this.handlers.push(onEvent);
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel('p3d-room-' + roomCode);
        this.channel.onmessage = (e) => {
          this.handlers.forEach((fn) => { try { fn(e.data); } catch (_) {} });
        };
      } catch (_) { this.channel = null; }
    }
    return true;
  }
  send(event) {
    if (!this.channel) return;
    try { this.channel.postMessage({ ...event, code: this.roomCode, ts: Date.now() }); } catch (_) {}
  }
  close() {
    if (this.channel) { try { this.channel.close(); } catch (_) {} }
    this.channel = null;
    this.handlers = [];
  }
}

class PlannedAdapter {
  constructor(id) { this.id = id; this.connected = false; }
  connect() {
    // 2차 개발에서 구현: Firebase SDK 초기화 / Colyseus 클라이언트 접속
    console.info(`[PLAY ON 3D] '${this.id}' 어댑터는 2차 개발 예정입니다. 현재는 로컬 모드로 동작합니다.`);
    return false;
  }
  send() {}
  close() { this.connected = false; }
}

export function createRealtime(adapterId = 'local') {
  if (adapterId === 'firebase' || adapterId === 'colyseus') return new PlannedAdapter(adapterId);
  return new LocalAdapter();
}

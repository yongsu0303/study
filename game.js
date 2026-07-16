/**
 * Neon Breakout - Game Logic (Synthwave Edition)
 */

// ==========================================================================
// 1. 오디오 합성 엔진 (Web Audio API)
// ==========================================================================
class SynthAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterVolume = null;
  }

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterVolume = this.ctx.createGain();
      this.masterVolume.gain.setValueAtTime(0.3, this.ctx.currentTime); // 볼륨 30%
      this.masterVolume.connect(this.ctx.destination);
    } catch (e) {
      console.warn("Web Audio API is not supported in this browser", e);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterVolume) {
      this.masterVolume.gain.setValueAtTime(this.muted ? 0 : 0.3, this.ctx ? this.ctx.currentTime : 0);
    }
    return this.muted;
  }

  // 패들 충돌 사운드 (짧게 튕기는 느낌)
  playHitPaddle() {
    if (!this.ctx || this.muted) return;
    this.ctx.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(this.masterVolume);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.12);
  }

  // 벽돌 충돌 사운드 (강도에 따라 음역대 변화)
  playHitBrick(strength) {
    if (!this.ctx || this.muted) return;
    this.ctx.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // 단단할수록 묵직한 소리, 약할수록 하이톤
    const baseFreq = strength === 3 ? 200 : strength === 2 ? 350 : 500;
    osc.type = strength === 3 ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.15);

    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);

    osc.connect(gain);
    gain.connect(this.masterVolume);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.16);
  }

  // 폭발음 (폭발 벽돌 전용)
  playExplosion() {
    if (!this.ctx || this.muted) return;
    this.ctx.resume();

    // 노이즈 버퍼 생성 (폭발적인 사운드)
    const bufferSize = this.ctx.sampleRate * 0.35; // 0.35초 분량
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    // 로우패스 필터로 웅장한 폭발음 표현
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1000, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.3);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.8, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.35);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterVolume);

    noise.start();
    noise.stop(this.ctx.currentTime + 0.35);
  }

  // 아이템 획득 사운드 (신나게 상승하는 코드음)
  playPowerUp() {
    if (!this.ctx || this.muted) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.00, 523.25]; // C E G C (상승 코드)
    
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.3, now + idx * 0.06 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.06 + 0.2);
      
      osc.connect(gain);
      gain.connect(this.masterVolume);
      
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.22);
    });
  }

  // 레이저 발사음
  playLaser() {
    if (!this.ctx || this.muted) return;
    this.ctx.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, this.ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(this.masterVolume);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.09);
  }

  // 공 추락(목숨 잃음) 사운드 (하강하는 슬픈 디스코드)
  playLifeLost() {
    if (!this.ctx || this.muted) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(220, now);
    osc1.frequency.linearRampToValueAtTime(80, now + 0.5);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(225, now); // 약간의 디튜닝 효과
    osc2.frequency.linearRampToValueAtTime(82, now + 0.5);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.masterVolume);

    osc1.start();
    osc2.start();
    osc1.stop(now + 0.5);
    osc2.stop(now + 0.5);
  }

  // 레벨 클리어 (화려한 엔딩 팡파르)
  playLevelComplete() {
    if (!this.ctx || this.muted) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const melody = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]; // C D E G A C
    
    melody.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.08 + 0.3);
      
      osc.connect(gain);
      gain.connect(this.masterVolume);
      
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.32);
    });
  }

  // 게임 오버 (묵직한 단조 코드 사운드)
  playGameOver() {
    if (!this.ctx || this.muted) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const chords = [196.00, 233.08, 293.66]; // G Bb D (G minor chord)
    
    chords.forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq - 30, now + 1.2);
      
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 1.2);
      
      osc.connect(gain);
      gain.connect(this.masterVolume);
      
      osc.start();
      osc.stop(now + 1.25);
    });
  }
}

const audio = new SynthAudioEngine();

// ==========================================================================
// 2. 레벨 데이터 구성 (1 ~ 5 레벨)
// ==========================================================================
// 벽돌 타입: 1 (일반, 블루/그린), 2 (균열 벽돌, 옐로우), 3 (강화 벽돌, 오렌지/레드), 9 (폭발 벽돌, 핑크)
const LEVEL_LAYOUTS = [
  // 레벨 1: 정갈한 일렬 구조
  [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 0]
  ],
  // 레벨 2: 다이아몬드 패턴 & 균열 벽돌
  [
    [0, 0, 0, 2, 2, 2, 2, 0, 0, 0],
    [0, 0, 2, 1, 1, 1, 1, 2, 0, 0],
    [0, 2, 1, 1, 9, 9, 1, 1, 2, 0],
    [0, 0, 2, 1, 1, 1, 1, 2, 0, 0],
    [0, 0, 0, 2, 2, 2, 2, 0, 0, 0]
  ],
  // 레벨 3: 우주선(스페이스 인베이더) 형상 & 강화 벽돌
  [
    [3, 0, 0, 0, 0, 0, 0, 0, 0, 3],
    [0, 3, 2, 2, 2, 2, 2, 2, 3, 0],
    [2, 2, 1, 1, 1, 1, 1, 1, 2, 2],
    [9, 0, 1, 9, 1, 1, 9, 1, 0, 9],
    [3, 3, 0, 0, 3, 3, 0, 0, 3, 3]
  ],
  // 레벨 4: 체커보드 패턴 & 폭발 연쇄 반응
  [
    [9, 1, 9, 1, 9, 1, 9, 1, 9, 1],
    [1, 2, 1, 2, 1, 2, 1, 2, 1, 2],
    [3, 1, 3, 1, 9, 9, 1, 3, 1, 3],
    [1, 2, 1, 2, 1, 2, 1, 2, 1, 2],
    [9, 1, 9, 1, 9, 1, 9, 1, 9, 1]
  ],
  // 레벨 5: 최후의 요새 (외곽 요새화 및 내부 폭탄 밀집)
  [
    [3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
    [3, 9, 2, 2, 9, 9, 2, 2, 9, 3],
    [3, 2, 1, 1, 2, 2, 1, 1, 2, 3],
    [3, 2, 1, 9, 3, 3, 9, 1, 2, 3],
    [3, 9, 2, 2, 9, 9, 2, 2, 9, 3],
    [3, 3, 3, 3, 3, 3, 3, 3, 3, 3]
  ]
];

// ==========================================================================
// 3. 게임 매니저 및 상태 정의
// ==========================================================================
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// 게임 상태 정수 정의
const STATE_START = 0;
const STATE_PLAYING = 1;
const STATE_PAUSED = 2;
const STATE_GAMEOVER = 3;
const STATE_CLEAR = 4;

let gameState = STATE_START;

// 게임 시스템 스탯
let score = 0;
let highScore = parseInt(localStorage.getItem('neon_breakout_high_score')) || 0;
let level = 1;
let lives = 3;

// 화면 흔들림(Screen Shake) 효과
let shakeIntensity = 0;
let shakeDecay = 0.9;
let shakeX = 0;
let shakeY = 0;

// ==========================================================================
// 4. 엔티티 객체 정의 (Paddle, Ball, Bricks, Power-ups, Particles, Lasers)
// ==========================================================================

// 패들 객체
const paddle = {
  x: canvas.width / 2 - 45,
  y: canvas.height - 40,
  width: 90,
  targetWidth: 90, // 아이템 효과로 가로 조절 시 부드러운 전환을 위함
  height: 12,
  speed: 8,
  color: '#00f0ff',
  laserDuration: 0,  // 레이저 발사 가능 잔여 시간(프레임 단위)
  laserCooldown: 0,  // 레이저 연사 쿨다운
  
  // 키 조작 상태
  isLeftPressed: false,
  isRightPressed: false,

  update() {
    // 키보드 조작 이동
    if (this.isLeftPressed) {
      this.x -= this.speed;
    }
    if (this.isRightPressed) {
      this.x += this.speed;
    }

    // 화면 경계 이탈 방지
    if (this.x < 0) this.x = 0;
    if (this.x + this.width > canvas.width) this.x = canvas.width - this.width;

    // 패들 길이 부드러운 보간 업데이트
    this.width += (this.targetWidth - this.width) * 0.1;

    // 레이저 버프 및 쿨다운 업데이트
    if (this.laserDuration > 0) {
      this.laserDuration--;
      if (this.laserCooldown > 0) this.laserCooldown--;
    } else {
      this.color = '#00f0ff'; // 기본 네온 블루
    }
  },

  draw() {
    ctx.save();
    
    // 네온 글로우 효과 설정
    ctx.shadowBlur = 15;
    ctx.shadowColor = this.color;
    ctx.fillStyle = this.color;

    // 둥근 사각형 패들 그리기
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, 6);
    ctx.fill();

    // 레이저 슈터 아이템 활성화 시 포탑 그리기
    if (this.laserDuration > 0) {
      ctx.shadowColor = '#ff007f';
      ctx.fillStyle = '#ff007f';
      // 좌측 포탑
      ctx.fillRect(this.x, this.y - 6, 6, 6);
      // 우측 포탑
      ctx.fillRect(this.x + this.width - 6, this.y - 6, 6, 6);
    }
    
    ctx.restore();
  },

  shoot() {
    if (this.laserDuration > 0 && this.laserCooldown === 0) {
      lasers.push({
        x: this.x + 3,
        y: this.y - 8,
        vy: -7,
        color: '#ff007f'
      });
      lasers.push({
        x: this.x + this.width - 9,
        y: this.y - 8,
        vy: -7,
        color: '#ff007f'
      });
      this.laserCooldown = 15; // 0.25초 쿨다운 (60fps 기준 15프레임)
      audio.playLaser();
    }
  }
};

// 공 객체 목록 (Multi-ball 기능을 위해 배열로 관리)
let balls = [];

function createBall(x, y, launch = false) {
  return {
    x: x,
    y: y,
    radius: 7,
    vx: launch ? (Math.random() * 4 - 2) : 0,
    vy: launch ? -5.5 : 0,
    baseSpeed: 5.5,
    speedMultiplier: 1.0,
    color: '#39ff14', // 형광 네온 그린
    isLaunched: !launch ? false : true,
    trail: [], // 잔상 효과 배열

    update() {
      // 발사되지 않았다면 패들 위에 고정
      if (!this.isLaunched) {
        this.x = paddle.x + paddle.width / 2;
        this.y = paddle.y - this.radius - 2;
        return;
      }

      // 속도 보정 (속도 누적으로 무한 폭주 방지 및 슬로우 버프 지원)
      const currentSpeed = this.baseSpeed * this.speedMultiplier;
      const angle = Math.atan2(this.vy, this.vx);
      this.vx = Math.cos(angle) * currentSpeed;
      this.vy = Math.sin(angle) * currentSpeed;

      // 움직임 반영
      this.x += this.vx;
      this.y += this.vy;

      // 잔상 기록
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 8) {
        this.trail.shift();
      }

      // 좌우 벽 충돌
      if (this.x - this.radius < 0) {
        this.x = this.radius;
        this.vx = -this.vx;
        audio.playHitPaddle(); // 가벼운 튕김 소리
      } else if (this.x + this.radius > canvas.width) {
        this.x = canvas.width - this.radius;
        this.vx = -this.vx;
        audio.playHitPaddle();
      }

      // 천장 충돌
      if (this.y - this.radius < 0) {
        this.y = this.radius;
        this.vy = -this.vy;
        audio.playHitPaddle();
      }
    },

    draw() {
      ctx.save();
      
      // 1. 잔상(꼬리) 그리기
      this.trail.forEach((pos, idx) => {
        const alpha = (idx / this.trail.length) * 0.25;
        ctx.fillStyle = this.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, this.radius * (idx / this.trail.length), 0, Math.PI * 2);
        ctx.fill();
      });

      // 2. 메인 공 그리기
      ctx.globalAlpha = 1.0;
      ctx.shadowBlur = 12;
      ctx.shadowColor = this.color;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.restore();
    }
  };
}

// 초기화 시 기본 공 하나 탑재
balls.push(createBall(paddle.x + paddle.width / 2, paddle.y - 9));

// 벽돌 배열 및 그리기 관련 설정
let bricks = [];
const brickWidth = 70;
const brickHeight = 22;
const brickPadding = 6;
const brickOffsetTop = 60;
const brickOffsetLeft = 25;

// 벽돌 상태 맵 생성 함수
function loadLevel(levelNum) {
  bricks = [];
  const layout = LEVEL_LAYOUTS[levelNum - 1];
  for (let r = 0; r < layout.length; r++) {
    for (let c = 0; c < layout[r].length; c++) {
      const typeValue = layout[r][c];
      if (typeValue > 0) {
        const brickX = c * (brickWidth + brickPadding) + brickOffsetLeft;
        const brickY = r * (brickHeight + brickPadding) + brickOffsetTop;
        
        let strength = 1;
        let color = '#00f0ff'; // 파랑 (일반)
        
        if (typeValue === 2) {
          strength = 2;
          color = '#ffea00'; // 노랑 (균열)
        } else if (typeValue === 3) {
          strength = 3;
          color = '#ff4d00'; // 오렌지/레드 (철갑)
        } else if (typeValue === 9) {
          strength = 1;
          color = '#ff007f'; // 핫핑크 (폭발형)
        }

        bricks.push({
          x: brickX,
          y: brickY,
          w: brickWidth,
          h: brickHeight,
          strength: strength,
          maxStrength: strength,
          color: color,
          type: typeValue, // 1: 일반, 2: 단단한 벽돌, 3: 강화 벽돌, 9: 폭발 벽돌
          alive: true
        });
      }
    }
  }
}

// 아이템 클래스 및 배열
let powerUps = [];
const POWERUP_TYPES = {
  MULTI_BALL: { symbol: '🌟', color: '#39ff14', text: 'MULTI-BALL' },
  EXPAND_PADDLE: { symbol: '📏', color: '#00f0ff', text: 'EXPAND' },
  SHIELD: { symbol: '🛡️', color: '#9d4edd', text: 'SHIELD' },
  SLOW_BALL: { symbol: '⚡', color: '#ffea00', text: 'SLOW-MOTION' },
  LASER: { symbol: '🔫', color: '#ff007f', text: 'LASER CANNON' }
};

function dropPowerUp(x, y) {
  // 18%의 확률로 아이템 드롭
  if (Math.random() > 0.18) return;
  
  const types = Object.keys(POWERUP_TYPES);
  const selectedType = types[Math.floor(Math.random() * types.length)];
  
  powerUps.push({
    x: x + brickWidth / 2,
    y: y + brickHeight / 2,
    vy: 2.2,
    radius: 12,
    type: selectedType,
    color: POWERUP_TYPES[selectedType].color,
    symbol: POWERUP_TYPES[selectedType].symbol
  });
}

// 임시 안전 보호막(Shield) 활성화 상태
let isShieldActive = false;

// 파티클(파편/불꽃 이펙트) 배열
let particles = [];

function createExplosionParticles(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 4 + 1.5;
    particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: Math.random() * 3 + 1,
      color: color,
      alpha: 1.0,
      decay: Math.random() * 0.03 + 0.015
    });
  }
}

// 레이저 발사체 배열
let lasers = [];

// ==========================================================================
// 5. 핵심 충돌 물리 시스템 (Collision Engine)
// ==========================================================================
function checkCollisions() {
  // 1. 공과 패들 충돌
  balls.forEach(ball => {
    if (!ball.isLaunched) return;

    // 패들의 윗선과 옆선을 아우르는 간이 충돌 박스 검증
    if (ball.y + ball.radius >= paddle.y && 
        ball.y - ball.radius <= paddle.y + paddle.height &&
        ball.x + ball.radius >= paddle.x && 
        ball.x - ball.radius <= paddle.x + paddle.width) {
      
      // 공이 패들 윗부분에서 내려오는 중일 때만 반사 (밑에서 들어오는 충돌 스킵)
      if (ball.vy > 0) {
        ball.y = paddle.y - ball.radius; // 겹침 강제 제거
        
        // 반사 각도 조절: 충돌한 위치가 패들의 중앙에서 얼마나 떨어져 있는지 확인
        const paddleCenter = paddle.x + paddle.width / 2;
        const relativeX = ball.x - paddleCenter;
        
        // 정규화된 값 (-1 ~ 1)
        const normalizedX = relativeX / (paddle.width / 2);
        
        // 최대 반사각: 60도
        const maxAngle = Math.PI / 3;
        const bounceAngle = normalizedX * maxAngle;
        
        const currentSpeed = ball.baseSpeed * ball.speedMultiplier;
        ball.vx = Math.sin(bounceAngle) * currentSpeed;
        ball.vy = -Math.cos(bounceAngle) * currentSpeed;

        audio.playHitPaddle();
        createExplosionParticles(ball.x, ball.y, '#00f0ff', 6);
      }
    }
  });

  // 2. 공과 벽돌 충돌
  balls.forEach(ball => {
    if (!ball.isLaunched) return;

    bricks.forEach(brick => {
      if (!brick.alive) return;

      // 벽돌 영역의 가장 가까운 점 계산 (AABB vs Circle Collision)
      const closestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.w));
      const closestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.h));

      const distX = ball.x - closestX;
      const distY = ball.y - closestY;
      const distanceSquared = (distX * distX) + (distY * distY);

      if (distanceSquared < ball.radius * ball.radius) {
        // 충돌 방향 파악 후 반사
        // 원형 충돌 지점이 수평에 가까운가, 수직에 가까운가?
        const overlapX = ball.radius - Math.abs(distX);
        const overlapY = ball.radius - Math.abs(distY);

        // 정교한 면충돌 물리 반사
        if (closestX === brick.x || closestX === brick.x + brick.w) {
          // 좌우 측면 충돌
          ball.vx = -ball.vx;
          ball.x += distX > 0 ? overlapX : -overlapX;
        } else {
          // 상하 충돌
          ball.vy = -ball.vy;
          ball.y += distY > 0 ? overlapY : -overlapY;
        }

        // 벽돌 파손 처리
        handleBrickHit(brick);
      }
    });
  });

  // 3. 레이저와 벽돌 충돌
  for (let l = lasers.length - 1; l >= 0; l--) {
    const laser = lasers[l];
    let laserRemoved = false;

    for (let b = 0; b < bricks.length; b++) {
      const brick = bricks[b];
      if (!brick.alive) continue;

      if (laser.x >= brick.x && laser.x <= brick.x + brick.w &&
          laser.y >= brick.y && laser.y <= brick.y + brick.h) {
        
        // 레이저 삭제
        lasers.splice(l, 1);
        laserRemoved = true;

        // 벽돌 손상
        handleBrickHit(brick);
        break;
      }
    }

    if (!laserRemoved) {
      // 캔버스 이탈 처리
      if (laser.y < 0) {
        lasers.splice(l, 1);
      }
    }
  }

  // 4. 아이템 획득 검사
  for (let i = powerUps.length - 1; i >= 0; i--) {
    const item = powerUps[i];
    
    // 패들과 충돌
    if (item.y + item.radius >= paddle.y && 
        item.y - item.radius <= paddle.y + paddle.height &&
        item.x >= paddle.x && 
        item.x <= paddle.x + paddle.width) {
      
      // 아이템 버프 활성화
      activatePowerUp(item.type);
      audio.playPowerUp();
      
      // 플래시 효과 및 텍스트 알림용 파티클
      createExplosionParticles(item.x, item.y, item.color, 15);
      
      powerUps.splice(i, 1);
      continue;
    }

    // 화면 바닥 아래로 낙하 시 제거
    if (item.y - item.radius > canvas.height) {
      powerUps.splice(i, 1);
    }
  }

  // 5. 낙하(데스) 판정 & 보호막(Shield) 작동
  for (let b = balls.length - 1; b >= 0; b--) {
    const ball = balls[b];
    if (ball.y - ball.radius > canvas.height) {
      // 멀티볼 상태라면 현재 떨어진 공만 제거
      if (balls.length > 1) {
        balls.splice(b, 1);
      } else {
        // 공이 단 하나뿐일 때 바닥에 추락
        if (isShieldActive) {
          // 안전 실드가 지켜줌
          isShieldActive = false;
          ball.vy = -Math.abs(ball.vy);
          ball.y = canvas.height - 30; // 보호막 라인에서 반사
          audio.playHitPaddle();
          shakeIntensity = 5; // 충격 진동
          createExplosionParticles(ball.x, canvas.height - 10, '#9d4edd', 20);
        } else {
          // 사망 처리
          handleLifeLost();
        }
      }
    }
  }
}

// 벽돌이 손상되었을 때의 공통 로직
function handleBrickHit(brick) {
  brick.strength--;
  score += 100 * level;
  updateHUD();

  if (brick.strength <= 0) {
    brick.alive = false;
    audio.playHitBrick(1);
    
    // 폭발 불꽃 생성
    createExplosionParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, brick.color, 16);
    
    // 1. 폭발형 벽돌인 경우 주변 초토화
    if (brick.type === 9) {
      triggerExplosionBrick(brick);
    }

    // 2. 아이템 드롭 시도
    dropPowerUp(brick.x, brick.y);

    // 3. 레벨 클리어 요건 충족 검사
    checkLevelClear();
  } else {
    // 맞았으나 파괴되지 않은 경우
    audio.playHitBrick(brick.strength + 1);
    createExplosionParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, brick.color, 4);
    
    // 강화 벽돌 손상 시 색상 변경(어두워지거나 금가는 느낌 연출을 위해 임시로 색상 피드백)
    if (brick.strength === 1) {
      brick.color = '#00f0ff'; // 붉은 벽돌이 부서져 일반 푸른 벽돌화
    } else if (brick.strength === 2) {
      brick.color = '#ffea00'; // 노랑화
    }
  }
}

// 폭발형 벽돌 터트리기 (주변 8방향 벽돌 일괄 격파)
function triggerExplosionBrick(originBrick) {
  audio.playExplosion();
  shakeIntensity = 12; // 강한 흔들림 효과
  
  // 충격 범위 픽셀 (벽돌 중심 기준 110픽셀 반경)
  const originCX = originBrick.x + originBrick.w / 2;
  const originCY = originBrick.y + originBrick.h / 2;
  const radiusExplosion = 110;

  bricks.forEach(brick => {
    if (!brick.alive) return;
    
    const brickCX = brick.x + brick.w / 2;
    const brickCY = brick.y + brick.h / 2;
    
    const dx = brickCX - originCX;
    const dy = brickCY - originCY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance <= radiusExplosion) {
      // 1회 바로 타격 판정
      brick.strength--;
      if (brick.strength <= 0) {
        brick.alive = false;
        createExplosionParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, brick.color, 12);
        dropPowerUp(brick.x, brick.y);
      } else {
        createExplosionParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, brick.color, 4);
        if (brick.strength === 1) brick.color = '#00f0ff';
        else if (brick.strength === 2) brick.color = '#ffea00';
      }
    }
  });
}

// 레벨 클리어 검사
function checkLevelClear() {
  const activeBricks = bricks.filter(b => b.alive);
  if (activeBricks.length === 0) {
    if (level < LEVEL_LAYOUTS.length) {
      // 다음 레벨 진행
      level++;
      audio.playLevelComplete();
      
      // 모든 진행도 초기화 및 다음 맵 로드
      powerUps = [];
      lasers = [];
      isShieldActive = false;
      
      // 공 초기화
      balls = [createBall(paddle.x + paddle.width / 2, paddle.y - 9)];
      paddle.targetWidth = 90;
      paddle.laserDuration = 0;
      
      loadLevel(level);
      updateHUD();
    } else {
      // 마지막 5레벨까지 완전 클리어
      gameState = STATE_CLEAR;
      audio.playLevelComplete();
      document.getElementById('fc-score').textContent = score;
      showOverlay('clear-screen');
      
      // 최고기록 경신 판정
      if (score > highScore) {
        highScore = score;
        localStorage.setItem('neon_breakout_high_score', highScore);
        updateHUD();
      }
    }
  }
}

// 목숨 잃었을 때 처리
function handleLifeLost() {
  lives--;
  audio.playLifeLost();
  shakeIntensity = 15;
  updateHUD();

  // 잔여 파워업 및 미사일 초기화
  powerUps = [];
  lasers = [];
  isShieldActive = false;
  paddle.targetWidth = 90;
  paddle.laserDuration = 0;

  if (lives <= 0) {
    gameState = STATE_GAMEOVER;
    audio.playGameOver();
    document.getElementById('go-level').textContent = level;
    document.getElementById('go-score').textContent = score;
    showOverlay('gameover-screen');
    
    // 최고점수 갱신
    if (score > highScore) {
      highScore = score;
      localStorage.setItem('neon_breakout_high_score', highScore);
      updateHUD();
    }
  } else {
    // 기회 남아있으면 공 리셋
    balls = [createBall(paddle.x + paddle.width / 2, paddle.y - 9)];
  }
}

// ==========================================================================
// 6. 파워업 아이템 활성화 로직
// ==========================================================================
function activatePowerUp(type) {
  switch (type) {
    case 'MULTI_BALL':
      // 현재 존재하는 모든 공을 기준으로 각각 2개의 복사본 공을 다른 각도로 소출
      const newBalls = [];
      balls.forEach(ball => {
        if (!ball.isLaunched) return;
        
        // 대각선 좌우 방향 속도
        const leftBall = createBall(ball.x, ball.y, true);
        leftBall.vx = ball.vx * 0.9 - 1.5;
        leftBall.vy = ball.vy * 0.9;
        leftBall.speedMultiplier = ball.speedMultiplier;
        
        const rightBall = createBall(ball.x, ball.y, true);
        rightBall.vx = ball.vx * 0.9 + 1.5;
        rightBall.vy = ball.vy * 0.9;
        rightBall.speedMultiplier = ball.speedMultiplier;

        newBalls.push(leftBall, rightBall);
      });
      balls.push(...newBalls);
      break;

    case 'EXPAND_PADDLE':
      paddle.targetWidth = 160; // 90 -> 160 크게 확장
      paddle.color = '#00f0ff';
      // 10초 후에 원상 복구 (초기화)
      setTimeout(() => {
        if (gameState === STATE_PLAYING) paddle.targetWidth = 90;
      }, 10000);
      break;

    case 'SHIELD':
      isShieldActive = true;
      break;

    case 'SLOW_BALL':
      balls.forEach(ball => {
        ball.speedMultiplier = 0.65; // 속도 35% 감소
      });
      setTimeout(() => {
        balls.forEach(ball => {
          ball.speedMultiplier = 1.0;
        });
      }, 8000);
      break;

    case 'LASER':
      paddle.laserDuration = 600; // 10초 (60프레임 * 10)
      paddle.color = '#ff007f';   // 레이저 상태 전용 핑크빛 패들 컬러
      break;
  }
}

// ==========================================================================
// 7. 렌더링 루프 & 그래픽 그리기 (Canvas Drawer)
// ==========================================================================
function drawGridOverlay() {
  // 인게임 잔영 배경선
  ctx.strokeStyle = 'rgba(157, 78, 221, 0.05)';
  ctx.lineWidth = 1;
  const gridSpace = 40;
  for (let x = 0; x < canvas.width; x += gridSpace) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += gridSpace) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

function drawShieldBarrier() {
  if (isShieldActive) {
    ctx.save();
    ctx.strokeStyle = '#9d4edd';
    ctx.lineWidth = 4;
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#9d4edd';
    
    // 점선 스타일로 바닥 배리어 그리기
    ctx.setLineDash([15, 10]);
    ctx.beginPath();
    ctx.moveTo(0, canvas.height - 8);
    ctx.lineTo(canvas.width, canvas.height - 8);
    ctx.stroke();
    ctx.restore();
  }
}

function updateHUD() {
  // HUD 라벨 매핑 업데이트
  document.getElementById('score-val').textContent = String(score).padStart(6, '0');
  document.getElementById('level-val').textContent = level;
  document.getElementById('high-score-val').textContent = String(highScore).padStart(6, '0');

  // 생명 하트 그리기
  const livesContainer = document.getElementById('lives-container');
  livesContainer.innerHTML = '';
  for (let i = 0; i < lives; i++) {
    const heart = document.createElement('span');
    heart.className = 'heart-icon';
    heart.textContent = '❤️';
    livesContainer.appendChild(heart);
  }
}

function drawBricks() {
  bricks.forEach(brick => {
    if (!brick.alive) return;

    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = brick.color;
    ctx.fillStyle = brick.color;
    
    // 벽돌 바디 그리기 (약간의 둥근 모서리)
    ctx.beginPath();
    ctx.roundRect(brick.x, brick.y, brick.w, brick.h, 3);
    ctx.fill();

    // 벽돌 내부 테두리선 (고급스러운 입체감)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 벽돌 특성에 따른 추가 문양 렌더링
    if (brick.type === 2) {
      // 균열 효과선 드로잉
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(brick.x + 10, brick.y + 5);
      ctx.lineTo(brick.x + brick.w - 15, brick.y + brick.h - 5);
      ctx.moveTo(brick.x + brick.w / 2, brick.y + 3);
      ctx.lineTo(brick.x + 20, brick.y + brick.h - 3);
      ctx.stroke();
    } else if (brick.type === 3) {
      // 단단한 리벳 테두리 효과
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.arc(brick.x + 6, brick.y + 6, 2, 0, Math.PI * 2);
      ctx.arc(brick.x + brick.w - 6, brick.y + 6, 2, 0, Math.PI * 2);
      ctx.arc(brick.x + 6, brick.y + brick.h - 6, 2, 0, Math.PI * 2);
      ctx.arc(brick.x + brick.w - 6, brick.y + brick.h - 6, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (brick.type === 9) {
      // 폭발물 위협 경고 표시 (중앙 십자가 데코)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(brick.x + brick.w / 2, brick.y + brick.h / 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  });
}

function drawPowerUps() {
  powerUps.forEach(item => {
    ctx.save();
    ctx.shadowBlur = 12;
    ctx.shadowColor = item.color;
    ctx.fillStyle = item.color;
    
    // 원형 캡슐 쉴드 외곽선
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
    ctx.fill();

    // 중앙 심볼 아이콘 텍스트 드로잉
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.symbol, item.x, item.y);
    
    ctx.restore();
  });
}

function drawLasers() {
  lasers.forEach(laser => {
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = laser.color;
    ctx.fillStyle = laser.color;
    ctx.fillRect(laser.x, laser.y, 3, 10);
    ctx.restore();
  });
}

function updateAndDrawParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= p.decay;

    if (p.alpha <= 0) {
      particles.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.shadowBlur = 8;
    ctx.shadowColor = p.color;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// 전체 업데이트 & 프레임 그리기 루프
function gameLoop() {
  if (gameState !== STATE_PLAYING) return;

  // 화면 흔들림(Screen Shake) 물리 연산
  shakeX = (Math.random() - 0.5) * shakeIntensity;
  shakeY = (Math.random() - 0.5) * shakeIntensity;
  shakeIntensity *= shakeDecay;
  if (shakeIntensity < 0.1) {
    shakeIntensity = 0;
    shakeX = 0;
    shakeY = 0;
  }

  // 1. 초기 캔버스 초기화
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 2. 화면 전체에 흔들림(shake) 트랜스폼 적용
  ctx.save();
  ctx.translate(shakeX, shakeY);

  // 3. 요소별 상태 연산
  paddle.update();
  balls.forEach(ball => ball.update());
  powerUps.forEach(item => item.y += item.vy);
  lasers.forEach(laser => laser.y += laser.vy);
  
  // 충돌 감지
  checkCollisions();

  // 4. 드로잉 렌더링
  drawGridOverlay();
  drawShieldBarrier();
  drawBricks();
  drawPowerUps();
  drawLasers();
  updateAndDrawParticles();
  
  paddle.draw();
  balls.forEach(ball => ball.draw());

  // 트랜스폼 복구
  ctx.restore();

  // 반복 호출
  requestAnimationFrame(gameLoop);
}

// ==========================================================================
// 8. 오버레이 화면 전환 및 제어 (UI Coordinator)
// ==========================================================================
function showOverlay(screenId) {
  // 모든 오버레이 비활성화
  const overlays = document.querySelectorAll('.screen-overlay');
  overlays.forEach(overlay => overlay.classList.remove('active'));

  // 지정 오버레이만 노출
  if (screenId) {
    const target = document.getElementById(screenId);
    if (target) target.classList.add('active');
  }
}

function startNewGame() {
  score = 0;
  level = 1;
  lives = 3;
  
  powerUps = [];
  lasers = [];
  isShieldActive = false;
  
  // 패들 및 첫 번째 공 세팅
  paddle.x = canvas.width / 2 - 45;
  paddle.targetWidth = 90;
  paddle.laserDuration = 0;
  balls = [createBall(paddle.x + paddle.width / 2, paddle.y - 9)];

  loadLevel(level);
  updateHUD();
  
  gameState = STATE_PLAYING;
  showOverlay(null); // 오버레이 전면 해제
  
  // 오디오 시스템 활성화
  audio.init();
  
  // 프레임 루프 시동
  requestAnimationFrame(gameLoop);
}

function togglePause() {
  if (gameState === STATE_PLAYING) {
    gameState = STATE_PAUSED;
    showOverlay('pause-screen');
  } else if (gameState === STATE_PAUSED) {
    gameState = STATE_PLAYING;
    showOverlay(null);
    requestAnimationFrame(gameLoop);
  }
}

// ==========================================================================
// 9. 사용자 입력 제어 & 리스너 바인딩 (Input Controllers)
// ==========================================================================

// 마우스 움직임 리스너
canvas.addEventListener('mousemove', (e) => {
  if (gameState !== STATE_PLAYING) return;
  const rect = canvas.getBoundingClientRect();
  
  // 캔버스 가로 해상도 비율 보정
  const relativeX = (e.clientX - rect.left) * (canvas.width / rect.width);
  
  // 마우스 커서 중심에 맞춤
  paddle.x = relativeX - paddle.width / 2;
});

// 터치 기기 조작 리스너 (모바일 대응)
canvas.addEventListener('touchmove', (e) => {
  if (gameState !== STATE_PLAYING) return;
  e.preventDefault(); // 스크롤 무력화
  const touch = e.touches[0];
  const rect = canvas.getBoundingClientRect();
  const relativeX = (touch.clientX - rect.left) * (canvas.width / rect.width);
  paddle.x = relativeX - paddle.width / 2;
}, { passive: false });

// 캔버스 클릭 시 미발사 공이 있다면 발사
canvas.addEventListener('click', () => {
  if (gameState !== STATE_PLAYING) return;
  launchBalls();
});

function launchBalls() {
  balls.forEach(ball => {
    if (!ball.isLaunched) {
      ball.isLaunched = true;
      ball.vx = Math.random() * 4 - 2; // -2 ~ 2 수평 속도 무작위 지정
      ball.vy = -ball.baseSpeed; // 수직 발사
    }
  });
}

// 키보드 입력 매핑
window.addEventListener('keydown', (e) => {
  // 패들 이동 처리
  if (e.key === 'ArrowLeft' || e.key === 'Left') {
    paddle.isLeftPressed = true;
  }
  if (e.key === 'ArrowRight' || e.key === 'Right') {
    paddle.isRightPressed = true;
  }
  
  // 공 발사 / 레이저 발사
  if (e.key === ' ' || e.code === 'Space') {
    if (gameState === STATE_PLAYING) {
      // 1. 공 발사 처리
      launchBalls();
      // 2. 레이저 발사 시도
      paddle.shoot();
    }
  }

  // 일시정지 키 (P 또는 Escape)
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (gameState === STATE_PLAYING || gameState === STATE_PAUSED) {
      togglePause();
    }
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'Left') {
    paddle.isLeftPressed = false;
  }
  if (e.key === 'ArrowRight' || e.key === 'Right') {
    paddle.isRightPressed = false;
  }
});

// 버튼 바인딩
document.getElementById('start-btn').addEventListener('click', () => {
  startNewGame();
});

document.getElementById('resume-btn').addEventListener('click', () => {
  togglePause();
});

document.getElementById('restart-from-pause-btn').addEventListener('click', () => {
  startNewGame();
});

document.getElementById('retry-btn').addEventListener('click', () => {
  startNewGame();
});

document.getElementById('play-again-btn').addEventListener('click', () => {
  startNewGame();
});

// 사운드 토글
document.getElementById('mute-btn').addEventListener('click', () => {
  audio.init();
  const isMuted = audio.toggleMute();
  
  const icon = document.getElementById('mute-icon');
  const btnText = document.getElementById('mute-btn');
  
  if (isMuted) {
    icon.textContent = '🔇';
    btnText.innerHTML = '<span id="mute-icon">🔇</span> SOUND OFF';
  } else {
    icon.textContent = '🔊';
    btnText.innerHTML = '<span id="mute-icon">🔊</span> SOUND ON';
  }
});

// 브라우저 탭 비활성화 시 자동 일시정지
document.addEventListener('visibilitychange', () => {
  if (document.hidden && gameState === STATE_PLAYING) {
    togglePause();
  }
});

// 첫 HUD 화면 갱신
updateHUD();

/* ================================================================
   배경음악: 전통 캐롤(퍼블릭 도메인)을 Web Audio로 직접 연주
   - 오르골/첼레스타 느낌의 종소리 멜로디 + 베이스·화음 반주 + 잔향
   - 멜로디 표기: "음이름옥타브:박자"  (R = 쉼표)
   ================================================================ */

export const SONGS = [
  {
    id: 'jingle', title: '징글벨', en: 'Jingle Bells · 썰매 방울이 딸랑딸랑', emoji: '🛷',
    bpm: 190, style: 'march', transpose: 12, sleigh: true,
    melody: `E4:1 E4:1 E4:2 | E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1.5 D4:.5 | E4:4 |
             F4:1 F4:1 F4:1.5 F4:.5 | F4:1 E4:1 E4:1 E4:.5 E4:.5 | E4:1 D4:1 D4:1 E4:1 | D4:2 G4:2 |
             E4:1 E4:1 E4:2 | E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1.5 D4:.5 | E4:4 |
             F4:1 F4:1 F4:1.5 F4:.5 | F4:1 E4:1 E4:1 E4:.5 E4:.5 | G4:1 G4:1 F4:1 D4:1 | C4:4`,
    chords: 'C:4 C:4 C:4 C:4 F:4 C:4 D7:4 G:4 C:4 C:4 C:4 C:4 F:4 C:4 G7:4 C:4',
  },
  {
    id: 'wish', title: 'We Wish You a Merry Christmas', en: '경쾌한 왈츠 리듬', emoji: '🎅',
    bpm: 168, style: 'waltz', transpose: 12, beatsPerBar: 3,
    melody: `D4:1 |
             G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 | E4:1 E4:1 E4:1 | A4:1 A4:.5 B4:.5 A4:.5 G4:.5 | F#4:1 D4:1 D4:1 |
             B4:1 B4:.5 C5:.5 B4:.5 A4:.5 | G4:1 E4:1 D4:.5 D4:.5 | E4:1 A4:1 F#4:1 | G4:2 R:1`,
    chords: 'D:1 G:3 C:3 A7:3 D:3 B7:3 Em:3 C:2 D7:1 G:3',
  },
  {
    id: 'silent', title: '고요한 밤 거룩한 밤', en: 'Silent Night · 잔잔한 오르골', emoji: '🌙',
    bpm: 150, style: 'arp', transpose: 12, beatsPerBar: 6,
    melody: `G4:1.5 A4:.5 G4:1 E4:3 | G4:1.5 A4:.5 G4:1 E4:3 | D5:2 D5:1 B4:3 | C5:2 C5:1 G4:3 |
             A4:2 A4:1 C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 E4:3 | A4:2 A4:1 C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 E4:3 |
             D5:2 D5:1 F5:1.5 D5:.5 B4:1 | C5:3 E5:3 | C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 | C4:6`,
    chords: 'C:6 C:6 G:6 C:6 F:6 C:6 F:6 C:6 G:6 C:6 C:3 G7:3 C:6',
  },
  {
    id: 'deck', title: 'Deck the Halls', en: '흥겨운 팔라라라~', emoji: '🎄',
    bpm: 150, style: 'march', transpose: 12,
    melody: `G4:1.5 F4:.5 E4:1 D4:1 | C4:1 D4:1 E4:1 C4:1 | D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 | C4:1 B3:1 C4:2 |
             G4:1.5 F4:.5 E4:1 D4:1 | C4:1 D4:1 E4:1 C4:1 | D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 | C4:1 B3:1 C4:2 |
             D4:1.5 E4:.5 F4:1 D4:1 | E4:1.5 F4:.5 G4:1 D4:1 | E4:.5 F#4:.5 G4:1 A4:.5 B4:.5 C5:1 | B4:1 A4:1 G4:2 |
             G4:1.5 F4:.5 E4:1 D4:1 | C4:1 D4:1 E4:1 C4:1 | A4:.5 A4:.5 A4:.5 A4:.5 G4:1.5 F4:.5 | E4:1 D4:1 C4:2`,
    chords: `C:4 C:4 G7:2 C:2 C:1 G7:1 C:2  C:4 C:4 G7:2 C:2 C:1 G7:1 C:2
             G7:4 C:3 G:1 D7:4 D7:2 G:2  C:4 C:2 Am:2 F:2 C:2 G7:2 C:2`,
  },
];

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midiOf(name) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!m) throw new Error('bad note ' + name);
  return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const CHORD = {
  '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10],
};
function chordOf(name) {
  const m = /^([A-G])(#|b)?(m7|m|7)?$/.exec(name);
  const root = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return { root, tones: CHORD[m[3] || ''] };
}
const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

/** 곡 → 이벤트 목록(박 단위) */
function compile(song) {
  const ev = [];
  let t = 0;
  for (const tok of song.melody.replace(/\|/g, ' ').split(/\s+/).filter(Boolean)) {
    const [n, d] = tok.split(':'); const dur = parseFloat(d);
    if (n !== 'R') ev.push({ t, kind: 'mel', midi: midiOf(n) + (song.transpose || 0), dur });
    t += dur;
  }
  const length = t;
  let c = 0, barPos = 0;
  const bpb = song.beatsPerBar || 4;
  for (const tok of song.chords.split(/\s+/).filter(Boolean)) {
    const [n, d] = tok.split(':'); const dur = parseFloat(d);
    const { root, tones } = chordOf(n);
    const bass = 36 + root + (root > 7 ? -12 : 0) + 12;   // C3 근처
    const mid = 60 + root - (root > 4 ? 12 : 0);           // C4 근처
    if (song.style === 'march') {
      for (let b = 0; b < dur; b++) {
        const beat = (barPos + b) % bpb;
        if (beat % 2 === 0) ev.push({ t: c + b, kind: 'bass', midi: bass + (beat === 2 ? 7 : 0), dur: 0.9 });
        else ev.push({ t: c + b, kind: 'chord', midis: tones.slice(0, 3).map((x) => mid + x), dur: 0.5 });
        if (song.sleigh) { ev.push({ t: c + b, kind: 'sleigh', acc: beat % 2 }); ev.push({ t: c + b + 0.5, kind: 'sleigh', acc: 0.4 }); }
      }
    } else if (song.style === 'waltz') {
      for (let b = 0; b < dur; b++) {
        // 화음 하나 = 한 마디(또는 그 일부)로 보고 첫 박에 베이스
        if (b === 0) ev.push({ t: c + b, kind: 'bass', midi: bass, dur: 1.2 });
        else ev.push({ t: c + b, kind: 'chord', midis: tones.slice(0, 3).map((x) => mid + x), dur: 0.6 });
      }
    } else { // arp: 화음을 8분음표로 펼쳐 연주
      const pat = [0, 7, 12 + tones[1], 7 + 12, 12 + tones[1], 7];
      for (let b = 0; b < dur; b++) {
        const beat = (barPos + b) % bpb;
        if (beat === 0 || beat === 3) ev.push({ t: c + b, kind: 'bass', midi: bass - 12 + (beat === 3 ? 7 : 0), dur: 2.5 });
        ev.push({ t: c + b, kind: 'arp', midi: bass + pat[beat % 6], dur: 1.2 });
      }
    }
    c += dur; barPos += dur;
  }
  ev.sort((a, b) => a.t - b.t);
  return { ev, length };
}

export class CarolPlayer {
  constructor() {
    this.ctx = null;
    this.songIndex = 0;
    this.playing = false;
    this.volume = 0.7;
    this.onChange = null;
  }

  _init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = this.volume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4;
    this.master.connect(comp).connect(ctx.destination);
    // 잔향 (생성한 임펄스 응답)
    const len = ctx.sampleRate * 2.4;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    this.reverb = ctx.createConvolver(); this.reverb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.32;
    this.reverb.connect(wet).connect(this.master);
    // 방울 소리용 노이즈
    const nb = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.noise = nb;
  }

  get song() { return SONGS[this.songIndex]; }

  _newBus() {
    const bus = this.ctx.createGain();
    bus.connect(this.master); bus.connect(this.reverb);
    return bus;
  }

  _bell(bus, midi, t, dur, vel = 1) {
    const ctx = this.ctx, f = freq(midi);
    const decay = Math.max(1.1, dur * 1.6);
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.22 * vel, t + 0.006);
    out.gain.exponentialRampToValueAtTime(0.0008, t + decay);
    out.connect(bus);
    for (const [mul, g] of [[1, 1], [2, 0.32], [3, 0.12], [4.2, 0.07]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * mul;
      const pg = ctx.createGain(); pg.gain.value = g;
      if (mul > 1) { pg.gain.setValueAtTime(g, t); pg.gain.exponentialRampToValueAtTime(0.0001, t + decay * 0.35); }
      o.connect(pg).connect(out); o.start(t); o.stop(t + decay + 0.05);
    }
  }

  _soft(bus, midi, t, dur, gain, type = 'triangle', cutoff = 1800) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq(midi);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    o.connect(lp).connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }

  _sleigh(bus, t, acc) {
    const ctx = this.ctx;
    const s = ctx.createBufferSource(); s.buffer = this.noise;
    const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 8000; hp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05 + acc * 0.03, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.12);
    s.connect(hp).connect(g).connect(bus); s.start(t); s.stop(t + 0.15);
  }

  _schedule = () => {
    if (!this.playing || !this.ctx) return;
    const ctx = this.ctx, spb = 60 / this.song.bpm;
    const horizon = ctx.currentTime + 0.3;
    const { ev, length } = this.compiled;
    while (true) {
      if (this.idx >= ev.length) {           // 한 바퀴 끝 → 한 마디 쉬고 반복
        this.loopStart += (length + (this.song.beatsPerBar || 4)) * spb;
        this.idx = 0;
      }
      const e = ev[this.idx];
      const t = this.loopStart + e.t * spb;
      if (t > horizon) break;
      if (t >= ctx.currentTime - 0.02) {
        const d = (e.dur || 1) * spb;
        if (e.kind === 'mel') this._bell(this.bus, e.midi, t, d, 1);
        else if (e.kind === 'bass') this._soft(this.bus, e.midi, t, Math.max(0.5, d), 0.16, 'triangle', 700);
        else if (e.kind === 'chord') for (const m of e.midis) this._soft(this.bus, m, t, Math.max(0.35, d), 0.045, 'triangle', 1500);
        else if (e.kind === 'arp') this._soft(this.bus, e.midi, t, d * 1.5, 0.06, 'sine', 2000);
        else if (e.kind === 'sleigh') this._sleigh(this.bus, t, e.acc);
      }
      this.idx++;
    }
  };

  _startSong() {
    if (this.bus) {   // 이전 곡은 부드럽게 줄이고 끊기
      const old = this.bus, t = this.ctx.currentTime;
      old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, t + 0.4);
      setTimeout(() => old.disconnect(), 3000);
    }
    this.bus = this._newBus();
    this.compiled = compile(this.song);
    this.idx = 0;
    this.loopStart = this.ctx.currentTime + 0.15;
  }

  play() {
    this._init();
    this.ctx.resume();
    if (!this.playing) {
      this.playing = true;
      this._startSong();
      this.timer = setInterval(this._schedule, 60);
      this._schedule();
    }
    this.onChange && this.onChange();
  }

  pause() {
    this.playing = false;
    clearInterval(this.timer);
    if (this.bus) { const b = this.bus; b.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08); setTimeout(() => b.disconnect(), 1500); this.bus = null; }
    this.onChange && this.onChange();
  }

  select(i) {
    this.songIndex = (i + SONGS.length) % SONGS.length;
    if (this.playing) this._startSong();
    this.onChange && this.onChange();
  }
  next() { this.select(this.songIndex + 1); }

  setVolume(v) {
    this.volume = v;
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  /** 앱이 백그라운드로 가면 잠시 멈춤 */
  suspend() { if (this.ctx) this.ctx.suspend(); }
  resume() { if (this.ctx && this.playing) this.ctx.resume(); }
}

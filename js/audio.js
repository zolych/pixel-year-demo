// ============================================================================
// АУДИО: ПЛЕЕР ГОЛОСОВЫХ (ГС) С ВОЛНОЙ + РЕТРО SFX + ФОНОВАЯ МЕЛОДИЯ
// ============================================================================

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmAudio = null;
    this.bgmTimer = null;
    this.bgmFadeTimer = null;
    this.bgmVolume = 0.30;
    this.bgmRunning = false;
    this.activeVoice = null;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.bgmAudio) {
      this.bgmAudio.muted = muted;
      if (!muted && this.bgmRunning && this.bgmAudio.paused) {
        this.bgmAudio.play().catch(() => {});
      }
    }
    if (muted) {
      this.pauseBgmLoop();
    } else if (this.bgmRunning && !this.bgmAudio) {
      this.startSynthBgm();
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  playTone(freq, duration = 0.12, type = "triangle", volume = 0.09, delay = 0) {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  sfxClick() {
    this.playTone(620, 0.07, "square", 0.045);
  }

  sfxGiftOpen() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.playTone(f, 0.25, "triangle", 0.09, i * 0.075));
  }

  sfxChapter() {
    this.playTone(440, 0.18, "triangle", 0.07, 0);
    this.playTone(554.37, 0.22, "triangle", 0.07, 0.09);
    this.playTone(659.25, 0.32, "triangle", 0.08, 0.18);
  }

  sfxPage() {
    this.playTone(520, 0.06, "sine", 0.05);
    this.playTone(720, 0.08, "sine", 0.04, 0.04);
  }

  startBgm(customSrc = null) {
    this.bgmRunning = true;
    if (customSrc) {
      if (!this.bgmAudio) {
        this.bgmAudio = new Audio(customSrc);
        this.bgmAudio.loop = true;
        this.bgmAudio.preload = "auto";
        this.bgmAudio.volume = 0;
      }
      this.bgmAudio.muted = this.muted;
      if (this.bgmAudio.paused) {
        this.bgmAudio.play().then(() => {
          this.fadeBgmTo(this.bgmVolume, 1400);
        }).catch(() => {});
      }
      return;
    }
    if (!this.muted) this.startSynthBgm();
  }

  fadeBgmTo(targetVol, durationMs = 800) {
    if (!this.bgmAudio) return;
    if (this.bgmFadeTimer) {
      clearInterval(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }
    const startVol = this.bgmAudio.volume;
    const steps = Math.max(1, Math.round(durationMs / 40));
    let step = 0;
    this.bgmFadeTimer = setInterval(() => {
      step++;
      const t = Math.min(1, step / steps);
      if (this.bgmAudio) {
        this.bgmAudio.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * t));
      }
      if (t >= 1) {
        clearInterval(this.bgmFadeTimer);
        this.bgmFadeTimer = null;
      }
    }, 40);
  }

  pauseBgm() {
    this.pauseBgmLoop();
    if (this.bgmFadeTimer) {
      clearInterval(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
  }

  resumeBgm() {
    if (!this.bgmRunning || this.muted) return;
    if (this.bgmAudio) {
      if (this.bgmAudio.paused) {
        this.bgmAudio.volume = 0;
        this.bgmAudio.play().then(() => {
          this.fadeBgmTo(this.activeVoice ? 0.06 : this.bgmVolume, 600);
        }).catch(() => {});
      }
    } else {
      this.startSynthBgm();
    }
  }

  startSynthBgm() {
    if (this.bgmTimer) return;
    // Мягкая уютная 8-бит мелодия-шкатулка
    const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 659.25, 523.25, 440, 523.25, 587.33, 493.88];
    let step = 0;
    this.bgmTimer = setInterval(() => {
      if (this.muted || this.activeVoice) return;
      const freq = melody[step % melody.length];
      this.playTone(freq, 0.45, "sine", 0.028);
      step++;
    }, 680);
  }

  pauseBgmLoop() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  duckBgm(duck) {
    if (this.bgmAudio) {
      this.fadeBgmTo(duck ? 0.06 : this.bgmVolume, 350);
    }
  }

  stopActiveVoice() {
    if (this.activeVoice) {
      this.activeVoice.pause();
      this.activeVoice = null;
      this.duckBgm(false);
    }
  }
}

export const sound = new SoundEngine();

// Формат времени m:ss
function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

// ============================================================================
// ВИДЖЕТ ПЛЕЕРА ГОЛОСОВОГО СООБЩЕНИЯ (ГС)
// ============================================================================
export function mountVoicePlayer(container, audioSrc, opts = {}) {
  const { label = "ГОЛОСОВОЕ", onPlay = null, onEnd = null, onTimeUpdate = null } = opts;

  // Останавливаем предыдущее ГС, если играло
  sound.stopActiveVoice();
  container.innerHTML = "";

  if (!audioSrc) {
    container.classList.add("hidden");
    return null;
  }

  container.classList.remove("hidden");

  const barCount = 44;
  // Красивая детерминированная форма волны (дополнительно может обновиться из реального аудио)
  const heights = Array.from({ length: barCount }, (_, i) => {
    const h = 22 + Math.abs(Math.sin(i * 0.72 + audioSrc.length) * 44 + Math.cos(i * 1.63) * 28);
    return Math.min(96, Math.max(18, Math.round(h)));
  });

  const bar = document.createElement("div");
  bar.className = "voice-bar";
  bar.innerHTML = `
    <button class="voice-play-btn" type="button" aria-label="Воспроизвести голосовое">▶</button>
    <span class="voice-label">🎙 ${label}</span>
    <div class="voice-wave"></div>
    <span class="voice-time">0:00</span>
  `;

  const playBtn = bar.querySelector(".voice-play-btn");
  const waveEl = bar.querySelector(".voice-wave");
  const timeEl = bar.querySelector(".voice-time");

  const barNodes = heights.map((h) => {
    const el = document.createElement("span");
    el.className = "voice-wave-bar";
    el.style.height = `${h}%`;
    waveEl.appendChild(el);
    return el;
  });

  container.appendChild(bar);

  const audio = new Audio(audioSrc);
  audio.preload = "metadata";

  let rafId = null;

  const updateUI = () => {
    const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    const cur = audio.currentTime || 0;
    const ratio = dur > 0 ? cur / dur : 0;
    const playedIdx = Math.floor(ratio * barCount);

    barNodes.forEach((node, idx) => {
      node.classList.toggle("played", idx < playedIdx || (ratio > 0 && idx === 0));
    });

    const displaySec = audio.paused && cur === 0 ? dur : Math.max(0, dur - cur);
    timeEl.textContent = formatTime(displaySec);
    if (onTimeUpdate) onTimeUpdate(cur, dur, !audio.paused && !audio.ended);
  };

  const loop = () => {
    updateUI();
    if (!audio.paused && !audio.ended) {
      rafId = requestAnimationFrame(loop);
    }
  };

  audio.addEventListener("loadedmetadata", updateUI);
  audio.addEventListener("ended", () => {
    playBtn.textContent = "▶";
    if (sound.activeVoice === audio) sound.activeVoice = null;
    sound.duckBgm(false);
    if (onEnd) onEnd();
    audio.currentTime = 0;
    const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    barNodes.forEach((node) => node.classList.remove("played"));
    timeEl.textContent = formatTime(dur);
  });

  const togglePlay = () => {
    if (audio.paused) {
      sound.stopActiveVoice();
      sound.activeVoice = audio;
      sound.duckBgm(true);
      audio.play().then(() => {
        playBtn.textContent = "⏸";
        loop();
        if (onPlay) onPlay();
      }).catch(() => {});
    } else {
      audio.pause();
      playBtn.textContent = "▶";
      if (sound.activeVoice === audio) sound.activeVoice = null;
      sound.duckBgm(false);
      cancelAnimationFrame(rafId);
    }
  };

  playBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePlay();
  });

  waveEl.addEventListener("click", (e) => {
    e.stopPropagation();
    const rect = waveEl.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = pct * audio.duration;
      updateUI();
    }
  });

  // Пытаемся вытащить реальные пики волны через Web Audio API (без блокировки UI)
  fetch(audioSrc)
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((buf) => {
      if (!buf) return;
      const actx = sound.ensureCtx();
      if (!actx) return;
      return actx.decodeAudioData(buf.slice(0));
    })
    .then((decoded) => {
      if (!decoded) return;
      const ch = decoded.getChannelData(0);
      const chunk = Math.max(1, Math.floor(ch.length / barCount));
      let maxPeak = 0.01;
      const peaks = [];
      for (let i = 0; i < barCount; i++) {
        let peak = 0;
        const start = i * chunk;
        for (let j = 0; j < chunk; j += 12) {
          const v = Math.abs(ch[start + j] || 0);
          if (v > peak) peak = v;
        }
        peaks.push(peak);
        if (peak > maxPeak) maxPeak = peak;
      }
      peaks.forEach((pk, idx) => {
        const pct = Math.round(18 + (pk / maxPeak) * 80);
        if (barNodes[idx]) barNodes[idx].style.height = `${pct}%`;
      });
    })
    .catch(() => {});

  return {
    play: () => { if (audio.paused) togglePlay(); },
    stop: () => {
      audio.pause();
      cancelAnimationFrame(rafId);
      if (sound.activeVoice === audio) sound.activeVoice = null;
      sound.duckBgm(false);
    },
  };
}

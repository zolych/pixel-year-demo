// ============================================================================
// ФИНАЛ: ЗАМОК-ТАЙМЕР + СЕРДЦЕ ИЗ ФОТО + СТАТИСТИКА + ПИСЬМО С ГС + ТИТРЫ
// ============================================================================

import { mountVoicePlayer, sound } from "./audio.js?v=9";

// Рисуем плавное мерцающее звёздное небо (для стартового экрана и финала)
export function createStarfield(canvas) {
  const ctx = canvas.getContext("2d");
  let stars = [];
  let rafId = null;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(180, Math.floor((window.innerWidth * window.innerHeight) / 6500));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() < 0.8 ? 1.3 : 2.2,
      speed: 0.7 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
    }));
  };

  resize();
  window.addEventListener("resize", resize);

  const render = (ts) => {
    const t = ts * 0.001;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const s of stars) {
      const a = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(2)})`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.round(s.r), Math.round(s.r));
    }
    rafId = requestAnimationFrame(render);
  };

  return {
    start() {
      if (!rafId) rafId = requestAnimationFrame(render);
    },
    stop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
  };
}

// ============================================================================
// МОДАЛКА БЛОКИРОВКИ ДО ДАТЫ («ЕЩЁ НЕ ВРЕМЯ...») — СТРОГО ДО 1 ЯНВАРЯ 00:00
// ============================================================================
export class LockModal {
  constructor(config, getLang, onUnlocked = null) {
    this.config = config;
    this.getLang = getLang;
    this.onUnlocked = onUnlocked;
    this.el = document.getElementById("modal-lock");
    this.titleEl = document.getElementById("lock-title");
    this.bodyEl = document.getElementById("lock-body");
    this.countdownEl = document.getElementById("lock-countdown");
    this.okBtn = document.getElementById("btn-lock-ok");
    this.timer = null;

    this.okBtn.addEventListener("click", () => this.close());
    this.el.querySelector(".modal-backdrop").addEventListener("click", () => this.close());
  }

  getTargetTimestamp() {
    if (this.config.finale.unlockDate) {
      const parsed = new Date(this.config.finale.unlockDate).getTime();
      if (Number.isFinite(parsed)) return parsed;
    }
    // По умолчанию: строго 1 января (year + 1) года в 00:00:00 по локальному времени
    return new Date(this.config.year + 1, 0, 1, 0, 0, 0).getTime();
  }

  isLocked() {
    if (this.config.finale.unlockDate === false) return false;
    return Date.now() < this.getTargetTimestamp();
  }

  open() {
    const lang = this.getLang();
    const lt = this.config.finale.lockText;
    this.titleEl.textContent = lt.title[lang] || lt.title.ru;
    this.bodyEl.textContent = lt.body[lang] || lt.body.ru;
    this.okBtn.textContent = lt.ok[lang] || lt.ok.ru;

    const targetMs = this.getTargetTimestamp();

    const update = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        // Куранты пробили 00:00 1 января — автоматически открываем финал!
        this.close();
        this.onUnlocked?.();
        return;
      }
      const days = Math.floor(diff / 86400000);
      const hrs = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      const dLabel = lang === "ru" ? "ДН" : "D";
      const pad = (n) => String(n).padStart(2, "0");
      this.countdownEl.textContent = `${pad(days)} ${dLabel} ${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
    };

    update();
    clearInterval(this.timer);
    this.timer = setInterval(update, 1000);
    this.el.classList.remove("hidden");
  }

  close() {
    sound.sfxClick();
    clearInterval(this.timer);
    this.el.classList.add("hidden");
  }
}

// ============================================================================
// КОНТРОЛЛЕР ФИНАЛЬНОЙ СЦЕНЫ (4 ЭТАПА)
// ============================================================================
export class FinaleController {
  constructor(config, callbacks) {
    this.config = config;
    this.callbacks = callbacks; // { getLang, getAllMemories, onReplay }

    this.screenEl = document.getElementById("screen-finale");
    this.stars = createStarfield(document.getElementById("finale-stars-canvas"));

    this.stageHeart = document.getElementById("finale-heart");
    this.stageStats = document.getElementById("finale-stats");
    this.stageLetter = document.getElementById("finale-letter");
    this.stageCredits = document.getElementById("finale-credits");

    this.heartBox = document.getElementById("heart-collage");
    this.statsRow = document.getElementById("stats-row");
    this.letterTitleEl = document.getElementById("letter-title");
    this.letterVoiceEl = document.getElementById("letter-voice-slot");
    this.letterBodyEl = document.getElementById("letter-body");
    this.letterPaperEl = this.stageLetter.querySelector(".letter-paper");
    this.creditsCrawlEl = document.getElementById("credits-crawl");
    this.creditsActionsEl = this.stageCredits.querySelector(".credits-actions");

    this.typeTimer = null;
    this.voiceCtrl = null;
    this.creditsTimer = null;

    document.getElementById("btn-heart-next").addEventListener("click", () => {
      sound.sfxClick();
      this.showStats();
    });
    document.getElementById("btn-stats-next").addEventListener("click", () => {
      sound.sfxClick();
      this.showLetter();
    });
    document.getElementById("btn-letter-next").addEventListener("click", () => {
      sound.sfxClick();
      this.stopLetter();
      this.showCredits();
    });
    document.getElementById("btn-replay").addEventListener("click", () => {
      sound.sfxClick();
      this.stopAll();
      this.callbacks.onReplay?.();
    });
  }

  start() {
    this.stars.start();
    const lang = this.callbacks.getLang();
    const nextTxt = lang === "ru" ? "ДАЛЬШЕ ▶" : "NEXT ▶";
    document.getElementById("btn-heart-next").textContent = nextTxt;
    document.getElementById("btn-stats-next").textContent = nextTxt;
    document.getElementById("btn-letter-next").textContent = nextTxt;
    document.getElementById("btn-replay").textContent = lang === "ru" ? "↺ СНАЧАЛА" : "↺ REPLAY";

    this.showHeart();
  }

  hideAllStages() {
    this.stageHeart.classList.add("hidden");
    this.stageStats.classList.add("hidden");
    this.stageLetter.classList.add("hidden");
    this.stageCredits.classList.add("hidden");
  }

  // 4а. Сердце из фотографий
  showHeart() {
    this.hideAllStages();
    this.stageHeart.classList.remove("hidden");
    this.heartBox.innerHTML = "";

    const photos = this.callbacks.getAllMemories().filter((m) => m.type === "photo");
    const totalTiles = Math.max(26, Math.min(34, photos.length || 26));
    const rect = this.heartBox.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2 - 10;
    const scale = Math.min(rect.width, rect.height) / 38;

    for (let i = 0; i < totalTiles; i++) {
      const photo = photos[i % Math.max(1, photos.length)];
      const tile = document.createElement("div");
      tile.className = "heart-photo";
      if (photo) {
        const img = document.createElement("img");
        img.src = photo.src;
        img.alt = "";
        tile.appendChild(img);
      }

      // Стартовая случайная позиция за краями
      const startAngle = (i / totalTiles) * Math.PI * 2;
      const sx = Math.cos(startAngle) * 420;
      const sy = Math.sin(startAngle) * 380;
      tile.style.transform = `translate(calc(-50% + ${sx}px), calc(-50% + ${sy}px)) scale(0.35) rotate(${(i % 2 ? 1 : -1) * 18}deg)`;
      this.heartBox.appendChild(tile);

      // Параметрическое уравнение сердца
      const t = (i / totalTiles) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * scale;
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale;
      const tilt = ((i * 7) % 17) - 8;

      setTimeout(() => {
        tile.style.opacity = "1";
        tile.style.transform = `translate(calc(-50% + ${hx.toFixed(1)}px), calc(-50% + ${hy.toFixed(1)}px)) scale(1) rotate(${tilt}deg)`;
      }, 90 + i * 38);
    }
  }

  // 4б. Статистика года
  showStats() {
    this.hideAllStages();
    this.stageStats.classList.remove("hidden");
    this.statsRow.innerHTML = "";

    const lang = this.callbacks.getLang();
    const allMemories = this.callbacks.getAllMemories();
    const s = this.config.finale.stats;

    const items = [
      { target: s.days, label: lang === "ru" ? "дней" : "days" },
      { target: s.memories ?? allMemories.length, label: lang === "ru" ? "воспоминаний" : "memories" },
      { target: s.months, label: lang === "ru" ? "месяцев" : "months" },
      { target: 1, label: lang === "ru" ? "история — наша" : "story — ours" },
    ];

    items.forEach((item, idx) => {
      const box = document.createElement("div");
      box.className = "stat-item";
      const numEl = document.createElement("div");
      numEl.className = "stat-num";
      numEl.textContent = "0";
      const lblEl = document.createElement("div");
      lblEl.className = "stat-label";
      lblEl.textContent = item.label;
      box.append(numEl, lblEl);
      this.statsRow.appendChild(box);

      setTimeout(() => {
        box.classList.add("visible");
        this.animateNumber(numEl, item.target, 900);
      }, 140 + idx * 240);
    });
  }

  animateNumber(el, target, duration) {
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(eased * target));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // 4в. Финальное письмо + ГС + живая синхронизация слов с голосом
  showLetter() {
    this.hideAllStages();
    this.stageLetter.classList.remove("hidden");

    const lang = this.callbacks.getLang();
    const letter = this.config.finale.letter;
    this.letterTitleEl.textContent = letter.title[lang] || letter.title.ru;

    const fullText = (letter.body[lang] || letter.body.ru).trim();
    this.letterBodyEl.innerHTML = "";

    // Режим живой транскрипции по словам под голосовое сообщение
    if (letter.voice && Array.isArray(letter.syncedSegments) && letter.syncedSegments.length && lang === "ru") {
      // Строим список слов с точными таймкодами внутри каждой фразы
      const wordNodes = [];
      const frag = document.createDocumentFragment();

      const hintEl = document.createElement("div");
      hintEl.className = "letter-voice-hint";
      hintEl.textContent = "Нажми ▶ выше, чтобы слушать голосовое — слова будут появляться сами ✨";
      frag.appendChild(hintEl);

      for (const seg of letter.syncedSegments) {
        const words = seg.text.trim().split(/\s+/);
        const weights = words.map((w) => Math.max(2, w.replace(/[^а-яёa-z0-9]/gi, "").length));
        const totalW = weights.reduce((a, b) => a + b, 0) || 1;
        let acc = 0;

        words.forEach((w, i) => {
          const t = seg.start + (seg.end - seg.start) * (acc / totalW);
          acc += weights[i];

          const span = document.createElement("span");
          span.className = "letter-word";
          const trailing = i < words.length - 1 ? " " : (seg.breakAfter || " ");
          span.textContent = w + trailing;
          frag.appendChild(span);
          wordNodes.push({ t, el: span });
        });
      }

      const cursorEl = document.createElement("span");
      cursorEl.className = "letter-cursor hidden";
      frag.appendChild(cursorEl);

      const sigText = letter.signature?.[lang] || letter.signature?.ru || "";
      let sigEl = null;
      if (sigText) {
        sigEl = document.createElement("span");
        sigEl.className = "letter-sig";
        sigEl.textContent = sigText;
        frag.appendChild(sigEl);
      }

      this.letterBodyEl.appendChild(frag);

      let revealedAll = false;
      let lastShownIdx = -1;

      const showUpTo = (curSec, isPlaying) => {
        if (revealedAll) return;
        if (curSec > 0.05 || isPlaying) {
          hintEl.classList.add("hidden");
        }
        let activeIdx = -1;
        for (let i = 0; i < wordNodes.length; i++) {
          if (curSec >= wordNodes[i].t) {
            wordNodes[i].el.classList.add("shown");
            activeIdx = i;
          } else {
            wordNodes[i].el.classList.remove("shown", "active");
          }
        }
        wordNodes.forEach((item, i) => {
          item.el.classList.toggle("active", isPlaying && i === activeIdx);
        });

        if (activeIdx >= 0 && isPlaying) {
          cursorEl.classList.remove("hidden");
          wordNodes[activeIdx].el.after(cursorEl);
        } else {
          cursorEl.classList.add("hidden");
        }

        if (activeIdx !== lastShownIdx && activeIdx >= 0) {
          lastShownIdx = activeIdx;
          this.letterPaperEl.scrollTop = this.letterPaperEl.scrollHeight;
        }
      };

      const revealAll = () => {
        revealedAll = true;
        hintEl.classList.add("hidden");
        cursorEl.classList.add("hidden");
        wordNodes.forEach((item) => {
          item.el.classList.add("shown");
          item.el.classList.remove("active");
        });
        if (sigEl) sigEl.classList.add("shown");
      };

      // Клик по листу показывает весь текст сразу, если хочется прочитать быстрее
      this.letterPaperEl.onclick = (e) => {
        if (e.target.closest(".voice-bar")) return;
        revealAll();
      };

      this.voiceCtrl = mountVoicePlayer(this.letterVoiceEl, letter.voice, {
        label: "ГОЛОСОВОЕ",
        onPlay: () => {
          hintEl.classList.add("hidden");
          if (revealedAll) {
            // Если пользователь запустил ГС заново после показа всего текста — сбрасываем для живого показа
            revealedAll = false;
            lastShownIdx = -1;
            if (sigEl) sigEl.classList.remove("shown");
            wordNodes.forEach((item) => item.el.classList.remove("shown", "active"));
          }
        },
        onTimeUpdate: (cur, dur, isPlaying) => {
          if (cur > 0 || isPlaying) showUpTo(cur, isPlaying);
        },
        onEnd: () => {
          revealAll();
        },
      });

      // Пробуем запустить ГС автоматически (если браузер разрешает после клика «ДАЛЬШЕ»)
      setTimeout(() => this.voiceCtrl?.play(), 250);
      return;
    }

    // Фолбэк для EN или если нет ГС — обычный эффект рукописного набора
    let idx = 0;
    let finished = false;

    const revealAll = () => {
      if (finished) return;
      finished = true;
      clearInterval(this.typeTimer);
      this.letterBodyEl.textContent = fullText;
    };

    const startTyping = () => {
      clearInterval(this.typeTimer);
      this.typeTimer = setInterval(() => {
        if (idx >= fullText.length) {
          revealAll();
          return;
        }
        idx++;
        this.letterBodyEl.innerHTML =
          escapeHtml(fullText.slice(0, idx)) + '<span class="letter-cursor"></span>';
      }, 42);
    };

    // Клик по листу мгновенно показывает весь текст, если хочется прочитать быстрее
    this.letterPaperEl.onclick = (e) => {
      if (e.target.closest(".voice-bar")) return;
      revealAll();
    };

    // Плеер финального ГС
    this.voiceCtrl = mountVoicePlayer(this.letterVoiceEl, letter.voice, {
      label: lang === "ru" ? "ГОЛОСОВОЕ" : "VOICE NOTE",
    });

    // Автоматически запускаем письмо (и пробуем запустить ГС)
    startTyping();
    if (this.voiceCtrl) {
      setTimeout(() => this.voiceCtrl?.play(), 300);
    }
  }

  stopLetter() {
    clearInterval(this.typeTimer);
    if (this.voiceCtrl) {
      this.voiceCtrl.stop();
      this.voiceCtrl = null;
    }
  }

  // 4г. Финальные титры
  showCredits() {
    this.hideAllStages();
    this.stageCredits.classList.remove("hidden");
    this.creditsActionsEl.classList.remove("visible");

    const lang = this.callbacks.getLang();
    const count = this.config.finale.stats.memories ?? this.callbacks.getAllMemories().length;

    this.creditsCrawlEl.classList.remove("rolling");
    this.creditsCrawlEl.innerHTML = "";

    for (const block of this.config.finale.credits) {
      const wrap = document.createElement("div");
      wrap.className = "credits-block" + (block.large ? " large" : "");

      const role = document.createElement("div");
      role.className = "credits-role";
      role.textContent = block.role[lang] || block.role.ru;
      wrap.appendChild(role);

      const lines = block.lines[lang] || block.lines.ru;
      for (const raw of lines) {
        const lineEl = document.createElement("div");
        lineEl.className = "credits-line";
        lineEl.textContent = raw.replace("{count}", String(count));
        wrap.appendChild(lineEl);
      }

      this.creditsCrawlEl.appendChild(wrap);
    }

    // Принудительный reflow для перезапуска CSS-анимации
    void this.creditsCrawlEl.offsetWidth;
    this.creditsCrawlEl.classList.add("rolling");

    clearTimeout(this.creditsTimer);
    this.creditsTimer = setTimeout(() => {
      this.creditsActionsEl.classList.add("visible");
    }, 8000);
  }

  stopAll() {
    this.stopLetter();
    clearTimeout(this.creditsTimer);
    this.stars.stop();
  }
}

function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

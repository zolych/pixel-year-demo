// ============================================================================
// ГЛАВНЫЙ КОНТРОЛЛЕР ПРИЛОЖЕНИЯ «ПИКСЕЛЬНЫЙ ГОД»
// ============================================================================

import { CONFIG } from "../data/config.js?v=11";
import { sound } from "./audio.js?v=9";
import { CalendarModal } from "./calendar.js?v=9";
import { createStarfield, FinaleController, LockModal } from "./finale.js?v=9";
import { WorldMap } from "./map.js";
import { PolaroidModal } from "./polaroid.js?v=9";
import { drawGiftBox } from "./sprites.js";

const MONTHS_FULL = {
  ru: [
    "ЯНВАРЬ", "ФЕВРАЛЬ", "МАРТ", "АПРЕЛЬ", "МАЙ", "ИЮНЬ",
    "ИЮЛЬ", "АВГУСТ", "СЕНТЯБРЬ", "ОКТЯБРЬ", "НОЯБРЬ", "ДЕКАБРЬ",
  ],
  en: [
    "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
    "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
  ],
};

const MONTHS_SHORT = {
  ru: ["ЯНВ", "ФЕВ", "МАР", "АПР", "МАЙ", "ИЮН", "ИЮЛ", "АВГ", "СЕН", "ОКТ", "НОЯ", "ДЕК"],
  en: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"],
};

class PixelYearApp {
  constructor() {
    this.lang = CONFIG.defaultLang || "ru";
    this.visitedMonths = new Set(); // monthIndex 0..11
    this.hasFlownOver = false;
    this.inTitle = true;

    // Экраны
    this.screenGift = document.getElementById("screen-gift");
    this.screenGame = document.getElementById("screen-game");
    this.screenFinale = document.getElementById("screen-finale");
    this.flashEl = document.getElementById("screen-flash");

    // Элементы заголовка и HUD
    this.titleOverlay = document.getElementById("title-overlay");
    this.hudOverlay = document.getElementById("hud-overlay");
    this.actionBtn = document.getElementById("btn-action");
    this.flyoverTitleEl = document.getElementById("flyover-title");
    this.chapterBanner = document.getElementById("chapter-banner");
    this.chapterNumEl = document.getElementById("chapter-num");
    this.chapterNameEl = document.getElementById("chapter-name");
    this.chapterSubEl = document.getElementById("chapter-sub");
    this.monthsGridEl = document.getElementById("hud-months-grid");
    this.monthsCountEl = document.getElementById("hud-months-count");

    // 1. Стартовый экран подарка
    this.giftStars = createStarfield(document.getElementById("gift-stars-canvas"));
    this.initGiftScreen();

    // 2. Карта мира
    this.map = new WorldMap(document.getElementById("world-canvas"), CONFIG, {
      onChestClick: (monthIndex) => this.goToMonth(monthIndex),
      onFinalGiftClick: () => this.openFinalGift(),
      getMonthName: (idx) => MONTHS_FULL[this.lang][idx],
      getCharNames: () => ({
        left: CONFIG.couple[CONFIG.characters.left.nameKey][this.lang],
        right: CONFIG.couple[CONFIG.characters.right.nameKey][this.lang],
      }),
      isMonthVisited: (idx) => this.visitedMonths.has(idx),
    });

    // 3. Модалки
    this.polaroid = new PolaroidModal(CONFIG, {
      getLang: () => this.lang,
      onViewed: (monthId, day) => this.calendar.markDayViewed(monthId, day),
    });

    this.calendar = new CalendarModal(CONFIG, {
      getLang: () => this.lang,
      getMonthName: (idx) => MONTHS_FULL[this.lang][idx],
      onOpenDay: (month, dayEntry) => this.polaroid.open(month, dayEntry, 0),
      onClose: (monthIndex) => {
        this.visitedMonths.add(monthIndex);
        this.renderHud();
        this.updateActionButton();
      },
    });

    this.lockModal = new LockModal(CONFIG, () => this.lang, () => this.openFinalGift());

    // 4. Финал
    this.finale = new FinaleController(CONFIG, {
      getLang: () => this.lang,
      getAllMemories: () => this.getAllMemories(),
      onReplay: () => this.replayFromStart(),
    });

    this.bindUI();
    this.applyTexts();
    this.renderHud();
  }

  getAllMemories() {
    const out = [];
    for (const m of CONFIG.months) {
      for (const d of m.days) {
        for (const it of d.items) {
          out.push({ ...it, monthId: m.id, day: d.day });
        }
      }
    }
    return out;
  }

  // =========================================================================
  // ЭКРАН 1: СТАРТОВЫЙ ПОДАРОК
  // =========================================================================
  initGiftScreen() {
    this.giftStars.start();
    const boxCanvas = document.getElementById("gift-box-canvas");
    const ctx = boxCanvas.getContext("2d");
    drawGiftBox(ctx, 110, 128, 4.4, 0);

    const giftBtn = document.getElementById("gift-box-btn");
    let opening = false;

    giftBtn.addEventListener("click", () => {
      if (opening) return;
      opening = true;
      sound.sfxGiftOpen();
      // Запускаем фоновую музыку сразу в момент клика (чтобы браузеры не блокировали автоплей)
      sound.startBgm(CONFIG.backgroundMusic);
      this.screenGift.classList.add("opening");

      // Анимация приподнимания крышки
      let p = 0;
      const anim = () => {
        p = Math.min(1, p + 0.06);
        ctx.clearRect(0, 0, boxCanvas.width, boxCanvas.height);
        drawGiftBox(ctx, 110, 128, 4.4, p);
        if (p < 1) requestAnimationFrame(anim);
      };
      setTimeout(anim, 360);

      // Вспышка и переход к заставке
      setTimeout(() => {
        this.flashTransition(() => {
          this.giftStars.stop();
          this.screenGift.classList.remove("active");
          this.screenGame.classList.add("active");
          this.map.start();
          sound.startBgm(CONFIG.backgroundMusic);
        });
      }, 950);
    });
  }

  // =========================================================================
  // ПРИВЯЗКА КНОПОК И ГОРЯЧИХ КЛАВИШ
  // =========================================================================
  bindUI() {
    document.getElementById("btn-start").addEventListener("click", () => {
      sound.sfxClick();
      sound.startBgm(CONFIG.backgroundMusic);
      this.inTitle = false;
      this.titleOverlay.classList.add("fade-out");
      setTimeout(() => this.titleOverlay.classList.add("hidden"), 450);
      this.hudOverlay.classList.remove("hidden");
      this.map.setSpeech(CONFIG.couple.startBubble[this.lang]);
      this.updateActionButton();
    });

    const toggleLang = () => {
      sound.sfxClick();
      this.lang = this.lang === "ru" ? "en" : "ru";
      this.applyTexts();
      this.renderHud();
      this.updateActionButton();
    };

    const langTitleBtn = document.getElementById("btn-lang-title");
    const langHudBtn = document.getElementById("btn-lang-hud");
    if (!CONFIG.showLangToggle) {
      langTitleBtn.classList.add("hidden");
      langHudBtn.classList.add("hidden");
    } else {
      langTitleBtn.addEventListener("click", toggleLang);
      langHudBtn.addEventListener("click", toggleLang);
    }

    const soundBtn = document.getElementById("btn-sound");
    soundBtn.addEventListener("click", () => {
      const muted = sound.toggleMute();
      soundBtn.textContent = muted ? "🔇" : "🔊";
    });

    document.getElementById("btn-fullscreen").addEventListener("click", () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    this.actionBtn.addEventListener("click", () => this.handleActionClick());

    // Горячая клавиша L — предпросмотр окна блокировки («Ещё не время...»)
    window.addEventListener("keydown", (e) => {
      if (e.key.toLowerCase() === "l" && this.screenGame.classList.contains("active") && !this.inTitle) {
        this.lockModal.open();
      }
    });
  }

  applyTexts() {
    const l = this.lang;
    const fromName = CONFIG.couple.from[l];
    const toName = CONFIG.couple.to[l];

    // Бирка на подарке
    document.getElementById("gift-tag-text").textContent = CONFIG.couple.giftTag[l];
    document.getElementById("gift-hint").textContent =
      l === "ru" ? "нажми на подарок ✨" : "click the gift ✨";

    // Заглавный экран
    document.getElementById("title-names").innerHTML =
      `${fromName.toUpperCase()}<span class="heart-icon">♥</span>${toName.toUpperCase()}`;
    document.getElementById("title-subtitle").textContent = CONFIG.couple.subtitle[l];
    document.getElementById("btn-start").textContent = l === "ru" ? "▶ НАЧАТЬ" : "▶ START";

    const memCount = this.getAllMemories().length;
    document.getElementById("title-status").textContent =
      l === "ru"
        ? `загружено ${memCount} воспоминаний · ${CONFIG.months.length} глав`
        : `${memCount} memories loaded · ${CONFIG.months.length} chapters`;

    // Переключатели языка
    const nextLang = l === "ru" ? "EN" : "RU";
    document.getElementById("btn-lang-title").textContent = `🌐 ${nextLang}`;
    document.getElementById("btn-lang-hud").textContent = nextLang;

    // HUD
    document.getElementById("hud-couple").innerHTML =
      `${fromName} <span class="heart-mini">♥</span> ${toName}`;
    document.getElementById("hud-months-label").textContent = l === "ru" ? "МЕСЯЦЫ" : "MONTHS";
    this.flyoverTitleEl.textContent = CONFIG.couple.flyoverTitle[l];

    // Обновляем облачко, если стоим на старте
    if (!this.inTitle && this.map.currentNodeIndex === 0) {
      this.map.setSpeech(CONFIG.couple.startBubble[l]);
    }
  }

  renderHud() {
    this.monthsCountEl.textContent = `${this.visitedMonths.size}/${CONFIG.months.length}`;
    this.monthsGridEl.innerHTML = "";

    // Выстраиваем в 2 колонки как в видео: слева ЯНВ..ИЮН, справа ИЮЛ..ДЕК
    const order = [0, 6, 1, 7, 2, 8, 3, 9, 4, 10, 5, 11];
    for (const idx of order) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hud-month-pill";
      btn.textContent = MONTHS_SHORT[this.lang][idx];
      if (this.visitedMonths.has(idx)) btn.classList.add("visited");
      if (this.map.currentNodeIndex === idx + 1) btn.classList.add("current");

      btn.addEventListener("click", () => this.goToMonth(idx));
      this.monthsGridEl.appendChild(btn);
    }
  }

  getNextUnvisitedMonthIndex() {
    for (let i = 0; i < CONFIG.months.length; i++) {
      if (!this.visitedMonths.has(i)) return i;
    }
    return -1;
  }

  updateActionButton() {
    const l = this.lang;
    const nodeIdx = this.map.currentNodeIndex;

    if (nodeIdx === 13) {
      this.actionBtn.textContent =
        l === "ru" ? "▶ ОТКРЫТЬ ПОСЛЕДНИЙ ПОДАРОК" : "▶ OPEN FINAL GIFT";
      return;
    }

    // Если стоим на Декабре (nodeIdx === 12) — ведём к финальному пролёту
    if (nodeIdx >= CONFIG.months.length) {
      this.actionBtn.textContent = l === "ru" ? "▶ К ФИНАЛУ" : "▶ TO THE FINALE";
      return;
    }

    // Всегда ведём вперёд к следующему месяцу по дороге (0 -> Январь, 1 -> Февраль, ..., 11 -> Декабрь)
    const nextMonthIdx = nodeIdx;
    const mName = MONTHS_FULL[l][nextMonthIdx];
    this.actionBtn.textContent =
      l === "ru" ? `▶ В ПУТЬ: ${mName}` : `▶ GO TO: ${mName}`;
  }

  handleActionClick() {
    if (this.map.isWalking || this.map.flyover) return;
    sound.sfxClick();

    const nodeIdx = this.map.currentNodeIndex;
    if (nodeIdx === 13) {
      this.openFinalGift();
      return;
    }

    if (nodeIdx >= CONFIG.months.length) {
      this.runYearFlyover();
      return;
    }

    this.goToMonth(nodeIdx);
  }

  // Переход персонажей к месяцу + баннер главы + открытие календаря
  goToMonth(monthIndex) {
    if (this.map.isWalking || this.map.flyover) return;
    sound.sfxClick();
    this.map.setSpeech("");

    this.map.walkToNode(monthIndex + 1, () => {
      const m = CONFIG.months[monthIndex];
      this.map.setSpeech(m.subtitle[this.lang] || m.subtitle.ru);
      this.renderHud();
      this.showChapterBanner(monthIndex, () => {
        this.calendar.open(monthIndex);
      });
    });
  }

  showChapterBanner(monthIndex, onDone) {
    const m = CONFIG.months[monthIndex];
    const l = this.lang;
    sound.sfxChapter();
    this.map.setBeamMonth(monthIndex);

    this.chapterNumEl.textContent = l === "ru" ? `ГЛАВА ${m.id}` : `CHAPTER ${m.id}`;
    this.chapterNameEl.textContent = MONTHS_FULL[l][monthIndex];
    this.chapterSubEl.textContent = m.subtitle[l] || m.subtitle.ru;
    this.chapterBanner.classList.remove("hidden");

    setTimeout(() => {
      this.chapterBanner.classList.add("hidden");
      this.map.setBeamMonth(-1);
      if (onDone) onDone();
    }, 1550);
  }

  // Пролёт по всей карте («Весь наш 2026 — на одной карте») до подарка 2027
  runYearFlyover() {
    if (this.hasFlownOver) {
      this.map.walkToNode(13, () => this.updateActionButton());
      return;
    }
    this.hasFlownOver = true;
    this.actionBtn.classList.add("hidden");
    this.flyoverTitleEl.classList.remove("hidden");
    sound.sfxChapter();

    this.map.startFlyover(this.getAllMemories(), () => {
      this.flyoverTitleEl.classList.add("hidden");
      this.actionBtn.classList.remove("hidden");
      this.map.setSpeech(
        this.lang === "ru" ? "А вот и последний подарок! 🎁" : "Here's the final gift! 🎁"
      );
      this.updateActionButton();
    });
  }

  // Открытие финального подарка (проверка таймера блокировки → Финал)
  openFinalGift(force = false) {
    if (!force && this.lockModal.isLocked()) {
      sound.sfxClick();
      this.lockModal.open();
      return;
    }

    sound.sfxGiftOpen();
    this.flashTransition(() => {
      this.map.stop();
      this.screenGame.classList.remove("active");
      this.screenFinale.classList.add("active");
      this.finale.start();
    });
  }

  replayFromStart() {
    this.visitedMonths.clear();
    this.hasFlownOver = false;
    this.inTitle = true;

    this.flashTransition(() => {
      this.screenFinale.classList.remove("active");
      this.screenGame.classList.add("active");
      this.titleOverlay.classList.remove("hidden", "fade-out");
      this.hudOverlay.classList.add("hidden");
      this.map.currentNodeIndex = 0;
      this.map.coupleX = this.map.nodes[0].x;
      this.map.coupleY = this.map.nodes[0].y;
      this.map.setSpeech("");
      this.map.start();
      this.renderHud();
      this.updateActionButton();
    });
  }

  flashTransition(midCallback) {
    this.flashEl.classList.add("flash-in");
    setTimeout(() => {
      if (midCallback) midCallback();
      setTimeout(() => {
        this.flashEl.classList.remove("flash-in");
      }, 90);
    }, 340);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.__pixelYear = new PixelYearApp();
  if (new URLSearchParams(window.location.search).get("finale") === "1") {
    window.__pixelYear.giftStars.stop();
    window.__pixelYear.screenGift.classList.remove("active");
    window.__pixelYear.openFinalGift(true);
  }
});

// ============================================================================
// МОДАЛЬНОЕ ОКНО: ПЕРЕКИДНОЙ КАЛЕНДАРЬ МЕСЯЦА (С ПРЕВЬЮ ПРОСМОТРЕННЫХ ФОТО!)
// ============================================================================

import { mountVoicePlayer, sound } from "./audio.js?v=9";
import { renderCoupleMiniCanvas } from "./sprites.js";

const WEEKDAYS = {
  ru: ["ПН", "ВТ", "СР", "ЧТ", "ПТ", "СБ", "ВС"],
  en: ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
};

export class CalendarModal {
  constructor(config, callbacks) {
    this.config = config;
    this.callbacks = callbacks;

    this.el = document.getElementById("modal-calendar");
    this.monthNameEl = document.getElementById("cal-month-name");
    this.yearEl = document.getElementById("cal-year");
    this.subtitleEl = document.getElementById("cal-subtitle");
    this.voiceSlotEl = document.getElementById("cal-voice-slot");
    this.weekdaysEl = document.getElementById("cal-weekdays");
    this.gridEl = document.getElementById("cal-grid");
    this.progressEl = document.getElementById("cal-progress");
    this.backBtn = document.getElementById("btn-back-map");

    this.currentMonthIndex = 0;
    this.activeDay = null;
    this.viewedDays = new Set(); // "monthId-day"
    this.voiceController = null;
    this.miniCanvas = null;
    this.miniRaf = null;

    document.getElementById("btn-cal-close").addEventListener("click", () => this.close());
    this.backBtn.addEventListener("click", () => this.close());
    this.el.querySelector(".modal-backdrop").addEventListener("click", () => this.close());
  }

  open(monthIndex) {
    this.currentMonthIndex = monthIndex;
    const month = this.config.months[monthIndex];
    this.activeDay = month.days.length ? month.days[0].day : 1;
    this.render();
    this.el.classList.remove("hidden");
    this.startMiniAnim();
  }

  close() {
    sound.sfxClick();
    this.stopMiniAnim();
    if (this.voiceController) {
      this.voiceController.stop();
      this.voiceController = null;
    }
    this.el.classList.add("hidden");
    this.callbacks.onClose?.(this.currentMonthIndex);
  }

  startMiniAnim() {
    this.stopMiniAnim();
    const tick = (ts) => {
      if (this.miniCanvas && !this.el.classList.contains("hidden")) {
        renderCoupleMiniCanvas(
          this.miniCanvas,
          this.config.characters.left,
          this.config.characters.right,
          ts * 0.001
        );
        this.miniRaf = requestAnimationFrame(tick);
      }
    };
    this.miniRaf = requestAnimationFrame(tick);
  }

  stopMiniAnim() {
    if (this.miniRaf) {
      cancelAnimationFrame(this.miniRaf);
      this.miniRaf = null;
    }
  }

  markDayViewed(monthId, day) {
    this.viewedDays.add(`${monthId}-${day}`);
    this.activeDay = day;
    if (!this.el.classList.contains("hidden")) {
      this.renderGrid();
      this.renderProgress();
    }
  }

  render() {
    const lang = this.callbacks.getLang();
    const month = this.config.months[this.currentMonthIndex];

    this.monthNameEl.textContent = this.callbacks.getMonthName(this.currentMonthIndex);
    this.yearEl.textContent = String(this.config.year);
    this.subtitleEl.textContent = month.subtitle[lang] || month.subtitle.ru;
    this.backBtn.textContent = lang === "ru" ? "НА КАРТУ ▶" : "TO MAP ▶";

    this.voiceController = mountVoicePlayer(this.voiceSlotEl, month.voice, {
      label: lang === "ru" ? "ГОЛОСОВОЕ" : "VOICE NOTE",
    });

    this.weekdaysEl.innerHTML = "";
    for (const wd of WEEKDAYS[lang]) {
      const div = document.createElement("div");
      div.className = "calendar-weekday";
      div.textContent = wd;
      this.weekdaysEl.appendChild(div);
    }

    this.renderGrid();
    this.renderProgress();
  }

  renderGrid() {
    const lang = this.callbacks.getLang();
    const month = this.config.months[this.currentMonthIndex];
    const year = this.config.year;

    const firstJsDay = new Date(year, month.id - 1, 1).getDay();
    const offset = (firstJsDay + 6) % 7;
    const daysInMonth = new Date(year, month.id, 0).getDate();

    const dayMap = new Map();
    for (const d of month.days) dayMap.set(d.day, d);

    this.gridEl.innerHTML = "";
    this.miniCanvas = null;

    for (let i = 0; i < offset; i++) {
      const empty = document.createElement("div");
      empty.className = "cal-cell empty";
      this.gridEl.appendChild(empty);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const cell = document.createElement("div");
      cell.className = "cal-cell";

      const num = document.createElement("span");
      num.className = "cal-cell-num";
      num.textContent = String(d);
      cell.appendChild(num);

      const entry = dayMap.get(d);
      if (entry && entry.items.length > 0) {
        cell.classList.add("has-memory");
        const key = `${month.id}-${d}`;
        const isViewed = this.viewedDays.has(key);

        if (isViewed) {
          cell.classList.add("viewed");
          // Показываем мини-превью фотографии прямо в ячейке календаря (как на d_08!)
          const firstPhoto = entry.items.find((it) => it.type === "photo");
          if (firstPhoto) {
            const thumb = document.createElement("img");
            thumb.className = "cal-thumb-bg";
            thumb.src = firstPhoto.src;
            thumb.alt = "";
            cell.appendChild(thumb);
          }
          const bar = document.createElement("span");
          bar.className = "cal-viewed-bar";
          bar.textContent = lang === "ru" ? "✓ ПРОСМОТРЕНО" : "✓ VIEWED";
          cell.appendChild(bar);
        }

        const badges = document.createElement("div");
        badges.className = "cal-badges";

        if (entry.items.length > 1) {
          const plus = document.createElement("span");
          plus.className = "cal-plus-badge";
          plus.textContent = isViewed ? `×${entry.items.length}` : `+${entry.items.length}`;
          badges.appendChild(plus);
        }

        if (entry.items.some((it) => it.type === "video")) {
          const vid = document.createElement("span");
          vid.className = "cal-video-badge";
          vid.textContent = "🎬";
          badges.appendChild(vid);
        }

        cell.appendChild(badges);

        cell.addEventListener("click", () => {
          sound.sfxPage();
          this.activeDay = d;
          this.callbacks.onOpenDay?.(month, entry);
        });
      }

      if (d === this.activeDay) {
        const mini = document.createElement("canvas");
        mini.className = "cal-couple-canvas";
        mini.width = 48;
        mini.height = 46;
        renderCoupleMiniCanvas(mini, this.config.characters.left, this.config.characters.right, 0);
        this.miniCanvas = mini;
        cell.appendChild(mini);
      }

      this.gridEl.appendChild(cell);
    }
  }

  renderProgress() {
    const lang = this.callbacks.getLang();
    const month = this.config.months[this.currentMonthIndex];
    const total = month.days.length;
    const viewed = month.days.filter((d) => this.viewedDays.has(`${month.id}-${d.day}`)).length;

    if (viewed === 0) {
      this.progressEl.textContent = lang === "ru" ? "нажми на день с фото" : "tap a highlighted day";
    } else {
      this.progressEl.textContent =
        lang === "ru"
          ? `просмотрено ${viewed} из ${total}`
          : `viewed ${viewed} of ${total}`;
    }
  }
}

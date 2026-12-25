// ============================================================================
// МОДАЛЬНОЕ ОКНО: ПОЛАРОИД (ПРОСМОТР ФОТО И ВИДЕО + КАРУСЕЛЬ ДНЯ)
// ============================================================================

import { sound } from "./audio.js?v=9";

const MONTHS_GENITIVE_RU = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];

const MONTHS_SHORT_EN = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const WEEKDAYS_SHORT_RU = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
const WEEKDAYS_SHORT_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export class PolaroidModal {
  constructor(config, callbacks) {
    this.config = config;
    this.callbacks = callbacks; // { getLang, onViewed }

    this.el = document.getElementById("modal-polaroid");
    this.imgEl = document.getElementById("pol-img");
    this.videoEl = document.getElementById("pol-video");
    this.videoCtrlsEl = document.getElementById("pol-video-controls");
    this.vidPlayBtn = document.getElementById("btn-vid-play");
    this.vidMuteBtn = document.getElementById("btn-vid-mute");
    this.captionEl = document.getElementById("pol-caption");
    this.dateEl = document.getElementById("pol-date");
    this.counterEl = document.getElementById("pol-counter");
    this.moreBtn = document.getElementById("btn-pol-more");
    this.prevBtn = document.getElementById("btn-pol-prev");
    this.nextBtn = document.getElementById("btn-pol-next");

    this.month = null;
    this.dayEntry = null;
    this.index = 0;

    document.getElementById("btn-pol-close").addEventListener("click", () => this.close());
    this.el.querySelector(".modal-backdrop").addEventListener("click", () => this.close());
    this.prevBtn.addEventListener("click", () => this.step(-1));
    this.nextBtn.addEventListener("click", () => this.step(1));
    this.moreBtn.addEventListener("click", () => this.step(1));

    this.vidPlayBtn.addEventListener("click", () => {
      if (this.videoEl.paused) {
        this.videoEl.play().catch(() => {});
        this.vidPlayBtn.textContent = "⏸";
      } else {
        this.videoEl.pause();
        this.vidPlayBtn.textContent = "▶";
      }
    });

    this.vidMuteBtn.addEventListener("click", () => {
      this.videoEl.muted = !this.videoEl.muted;
      if (!this.videoEl.muted) {
        this.videoEl.volume = 1;
        if (this.videoEl.paused) this.videoEl.play().catch(() => {});
      }
      this.vidMuteBtn.textContent = this.videoEl.muted ? "🔇" : "🔊";
    });

    this.videoEl.addEventListener("click", () => {
      if (this.videoEl.muted) {
        this.videoEl.muted = false;
        this.videoEl.volume = 1;
        this.vidMuteBtn.textContent = "🔊";
      } else if (this.videoEl.paused) {
        this.videoEl.play().catch(() => {});
        this.vidPlayBtn.textContent = "⏸";
      } else {
        this.videoEl.pause();
        this.vidPlayBtn.textContent = "▶";
      }
    });

    window.addEventListener("keydown", (e) => {
      if (this.el.classList.contains("hidden")) return;
      if (e.key === "Escape") this.close();
      else if (e.key === "ArrowRight") this.step(1);
      else if (e.key === "ArrowLeft") this.step(-1);
    });
  }

  open(month, dayEntry, startIndex = 0) {
    this.month = month;
    this.dayEntry = dayEntry;
    this.index = startIndex;
    this.el.classList.remove("hidden");
    this.render();
    this.callbacks.onViewed?.(month.id, dayEntry.day);
  }

  close() {
    sound.sfxClick();
    this.videoEl.pause();
    this.videoEl.removeAttribute("src");
    this.videoEl.load();
    this.el.classList.add("hidden");
    // Возвращаем фоновую музыку, если она была включена
    sound.resumeBgm();
  }

  step(delta) {
    if (!this.dayEntry || this.dayEntry.items.length <= 1) return;
    sound.sfxPage();
    const len = this.dayEntry.items.length;
    this.index = (this.index + delta + len) % len;
    this.render();
  }

  formatDate(monthId, day) {
    const lang = this.callbacks.getLang();
    const d = new Date(this.config.year, monthId - 1, day);
    const wd = d.getDay();
    if (lang === "ru") {
      return `${day} ${MONTHS_GENITIVE_RU[monthId - 1]}, ${WEEKDAYS_SHORT_RU[wd]}`;
    }
    return `${MONTHS_SHORT_EN[monthId - 1]} ${day}, ${WEEKDAYS_SHORT_EN[wd]}`;
  }

  render() {
    const lang = this.callbacks.getLang();
    const items = this.dayEntry.items;
    const item = items[this.index];

    // Фото или видео
    this.videoEl.pause();
    if (item.type === "video") {
      // Ставим фоновую музыку на паузу, чтобы было чётко слышно звук видео
      sound.pauseBgm();

      this.imgEl.classList.add("hidden");
      this.videoEl.classList.remove("hidden");
      this.videoCtrlsEl.classList.remove("hidden");
      this.videoEl.src = item.src;
      this.videoEl.volume = 1;
      this.videoEl.muted = false;
      this.vidMuteBtn.textContent = "🔊";
      this.videoEl.load();
      this.videoEl.play().then(() => {
        this.vidPlayBtn.textContent = "⏸";
      }).catch((err) => {
        // Глушим только если браузер явно заблокировал автоплей со звуком
        if (err && err.name === "NotAllowedError") {
          this.videoEl.muted = true;
          this.vidMuteBtn.textContent = "🔇";
          this.videoEl.play().catch(() => {});
          this.vidPlayBtn.textContent = "⏸";
        }
      });
    } else {
      sound.resumeBgm();
      this.videoEl.classList.add("hidden");
      this.videoCtrlsEl.classList.add("hidden");
      this.imgEl.classList.remove("hidden");
      this.imgEl.classList.toggle("fit-contain", item.fit === "contain");
      this.imgEl.src = item.src;
    }

    this.captionEl.textContent = item.caption[lang] || item.caption.ru || "";
    this.dateEl.textContent = this.formatDate(this.month.id, this.dayEntry.day);
    this.counterEl.textContent = items.length > 1 ? `${this.index + 1} / ${items.length}` : "";

    // Навигация и синяя кнопка «ещё N фото в этом дне — листай ▶»
    const hasMany = items.length > 1;
    this.prevBtn.classList.toggle("hidden", !hasMany);
    this.nextBtn.classList.toggle("hidden", !hasMany);

    const remaining = items.length - 1 - this.index;
    if (hasMany && remaining > 0) {
      this.moreBtn.classList.remove("hidden");
      this.moreBtn.textContent =
        lang === "ru"
          ? `ещё ${remaining} ${remaining === 1 ? "фото" : "материала"} в этом дне — листай ▶`
          : `${remaining} more in this day — swipe ▶`;
    } else {
      this.moreBtn.classList.add("hidden");
    }
  }
}

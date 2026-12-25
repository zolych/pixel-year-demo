// ============================================================================
// ДЕМО-КОНФИГУРАЦИЯ ПОДАРКА «ПИКСЕЛЬНЫЙ ГОД» (ДЛЯ ПОКАЗА КЛИЕНТАМ)
// ============================================================================

export const CONFIG = {
  year: 2026,
  defaultLang: "ru",
  showLangToggle: true,

  couple: {
    from: { ru: "Саша", en: "Sasha", genitiveRu: "Саши" },
    to: { ru: "Алина", en: "Alina", genitiveRu: "Алины" },
    giftTag: {
      ru: "Для Алины\nот Саши",
      en: "For Alina\nfrom Sasha",
    },
    subtitle: {
      ru: "игра о нашем 2026",
      en: "a game about our 2026",
    },
    startBubble: {
      ru: "Пойдём вспоминать\nнаш год?",
      en: "Ready to relive\nour year?",
    },
    flyoverTitle: {
      ru: "Весь наш 2026 — на одной карте",
      en: "Our entire 2026 — on one map",
    },
  },

  characters: {
    left: {
      nameKey: "from",
      hairStyle: "short",
      hairColor: "#5c3b24",
      skinColor: "#f3c7a4",
      shirtColor: "#2d2a32",
      pantsColor: "#1f2937",
      shoeColor: "#e5e7eb",
    },
    right: {
      nameKey: "to",
      hairStyle: "long",
      hairColor: "#3b2319",
      skinColor: "#f7cfb0",
      shirtColor: "#d99ab5",
      pantsColor: "#27272a",
      shoeColor: "#f3f4f6",
    },
  },

  backgroundMusic: null,

  months: [
    {
      id: 1,
      season: "winter",
      subtitle: { ru: "Начало нашего 2026 ❄️", en: "Start of our 2026 ❄️" },
      voice: null,
      days: [
        {
          day: 14,
          items: [
            {
              type: "photo",
              src: "media/demo/m01.svg",
              caption: {
                ru: "Наш первый вечерний каток в огнях и снегопаде ✨❤️",
                en: "Our first evening ice skating under fairy lights ✨❤️",
              },
            },
          ],
        },
      ],
    },
    {
      id: 2,
      season: "winter",
      subtitle: { ru: "Уютный февраль ☕", en: "Cozy February ☕" },
      voice: null,
      days: [
        {
          day: 14,
          items: [
            {
              type: "photo",
              src: "media/demo/m02.svg",
              caption: {
                ru: "Тёплый раф, смех до слёз и наш самый уютный вечер вдвоём ☕❤️",
                en: "Warm coffee, endless laughter, and our coziest evening ☕❤️",
              },
            },
          ],
        },
      ],
    },
    {
      id: 3,
      season: "spring",
      subtitle: { ru: "Весна и цветущий парк 🌸", en: "Spring in bloom 🌸" },
      voice: null,
      days: [
        {
          day: 21,
          items: [
            {
              type: "photo",
              src: "media/demo/m03.svg",
              caption: {
                ru: "Первая тёплая прогулка под цветущими деревьями 🌸",
                en: "First warm walk under blooming trees 🌸",
              },
            },
          ],
        },
      ],
    },
    {
      id: 4,
      season: "spring",
      subtitle: { ru: "Ночной город 🌃", en: "Night city walks 🌃" },
      voice: null,
      days: [
        {
          day: 18,
          items: [
            {
              type: "photo",
              src: "media/demo/m04.svg",
              caption: {
                ru: "Гуляли по ночному городу до самого рассвета 🌃✨",
                en: "Walking through the night city until sunrise 🌃✨",
              },
            },
          ],
        },
      ],
    },
    {
      id: 5,
      season: "spring",
      subtitle: { ru: "Тёплый май 🌿", en: "Warm May 🌿" },
      voice: null,
      days: [
        {
          day: 10,
          items: [
            {
              type: "photo",
              src: "media/demo/m05.svg",
              caption: {
                ru: "Наш спонтанный пикник на траве — один из лучших дней мая 🍓🌿",
                en: "Our spontaneous picnic on the grass 🍓🌿",
              },
            },
          ],
        },
      ],
    },
    {
      id: 6,
      season: "summer",
      subtitle: { ru: "Началось лето! ☀️", en: "Summer began! ☀️" },
      voice: null,
      days: [
        {
          day: 8,
          items: [
            {
              type: "photo",
              src: "media/demo/m06.svg",
              caption: {
                ru: "Дорога, ветер, любимый плейлист и мы вдвоём 🛵☀️",
                en: "Open road, favorite playlist, and just the two of us 🛵☀️",
              },
            },
          ],
        },
      ],
    },
    {
      id: 7,
      season: "summer",
      subtitle: { ru: "Закаты у воды 🌅", en: "Sunsets by the water 🌅" },
      voice: null,
      days: [
        {
          day: 19,
          items: [
            {
              type: "photo",
              src: "media/demo/m07.svg",
              caption: {
                ru: "Тот самый закат у воды, который хочется пересматривать вечно 🌅❤️",
                en: "That unforgettable sunset by the water 🌅❤️",
              },
            },
          ],
        },
      ],
    },
    {
      id: 8,
      season: "summer",
      subtitle: { ru: "Август и фотобудка 📸", en: "August photobooth 📸" },
      voice: null,
      days: [
        {
          day: 12,
          items: [
            {
              type: "photo",
              src: "media/demo/m08.svg",
              caption: {
                ru: "Легендарная фотобудка — наши самые смешные кадры 📸😜",
                en: "Our funniest photobooth strip 📸😜",
              },
            },
          ],
        },
      ],
    },
    {
      id: 9,
      season: "autumn",
      subtitle: { ru: "Золотая осень 🍂", en: "Golden autumn 🍂" },
      voice: null,
      days: [
        {
          day: 22,
          items: [
            {
              type: "photo",
              src: "media/demo/m09.svg",
              caption: {
                ru: "Шуршали листьями в парке и грели руки горячим какао 🍂☕",
                en: "Autumn leaves and hot cocoa in the park 🍂☕",
              },
            },
          ],
        },
      ],
    },
    {
      id: 10,
      season: "autumn",
      subtitle: { ru: "Киновечер дома 🍿", en: "Cozy movie night 🍿" },
      voice: null,
      days: [
        {
          day: 27,
          items: [
            {
              type: "photo",
              src: "media/demo/m10.svg",
              caption: {
                ru: "Плед, попкорн и марафон любимых фильмов до ночи 🍿💜",
                en: "Blanket, popcorn, and movie marathon 🍿💜",
              },
            },
          ],
        },
      ],
    },
    {
      id: 11,
      season: "autumn",
      subtitle: { ru: "Тёплый ноябрь 🕯️", en: "Warm November 🕯️" },
      voice: null,
      days: [
        {
          day: 16,
          items: [
            {
              type: "photo",
              src: "media/demo/m11.svg",
              caption: {
                ru: "За окном дождь, а дома тепло и уютно, когда ты рядом 🕯️❤️",
                en: "Rain outside, warm and cozy together inside 🕯️❤️",
              },
            },
          ],
        },
      ],
    },
    {
      id: 12,
      season: "winter",
      subtitle: { ru: "Новогодняя сказка 🎄", en: "Holiday magic 🎄" },
      voice: null,
      days: [
        {
          day: 25,
          items: [
            {
              type: "photo",
              src: "media/demo/m12.svg",
              caption: {
                ru: "Нарядили ёлку и загадали желания на следующий год 🎄✨",
                en: "Decorated the tree and made wishes for next year 🎄✨",
              },
            },
          ],
        },
      ],
    },
  ],

  finale: {
    giftLabel: "2027",
    unlockDate: false,
    lockText: {
      title: { ru: "ЕЩЁ НЕ ВРЕМЯ...", en: "NOT YET..." },
      body: {
        ru: "Все 12 месяцев открыты. Последний подарок откроется в новогоднюю ночь — возвращайся сюда после боя курантов.",
        en: "All 12 months are unlocked. The final gift opens on New Year's Eve!",
      },
      ok: { ru: "ПОНЯТНО", en: "GOT IT" },
    },
    stats: {
      days: 365,
      memories: null,
      months: 12,
    },
    letter: {
      title: {
        ru: "С Новым годом, любимая!",
        en: "Happy New Year, my love!",
      },
      voice: null,
      body: {
        ru: `Алина,
спасибо тебе за каждый день этого года — за наш смех до слёз, вечерний каток, тёплые прогулки, закаты у воды и за то, что рядом с тобой даже самый обычный день становится лучшим на свете.

Пусть в новом году у нас будет ещё больше путешествий, уютных вечеров и поводов улыбаться. Я тебя очень сильно люблю ❤️

Твой Саша`,
        en: `Alina,
thank you for every single day of this year — for our endless laughter, evening ice skating, warm walks, and sunsets by the water.

Here's to even more adventures and cozy nights together. I love you so much ❤️

Yours, Sasha`,
      },
    },
    credits: [
      {
        role: { ru: "В ГЛАВНЫХ РОЛЯХ", en: "STARRING" },
        lines: { ru: ["Саша", "Алина"], en: ["Sasha", "Alina"] },
        large: true,
      },
      {
        role: { ru: "СЦЕНАРИЙ", en: "WRITTEN BY" },
        lines: { ru: ["2026 год"], en: ["Year 2026"] },
      },
      {
        role: { ru: "ЛОКАЦИИ", en: "LOCATIONS" },
        lines: { ru: ["все места, где мы были вместе"], en: ["every place we went together"] },
      },
      {
        role: { ru: "САУНДТРЕК", en: "SOUNDTRACK" },
        lines: { ru: ["наш смех"], en: ["our laughter"] },
      },
      {
        role: { ru: "СПЕЦЭФФЕКТЫ", en: "SPECIAL EFFECTS" },
        lines: { ru: ["{count} воспоминаний"], en: ["{count} memories"] },
      },
      {
        role: { ru: "ПРОДОЛЖЕНИЕ СЛЕДУЕТ", en: "TO BE CONTINUED" },
        lines: { ru: ["в 2027 ❤️"], en: ["in 2027 ❤️"] },
      },
    ],
  },
};

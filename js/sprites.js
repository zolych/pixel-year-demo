// ============================================================================
// ДЕТАЛИЗИРОВАННЫЕ ПИКСЕЛЬ-АРТ СПРАЙТЫ (ручная многослойная пиксельная графика)
// Все объекты рисуются на чёткой пиксельной сетке с 3–4 тонами, бликами,
// тёмным контуром #171421 и мягкими тенями на земле.
// ============================================================================

const OUTLINE = "#171421";

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Смешивание hex-цвета с белым (+) или чёрным (-) для авто-теней одежды и волос
function shadeHex(hex, percent) {
  if (!hex || !hex.startsWith("#") || hex.length !== 7) return hex || "#888888";
  const num = parseInt(hex.slice(1), 16);
  let r = (num >> 16) & 255;
  let g = (num >> 8) & 255;
  let b = num & 255;
  if (percent > 0) {
    r = Math.round(r + (255 - r) * percent);
    g = Math.round(g + (255 - g) * percent);
    b = Math.round(b + (255 - b) * percent);
  } else {
    const f = 1 + percent;
    r = Math.round(r * f);
    g = Math.round(g * f);
    b = Math.round(b * f);
  }
  return `rgb(${Math.max(0, Math.min(255, r))},${Math.max(0, Math.min(255, g))},${Math.max(0, Math.min(255, b))})`;
}

// ----------------------------------------------------------------------------
// Подарочная коробка (стартовый экран и финальный подарок 2027 на карте)
// ----------------------------------------------------------------------------
export function drawGiftBox(ctx, cx, cy, scale = 4, openAmount = 0) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  const s = scale;
  const r = (gx, gy, gw, gh, c) => px(ctx, gx * s, gy * s, gw * s, gh * s, c);

  // Мягкая тень под коробкой
  ctx.fillStyle = "rgba(10, 12, 24, 0.34)";
  ctx.beginPath();
  ctx.ellipse(0, 13.5 * s, 16 * s, 4.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Тело коробки (4-тоновый красный)
  r(-13, -4, 26, 17, OUTLINE);
  r(-12, -3, 24, 15, "#d72d3c");
  r(-12, -3, 5, 15, "#eb4958");       // яркий левый край
  r(-11, -2, 2, 13, "#f76d79");       // блик
  r(6, -3, 6, 15, "#b31f2e");         // тень справа
  r(10, -3, 2, 15, "#8f1623");        // глубокая тень
  r(-12, -3, 24, 2, "rgba(0,0,0,0.22)"); // тень под крышкой

  // Золотая вертикальная лента
  r(-3, -3, 6, 15, OUTLINE);
  r(-2, -3, 4, 15, "#f5ca3d");
  r(-2, -3, 1.5, 15, "#ffea8c");
  r(1, -3, 1, 15, "#cf9d1d");

  // Сияние изнутри при открытии
  if (openAmount > 0.05) {
    const glow = ctx.createRadialGradient(0, -4 * s, 2, 0, -4 * s, 18 * s);
    glow.addColorStop(0, `rgba(255, 245, 175, ${Math.min(1, openAmount * 1.4)})`);
    glow.addColorStop(1, "rgba(255, 220, 100, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -4 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Крышка
  const lidLift = Math.round(openAmount * 14);
  const lidRot = -openAmount * 0.28;
  ctx.save();
  ctx.translate(0, -lidLift * s);
  ctx.rotate(lidRot);

  r(-15, -10, 30, 7, OUTLINE);
  r(-14, -9, 28, 5, "#e63946");
  r(-14, -9, 28, 2, "#f6626f");
  r(8, -9, 6, 5, "#bd2230");
  r(-3, -9, 6, 5, OUTLINE);
  r(-2, -9, 4, 5, "#f5ca3d");
  r(-2, -9, 1.5, 5, "#ffea8c");

  // Пышный бант сверху
  r(-9, -16, 8, 7, OUTLINE);
  r(-8, -15, 6, 5, "#f5ca3d");
  r(-7, -14, 3, 2, "#ffef9f");
  r(-5, -12, 3, 2, "#cf9d1d");

  r(1, -16, 8, 7, OUTLINE);
  r(2, -15, 6, 5, "#f5ca3d");
  r(3, -14, 3, 2, "#ffef9f");
  r(2, -12, 3, 2, "#cf9d1d");

  // Центральный узел банта
  r(-3, -15, 6, 6, OUTLINE);
  r(-2, -14, 4, 4, "#e6b425");
  r(-1, -13, 2, 2, "#ffef9f");

  ctx.restore();
  ctx.restore();
}

// ----------------------------------------------------------------------------
// Детализированный пиксельный персонаж (высокодетализированный чиби-RPG стиль)
// ----------------------------------------------------------------------------
export function drawCharacter(ctx, x, y, opts) {
  const {
    scale = 2.8,
    hairStyle = "short",
    hairColor = "#5c3b24",
    skinColor = "#f5caa6",
    shirtColor = "#2d2a32",
    pantsColor = "#1f2937",
    shoeColor = "#f0f2f5",
    facing = "right",
    walkPhase = 0,
    bob = 0,
    time = 0,
    name = "",
  } = opts;

  const s = scale;
  const hairHi = shadeHex(hairColor, 0.28);
  const hairSh = shadeHex(hairColor, -0.30);
  const skinSh = shadeHex(skinColor, -0.14);
  const shirtHi = shadeHex(shirtColor, 0.22);
  const shirtSh = shadeHex(shirtColor, -0.28);
  const pantsSh = shadeHex(pantsColor, -0.25);

  const isMoving = Math.abs(walkPhase) > 0.001;
  const stride = isMoving ? Math.sin(walkPhase) : 0;
  const bounce = isMoving ? Math.abs(Math.sin(walkPhase)) * 1.15 : bob;
  const isBlinking = !isMoving && ((time * 1.1 + (hairStyle === "long" ? 1.8 : 0)) % 4.6) > 4.44;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Мягкая тень под ногами
  ctx.fillStyle = "rgba(12, 16, 30, 0.30)";
  ctx.beginPath();
  ctx.ellipse(0, 1.2 * s, 5.8 * s, 2.1 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const flip = facing === "left" ? -1 : 1;
  ctx.save();
  ctx.translate(0, -bounce * s);
  ctx.scale(flip, 1);

  const r = (gx, gy, gw, gh, c) => px(ctx, gx * s, gy * s, gw * s, gh * s, c);

  // 1. Задняя часть волос (для длинных/каре)
  if (hairStyle === "long") {
    r(-6, -19, 11, 16, OUTLINE);
    r(-5, -18, 9, 14, hairColor);
    r(-5, -17, 3, 12, hairSh);
    r(-2, -16, 2, 10, hairHi);
  } else if (hairStyle === "bob") {
    r(-6, -19, 11, 10, OUTLINE);
    r(-5, -18, 9, 8, hairColor);
    r(-5, -17, 3, 6, hairSh);
  }

  // 2. Ноги и кеды (детальный шаг с белой подошвой)
  const leftSwing = Math.round(stride * 1.6);
  const rightSwing = Math.round(-stride * 1.6);
  const leftLift = Math.max(0, stride) * 1.1;
  const rightLift = Math.max(0, -stride) * 1.1;

  // Дальняя нога
  r(-3 + leftSwing, -6 - leftLift, 4, 6, OUTLINE);
  r(-2 + leftSwing, -5 - leftLift, 2, 3, pantsSh);
  r(-2.5 + leftSwing, -2.2 - leftLift, 3.5, 2.2, OUTLINE);
  r(-2 + leftSwing, -1.8 - leftLift, 2.6, 1.3, shoeColor);
  r(-2 + leftSwing, -0.8 - leftLift, 2.6, 0.6, "#9aa3b2");

  // Ближняя нога
  r(0 + rightSwing, -6 - rightLift, 4, 6, OUTLINE);
  r(1 + rightSwing, -5 - rightLift, 2, 3, pantsColor);
  r(0.5 + rightSwing, -2.2 - rightLift, 3.5, 2.2, OUTLINE);
  r(1 + rightSwing, -1.8 - rightLift, 2.6, 1.3, shoeColor);
  r(1 + rightSwing, -0.8 - rightLift, 2.6, 0.6, "#9aa3b2");

  // 3. Дальняя рука
  const armSwing = Math.round(stride * 1.2);
  r(3, -12 - armSwing, 3, 6, OUTLINE);
  r(3.5, -11 - armSwing, 1.8, 3.5, shirtSh);
  r(3.5, -7.8 - armSwing, 1.6, 1.4, skinSh);

  // 4. Туловище / куртка / худи с тенями и воротником
  r(-5, -13, 10, 8, OUTLINE);
  r(-4, -12, 8, 6, shirtColor);
  r(-4, -12, 3, 6, shirtSh);      // тень сзади
  r(1, -12, 3, 5, shirtHi);       // свет спереди
  r(-1, -12, 1.5, 6, "rgba(0,0,0,0.18)"); // застёжка/молния
  r(-2, -13, 4, 1.5, shirtHi);    // воротник
  r(-4, -6.8, 8, 1, shirtSh);     // нижняя резинка кофты

  // 5. Ближняя рука
  r(-5, -12 + armSwing, 3.5, 6, OUTLINE);
  r(-4.2, -11 + armSwing, 2, 3.6, shirtColor);
  r(-4.2, -11 + armSwing, 0.8, 3.4, shirtHi);
  r(-4.1, -7.8 + armSwing, 1.7, 1.4, skinColor);

  // 6. Голова (объёмный тон кожи + чёткий контур)
  r(-5, -23, 10, 11, OUTLINE);
  r(-4, -22, 8, 9, skinColor);
  r(-4, -22, 2, 9, skinSh);       // боковая тень лица
  r(-4, -14, 8, 1, skinSh);       // тень подбородка

  // Глаза (с морганием и бликом!)
  if (isBlinking) {
    r(0.5, -17.5, 1.5, 0.8, "#1b1626");
    r(3.2, -17.5, 1.3, 0.8, "#1b1626");
  } else {
    r(0.5, -19, 1.6, 2.4, "#1b1626");
    r(0.6, -18.8, 0.7, 0.8, "#ffffff"); // живой блик в глазу
    r(3.1, -19, 1.4, 2.4, "#1b1626");
    r(3.2, -18.8, 0.6, 0.8, "#ffffff");
  }
  // Румянец
  r(-0.5, -16, 1.4, 1, "rgba(236, 106, 128, 0.5)");
  r(3.3, -16, 1.1, 1, "rgba(236, 106, 128, 0.45)");

  // 7. Причёска сверху (с 3 тонами объёма)
  r(-6, -25, 12, 5.5, OUTLINE);
  r(-5, -24, 10, 4, hairColor);
  r(-4, -24, 6, 1.6, hairHi);     // светлый блик сверху
  r(-5, -22, 3, 2, hairSh);

  if (hairStyle === "short") {
    // Текстурная чёлка и затылок как на видео
    r(-6, -22, 4, 6, OUTLINE);
    r(-5, -21, 3.5, 5, hairColor);
    r(-5, -21, 1.6, 5, hairSh);
    r(-2, -26, 6, 2, OUTLINE);
    r(-1, -25, 4.5, 1.8, hairHi);
    r(1, -21, 2, 1.6, hairColor);
    r(3, -21, 1.5, 1.2, hairColor);
  } else if (hairStyle === "curly") {
    r(-6, -26, 12, 4, OUTLINE);
    r(-5, -25, 10, 3, hairColor);
    r(-4, -25, 3, 1.5, hairHi);
    r(1, -25, 3, 1.5, hairHi);
    r(-6, -22, 4, 6, hairColor);
  } else {
    // long / bob — боковая прядь + объёмная чёлка
    r(-5, -21, 4.5, 6.5, hairColor);
    r(-5, -21, 2, 6, hairSh);
    r(-1, -22, 3.5, 2.2, hairColor);
    r(2.5, -22, 2, 1.6, hairColor);
    r(-3, -24, 5, 1.4, hairHi);
  }

  ctx.restore();

  // Имя над персонажем в пиксельной обводке
  if (name) {
    ctx.font = 'bold 9px "Press Start 2P", monospace';
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(18, 16, 28, 0.92)";
    ctx.strokeText(name, 0, (-28 - bounce) * s);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(name, 0, (-28 - bounce) * s);
  }

  ctx.restore();
}

// Миниатюра пары для ячейки календаря
export function renderCoupleMiniCanvas(canvas, charLeft, charRight, time = 0) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const bob = Math.sin(time * 3.5) * 0.45;
  drawCharacter(ctx, 16, 42, { ...charLeft, scale: 1.45, facing: "right", bob, time });
  drawCharacter(ctx, 32, 42, { ...charRight, scale: 1.45, facing: "left", bob: -bob, time });
}

// ----------------------------------------------------------------------------
// Сезонные деревья (ели со снегом, голые зимние, сакура, дубы, осенние, кипарисы)
// ----------------------------------------------------------------------------
export function drawTree(ctx, x, y, style = "pine", variant = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const s = 3;
  const r = (gx, gy, gw, gh, c) => px(ctx, gx * s, gy * s, gw * s, gh * s, c);

  // Мягкая тень на земле
  ctx.fillStyle = "rgba(16, 20, 36, 0.22)";
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 9.5 * s, 3.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  if (style === "pine") {
    // Пышная пиксельная ель (как на d_01 и d_14)
    r(-2, -3, 4, 5, OUTLINE);
    r(-1, -2, 2, 4, "#593b25");

    const tiers = [
      { y: -8, w: 18, h: 5 },
      { y: -13, w: 15, h: 5 },
      { y: -18, w: 11, h: 5 },
      { y: -22, w: 7, h: 4 },
      { y: -25, w: 3, h: 3 },
    ];
    for (const t of tiers) {
      const half = Math.floor(t.w / 2);
      r(-half - 1, t.y - 1, t.w + 2, t.h + 2, OUTLINE);
      r(-half, t.y, t.w, t.h, "#225a46");
      r(-half, t.y, Math.ceil(t.w * 0.48), t.h - 1, "#317d61"); // светлая сторона
      r(half - Math.floor(t.w * 0.3), t.y + 1, Math.floor(t.w * 0.3), t.h - 1, "#163d30"); // тень
      // Снежная шапка по верхнему краю ветвей
      if (variant !== 9) {
        r(-half + 1, t.y, t.w - 2, 1.4, "#edf4fc");
        r(-half + 2, t.y + 1.2, Math.max(1, t.w - 5), 0.8, "#c7d8ec");
      }
    }
  } else if (style === "bare") {
    // Зимнее голое разветвлённое дерево со снежком на ветках (как на d_01!)
    r(-2, -10, 4, 12, OUTLINE);
    r(-1, -9, 2, 10, "#4f3a2e");
    // Левая и правая главные ветви
    r(-7, -16, 6, 3, OUTLINE);
    r(-6, -15, 5, 1.5, "#5c4437");
    r(1, -16, 6, 3, OUTLINE);
    r(1, -15, 5, 1.5, "#5c4437");
    // Верхние веточки
    r(-9, -19, 4, 4, OUTLINE);
    r(-8, -18, 2, 2.5, "#5c4437");
    r(5, -19, 4, 4, OUTLINE);
    r(6, -18, 2, 2.5, "#5c4437");
    r(-2, -20, 4, 6, OUTLINE);
    r(-1, -19, 2, 5, "#5c4437");
    // Снежные шапочки сверху
    r(-8, -20, 3, 1.5, "#eef5fc");
    r(-2, -21, 4, 1.5, "#eef5fc");
    r(5, -20, 3, 1.5, "#eef5fc");
  } else if (style === "cypress") {
    // Стройный кипарис поздней осени (как на d_09 и d_10!)
    r(-1.5, -4, 3, 6, OUTLINE);
    r(-0.8, -3, 1.6, 4, "#593e2a");
    r(-4, -22, 8, 19, OUTLINE);
    r(-5, -19, 10, 13, OUTLINE);
    r(-3, -21, 6, 17, "#2f7b58");
    r(-4, -18, 8, 11, "#2f7b58");
    r(-3, -20, 3, 12, "#459c72");
    r(1, -16, 2.5, 9, "#1f593f");
  } else {
    // Пышное лиственное дерево (сакура / весна / лето / осень)
    const palettes = {
      sakura: ["#ee8eb3", "#fbc2d8", "#c85b86", "#ffdce9"],
      spring: variant % 2 === 0
        ? ["#4db362", "#7ad886", "#2f7f44", "#a3eaab"]
        : ["#5cc059", "#8be07e", "#3a8c3c", "#b5f0a8"],
      summer: variant % 2 === 0
        ? ["#389948", "#5fc465", "#226e32", "#88de89"]
        : ["#44a840", "#76cf5e", "#2b782a", "#a2e58c"],
      autumn: variant % 3 === 0
        ? ["#e06a2b", "#f49744", "#a83f15", "#ffc06b"]
        : variant % 3 === 1
        ? ["#d99b24", "#f3c349", "#9e6812", "#ffe27d"]
        : ["#c74234", "#e56a54", "#8a231c", "#f5947f"],
    };
    const [mid, light, dark, spec] = palettes[style] || palettes.summer;

    // Ствол с корнями
    r(-2.5, -8, 5, 10, OUTLINE);
    r(-1.5, -7, 3, 8, "#6f482c");
    r(-1.5, -7, 1.2, 8, "#8b5d3b");

    // Объёмная крона
    r(-8, -22, 16, 15, OUTLINE);
    r(-10, -19, 20, 9, OUTLINE);
    r(-6, -24, 12, 3, OUTLINE);

    r(-7, -21, 14, 13, mid);
    r(-9, -18, 18, 7, mid);
    r(-5, -23, 10, 3, light);

    // Светотень и пиксельная листва
    r(-7, -20, 8, 6, light);
    r(-5, -21, 4, 3, spec);
    r(1, -13, 6, 5, dark);
    r(-7, -11, 14, 3, dark);
    // Декоративные цветочки/блики на кроне
    r(-6, -15, 2, 1.5, spec);
    r(3, -19, 2, 1.5, spec);
  }

  ctx.restore();
}

// ----------------------------------------------------------------------------
// Большая нарядная Новогодняя Ёлка у финального подарка 2027 (как на d_14!)
// ----------------------------------------------------------------------------
export function drawChristmasTree(ctx, x, y, time = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const s = 3.4;
  const r = (gx, gy, gw, gh, c) => px(ctx, gx * s, gy * s, gw * s, gh * s, c);

  // Тёплое праздничное свечение вокруг ёлки
  const glow = ctx.createRadialGradient(0, -16 * s, 4, 0, -16 * s, 28 * s);
  glow.addColorStop(0, "rgba(255, 232, 128, 0.34)");
  glow.addColorStop(1, "rgba(255, 232, 128, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -16 * s, 28 * s, 0, Math.PI * 2);
  ctx.fill();

  // Тень
  ctx.fillStyle = "rgba(12, 16, 30, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 14 * s, 4.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ствол
  r(-2.5, -4, 5, 6, OUTLINE);
  r(-1.5, -3, 3, 5, "#684228");

  // 5 ярусов пышной зелёной ёлки
  const tiers = [
    { y: -9, w: 22, h: 6 },
    { y: -15, w: 18, h: 6 },
    { y: -20, w: 14, h: 5 },
    { y: -25, w: 10, h: 5 },
    { y: -29, w: 6, h: 4 },
  ];
  for (const t of tiers) {
    const half = Math.floor(t.w / 2);
    r(-half - 1, t.y - 1, t.w + 2, t.h + 2, OUTLINE);
    r(-half, t.y, t.w, t.h, "#2a7d4a");
    r(-half, t.y, Math.ceil(t.w * 0.45), t.h - 1, "#41a862");
    r(half - Math.floor(t.w * 0.3), t.y + 1, Math.floor(t.w * 0.3), t.h - 1, "#1c5734");
    r(-half + 1, t.y, t.w - 2, 1.3, "#eef5fc"); // снежок
  }

  // Мерцающие ёлочные огоньки!
  const lights = [
    { x: -6, y: -6, c: "#ff4d6d" },
    { x: 0, y: -7, c: "#ffe066" },
    { x: 6, y: -6, c: "#5ce1e6" },
    { x: -5, y: -12, c: "#ffe066" },
    { x: 3, y: -13, c: "#ff4d6d" },
    { x: -3, y: -18, c: "#5ce1e6" },
    { x: 2, y: -18, c: "#ffe066" },
    { x: -1, y: -23, c: "#ff4d6d" },
  ];
  lights.forEach((l, idx) => {
    const on = Math.sin(time * 4.5 + idx * 1.3) > -0.2;
    r(l.x, l.y, 1.8, 1.8, on ? l.c : "#4a5568");
  });

  // Золотая звезда на макушке
  const starPulse = Math.sin(time * 5) > 0 ? "#fff3a6" : "#f5ca3d";
  r(-2, -33, 4, 4, OUTLINE);
  r(-1, -32, 2, 2, starPulse);
  r(-0.5, -34, 1, 6, starPulse);
  r(-3, -31.5, 6, 1, starPulse);

  ctx.restore();
}

// ----------------------------------------------------------------------------
// Уютный детализированный домик с дымком из трубы и тёплым светом окон
// ----------------------------------------------------------------------------
export function drawHouse(ctx, x, y, season = "winter", variant = 0, time = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const s = 3;
  const r = (gx, gy, gw, gh, c) => px(ctx, gx * s, gy * s, gw * s, gh * s, c);

  // Тёплое сияние из окон на землю
  const glow = ctx.createRadialGradient(0, -4 * s, 4, 0, -4 * s, 26 * s);
  glow.addColorStop(0, "rgba(255, 224, 130, 0.28)");
  glow.addColorStop(1, "rgba(255, 224, 130, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -4 * s, 26 * s, 0, Math.PI * 2);
  ctx.fill();

  // Тень под домом
  ctx.fillStyle = "rgba(14, 16, 30, 0.28)";
  ctx.fillRect(-16 * s, 1 * s, 32 * s, 4.5 * s);

  // Анимированный пиксельный дымок из трубы!
  for (let i = 0; i < 3; i++) {
    const p = (time * 0.55 + i * 0.33) % 1;
    const sx = 8 + Math.sin(p * 5 + i) * 2.5 + p * 4;
    const sy = -25 - p * 12;
    const sz = 2 + p * 2.5;
    ctx.fillStyle = `rgba(240, 244, 255, ${(1 - p) * 0.55})`;
    ctx.fillRect(Math.round(sx * s), Math.round(sy * s), Math.round(sz * s), Math.round(sz * s));
  }

  // Труба
  r(6, -24, 5, 9, OUTLINE);
  r(7, -23, 3, 7, "#8e4a3d");
  r(7, -23, 1.2, 7, "#b36252");

  // Стены дома
  r(-14, -13, 28, 15, OUTLINE);
  const wallBase = variant % 2 === 0 ? "#efe4c8" : "#e6dac0";
  const wallSh = variant % 2 === 0 ? "#d7c9a6" : "#cbbda0";
  r(-13, -12, 26, 13, wallBase);
  r(-13, -12, 26, 2, wallSh);       // тень под карнизом
  r(9, -12, 4, 13, wallSh);         // правая тень
  // Каменный цоколь
  r(-13, -1, 26, 2, "#8f96a6");

  // Дверь с ручкой
  r(-3, -7, 6, 9, OUTLINE);
  r(-2, -6, 4, 7, "#7c4b2a");
  r(-2, -6, 1.5, 7, "#9a613a");
  r(1, -2.5, 1, 1, "#f7cf46");

  // 4-секционные светящиеся окна
  const drawWin = (wx) => {
    r(wx, -9, 6, 6, OUTLINE);
    r(wx + 1, -8, 4, 4, "#ffe07d");
    r(wx + 1, -8, 2, 2, "#fff4bd");
    r(wx + 2.7, -8, 0.7, 4, "#5c3d28");
    r(wx + 1, -6.3, 4, 0.7, "#5c3d28");
    // Подоконник
    r(wx - 0.5, -3, 7, 1.2, OUTLINE);
  };
  drawWin(-11);
  drawWin(5);

  // Двускатная крыша с черепицей
  const roofDark = variant % 2 === 0 ? "#852a34" : "#354f7a";
  const roofMid = variant % 2 === 0 ? "#a93945" : "#4b6da3";
  const roofLight = variant % 2 === 0 ? "#c8515e" : "#678cc2";
  for (let row = 0; row < 9; row++) {
    const half = 16 - row;
    r(-half, -13 - row, half * 2, 2, OUTLINE);
    r(-half + 1, -13 - row, (half - 1) * 2, 1.2, row % 2 === 0 ? roofMid : roofDark);
    r(-half + 1, -13 - row, Math.max(2, half - 3), 1, roofLight);
  }

  // Снег на крыше зимой
  if (season === "winter") {
    for (let row = 4; row < 9; row++) {
      const half = 16 - row;
      r(-half + 1, -13 - row, (half - 1) * 2, 1.4, "#eef5fc");
    }
    // Сосульки
    r(-13, -11.5, 1.2, 2.2, "#c9e2ff");
    r(-7, -11.5, 1, 1.8, "#c9e2ff");
    r(11, -11.5, 1.2, 2.4, "#c9e2ff");
  }

  ctx.restore();
}

// ----------------------------------------------------------------------------
// Декорации природы: кусты, камни, сугробы, тыквы, подсолнухи, заборы
// ----------------------------------------------------------------------------
export function drawNatureProp(ctx, x, y, kind) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const s = 3;
  const r = (gx, gy, gw, gh, c) => px(ctx, gx * s, gy * s, gw * s, gh * s, c);

  if (kind === "snow_bush") {
    // Сугроб / заснеженный кустик (как на d_01 и d_14!)
    r(-5, -5, 10, 6, OUTLINE);
    r(-6, -3, 12, 4, OUTLINE);
    r(-4, -4, 8, 4, "#eef4fc");
    r(-5, -2.5, 10, 2.5, "#dbe5f2");
    r(-4, -1, 8, 1.2, "#b5c3d8");
  } else if (kind === "rock") {
    // Камень с тенью (как на d_01 и d_14)
    r(-4, -4, 8, 5, OUTLINE);
    r(-3, -3, 6, 3.5, "#8790a2");
    r(-3, -3, 4, 1.6, "#aeb7c9");
    r(0, -1, 3, 1.5, "#606878");
  } else if (kind === "bush_spring" || kind === "bush_summer") {
    r(-5, -5, 10, 6, OUTLINE);
    r(-4, -4, 8, 4, kind === "bush_spring" ? "#56bd66" : "#3fa34e");
    r(-3, -4, 4, 2, "#87e08e");
    // Ягодки или цветочки на кусте
    r(-2, -2.5, 1.2, 1.2, kind === "bush_spring" ? "#ff9ec4" : "#ff5a6e");
    r(1.5, -3, 1.2, 1.2, kind === "bush_spring" ? "#ffe67a" : "#ff5a6e");
  } else if (kind === "pumpkin") {
    // Тыква и осенний кустик (как на d_09!)
    r(-3.5, -4, 7, 5, OUTLINE);
    r(-2.5, -3, 5, 3.5, "#e87424");
    r(-1, -3, 2, 3.5, "#f7973c");
    r(-0.6, -5, 1.4, 1.6, "#3b7a38");
  } else if (kind === "sunflower") {
    r(-0.7, -7, 1.4, 8, "#2f7d38");
    r(-2.5, -10, 5, 5, OUTLINE);
    r(-2, -9.5, 4, 4, "#f7c936");
    r(-1, -8.5, 2, 2, "#59351e");
  } else if (kind === "fence") {
    for (let i = -8; i <= 8; i += 4) {
      r(i - 1, -6, 2.5, 7, OUTLINE);
      r(i - 0.5, -5.5, 1.5, 6, "#d9c29e");
    }
    r(-9, -4, 18, 2, OUTLINE);
    r(-8.5, -3.5, 17, 1, "#c2a57c");
  }

  ctx.restore();
}

// ----------------------------------------------------------------------------
// Снеговик с морковкой, ведёрком/шарфом
// ----------------------------------------------------------------------------
export function drawSnowman(ctx, x, y) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const s = 3;
  const r = (gx, gy, gw, gh, c) => px(ctx, gx * s, gy * s, gw * s, gh * s, c);

  ctx.fillStyle = "rgba(14, 18, 34, 0.24)";
  ctx.beginPath();
  ctx.ellipse(0, 1.5 * s, 6.5 * s, 2.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ветки-руки
  r(-8, -9, 4, 1.2, "#593c28");
  r(4, -9, 4, 1.2, "#593c28");

  // Нижний ком
  r(-5, -7, 10, 8, OUTLINE);
  r(-4, -6, 8, 6, "#f4f8fd");
  r(-4, -2, 8, 2, "#cbd9ec");
  // Голова
  r(-4, -14, 8, 7, OUTLINE);
  r(-3, -13, 6, 5, "#ffffff");
  r(-3, -9.5, 6, 1.5, "#d8e4f3");
  // Красный шарф
  r(-4, -8, 8, 2, "#d83838");
  r(2, -7, 2, 3.5, "#b32424");
  // Глаза, нос-морковка, пуговицы
  r(-2, -12, 1.1, 1.1, OUTLINE);
  r(1, -12, 1.1, 1.1, OUTLINE);
  r(0, -10.6, 3.2, 1.2, "#f07c29");
  r(-0.5, -5, 1.1, 1.1, OUTLINE);
  r(-0.5, -3, 1.1, 1.1, OUTLINE);

  ctx.restore();
}

// ----------------------------------------------------------------------------
// Уличный фонарь с тёплым световым пятном (как на d_01 и d_14!)
// ----------------------------------------------------------------------------
export function drawLamppost(ctx, x, y, glow = true, time = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const s = 3;
  const r = (gx, gy, gw, gh, c) => px(ctx, gx * s, gy * s, gw * s, gh * s, c);

  if (glow) {
    const flicker = 0.94 + Math.sin(time * 3 + x) * 0.06;
    const grad = ctx.createRadialGradient(0, -12 * s, 3, 0, -10 * s, 26 * s * flicker);
    grad.addColorStop(0, "rgba(255, 232, 145, 0.50)");
    grad.addColorStop(0.45, "rgba(255, 224, 128, 0.18)");
    grad.addColorStop(1, "rgba(255, 224, 128, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -10 * s, 26 * s * flicker, 0, Math.PI * 2);
    ctx.fill();
  }

  r(-2, -1, 4, 2, OUTLINE);
  r(-1, -12, 2, 12, OUTLINE);
  r(-0.5, -11, 1, 10, "#50586e");
  r(-3, -16, 6, 5, OUTLINE);
  r(-2, -15, 4, 3, "#ffe98c");
  r(-1, -14.5, 2, 2, "#ffffff");
  r(-3.8, -17.5, 7.6, 2, OUTLINE);

  ctx.restore();
}

// ----------------------------------------------------------------------------
// Деревянный указатель года (2026)
// ----------------------------------------------------------------------------
export function drawSignpost(ctx, x, y, label = "2026") {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const s = 3;
  const r = (gx, gy, gw, gh, c) => px(ctx, gx * s, gy * s, gw * s, gh * s, c);

  ctx.fillStyle = "rgba(12, 16, 30, 0.22)";
  ctx.fillRect(-5 * s, 1 * s, 10 * s, 2.5 * s);

  r(-2, -7, 4, 9, OUTLINE);
  r(-1, -6, 2, 7, "#6c4324");
  r(-11, -15, 22, 9, OUTLINE);
  r(-10, -14, 20, 7, "#8c5731");
  r(-9, -13, 18, 2, "#aa6d40");
  // Снежок на табличке
  r(-10, -15.5, 16, 1.5, "#eef5fc");

  ctx.font = 'bold 10px "Press Start 2P", monospace';
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff0c4";
  ctx.fillText(label, 0, -9 * s + 2);

  ctx.restore();
}

// ----------------------------------------------------------------------------
// Сундук месяца (на каменном пьедестале + луч света при активации!)
// ----------------------------------------------------------------------------
export function drawChest(ctx, x, y, label, opts = {}) {
  const { opened = false, active = false, beam = false, time = 0 } = opts;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const s = 3;
  const r = (gx, gy, gw, gh, c) => px(ctx, gx * s, gy * s, gw * s, gh * s, c);

  // Каменная площадка под сундуком
  ctx.fillStyle = "rgba(125, 134, 155, 0.55)";
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 15 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Вертикальный золотисто-белый луч (как на d_05 при прибытии в месяц!)
  if (beam || active) {
    const beamAlpha = beam ? 0.55 : 0.16 + Math.sin(time * 3) * 0.06;
    const beamGrad = ctx.createLinearGradient(0, -180, 0, 12);
    beamGrad.addColorStop(0, "rgba(255, 245, 180, 0)");
    beamGrad.addColorStop(0.5, `rgba(255, 245, 195, ${beamAlpha})`);
    beamGrad.addColorStop(1, `rgba(255, 224, 110, ${beamAlpha * 0.8})`);
    ctx.fillStyle = beamGrad;
    ctx.fillRect(-11 * s, -180, 22 * s, 192);
  }

  const bounce = active ? Math.sin(time * 5) * 1.4 : 0;
  ctx.save();
  ctx.translate(0, bounce * s);

  if (opened) {
    // Открытый сундук с сокровищным сиянием
    r(-9, -15, 18, 6, OUTLINE);
    r(-8, -14, 16, 4, "#965822");
    r(-8, -14, 16, 1.5, "#bd7432");
    r(-9, -10, 18, 11, OUTLINE);
    r(-8, -9, 16, 9, "#c47928");
    r(-7, -9, 14, 3.5, "#fff090"); // свет внутри
    r(-2, -5.5, 4, 3.5, OUTLINE);
    r(-1, -4.5, 2, 1.8, "#58e68d");
  } else {
    // Закрытый детализированный сундук с золотыми ободами
    r(-9, -12, 18, 13, OUTLINE);
    r(-8, -11, 16, 11, "#c87b22");
    r(-8, -11, 16, 4.5, "#ebb038");
    r(-8, -11, 16, 1.5, "#ffd975");
    // Металлические ленты по бокам
    r(-7, -11, 2, 11, "#f7d458");
    r(5, -11, 2, 11, "#f7d458");
    // Замок
    r(-8, -6.5, 16, 1.8, OUTLINE);
    r(-2.5, -7.5, 5, 4.5, OUTLINE);
    r(-1.5, -6.5, 3, 2.5, "#fff099");
  }

  // Мерцающие пиксельные звёздочки вокруг активного сундука
  if (active) {
    const sp = (time * 2.5) % 1;
    px(ctx, -11 * s, (-17 - sp * 5) * s, 3, 3, "#fff4a8");
    px(ctx, 10 * s, (-14 - ((sp + 0.5) % 1) * 5) * s, 3, 3, "#fff4a8");
    px(ctx, 0, (-21 - ((sp + 0.25) % 1) * 4) * s, 2.5, 2.5, "#ffffff");
  }

  ctx.restore();

  // Табличка с названием месяца
  ctx.font = 'bold 9px "Press Start 2P", monospace';
  ctx.textAlign = "center";
  const textW = ctx.measureText(label).width + 16;
  px(ctx, -textW / 2, 11, textW, 19, "rgba(20, 18, 32, 0.88)");
  ctx.strokeStyle = opened ? "#4ade80" : active ? "#f5cd45" : "#9ba6bd";
  ctx.lineWidth = 2;
  ctx.strokeRect(-textW / 2, 11, textW, 19);
  ctx.fillStyle = opened ? "#86efac" : active ? "#fff2a8" : "#ffffff";
  ctx.fillText(label, 0, 24);

  ctx.restore();
}

// ----------------------------------------------------------------------------
// Облачко реплики над персонажами
// ----------------------------------------------------------------------------
export function drawSpeechBubble(ctx, x, y, text) {
  if (!text) return;
  const lines = text.split("\n");
  ctx.save();
  ctx.font = '600 13px "Montserrat", sans-serif';
  let maxW = 0;
  for (const line of lines) maxW = Math.max(maxW, ctx.measureText(line).width);
  const padX = 16;
  const padY = 10;
  const lineH = 18;
  const bw = Math.max(130, Math.round(maxW + padX * 2));
  const bh = Math.round(lines.length * lineH + padY * 2);
  const bx = Math.round(x - bw / 2);
  const by = Math.round(y - bh - 12);

  // Тень
  ctx.fillStyle = "rgba(12, 14, 24, 0.28)";
  ctx.fillRect(bx + 3, by + 3, bw, bh);

  // Фон и пиксельная рамка
  ctx.fillStyle = "#faf4d8";
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, by, bw, bh);

  // Хвостик
  ctx.fillStyle = "#faf4d8";
  ctx.beginPath();
  ctx.moveTo(x - 7, by + bh - 1);
  ctx.lineTo(x + 7, by + bh - 1);
  ctx.lineTo(x, by + bh + 9);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 7, by + bh);
  ctx.lineTo(x, by + bh + 9);
  ctx.lineTo(x + 7, by + bh);
  ctx.stroke();

  ctx.fillStyle = OUTLINE;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => {
    ctx.fillText(line, x, by + padY + lineH * i + lineH / 2);
  });
  ctx.restore();
}

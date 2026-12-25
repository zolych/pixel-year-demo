// ============================================================================
// ДЕТАЛИЗИРОВАННАЯ КАРТА ГОДА (ПИКСЕЛЬНЫЙ ДИЗЕРИНГ СЕЗОНОВ, РЕКИ, БРУСЧАТКА)
// ============================================================================

import {
  drawCharacter,
  drawChest,
  drawChristmasTree,
  drawGiftBox,
  drawHouse,
  drawLamppost,
  drawNatureProp,
  drawSignpost,
  drawSnowman,
  drawSpeechBubble,
  drawTree,
} from "./sprites.js";

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix, iy) {
  let h = (ix * 374761393 + iy * 668265263) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Матрица упорядоченного пиксельного дизеринга Bayer 4×4 (как переходы в видео!)
const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

// Извилистая дорога через весь год
function roadY(x) {
  return 540 + Math.sin(x * 0.0022) * 110 + Math.cos(x * 0.0049) * 34;
}

// Положение изгиба рек (весной у апреля и осенью у октября — как на видео!)
const SPRING_RIVER_X = 1495;
const AUTUMN_RIVER_X = 3495;

function riverCenterX(baseX, y) {
  return baseX + Math.sin(y * 0.0065) * 42 + Math.cos(y * 0.013) * 16;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Плавный 2D value-noise для органичных сугробов, полянок и границ сезонов
function smoothNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

// Биомы с мягкой многотоновой пиксельной палитрой (в RGB для сверхбыстрого рендера 3px!)
const BIOME_PALETTES = {
  winter: {
    base: hexToRgb("#bec8da"),
    light: hexToRgb("#ccd5e6"),
    dark: hexToRgb("#aeb9ce"),
    road: hexToRgb("#a4b2c9"),
    roadHi: hexToRgb("#b6c3d8"),
    roadEdge: hexToRgb("#7d8aa4"),
  },
  spring: {
    base: hexToRgb("#8ec76b"),
    light: hexToRgb("#9fd479"),
    dark: hexToRgb("#7bb55b"),
    road: hexToRgb("#c6a682"),
    roadHi: hexToRgb("#d6b996"),
    roadEdge: hexToRgb("#937354"),
  },
  summer: {
    base: hexToRgb("#71bb54"),
    light: hexToRgb("#83cb62"),
    dark: hexToRgb("#60a846"),
    road: hexToRgb("#cea979"),
    roadHi: hexToRgb("#debc8f"),
    roadEdge: hexToRgb("#99774d"),
  },
  autumn: {
    base: hexToRgb("#c89a6e"),
    light: hexToRgb("#d6aa7e"),
    dark: hexToRgb("#b6865b"),
    road: hexToRgb("#b58b67"),
    roadHi: hexToRgb("#c79e7a"),
    roadEdge: hexToRgb("#846042"),
  },
  lateAutumn: {
    // Сумеречный ноябрь перед снежной границей (как на кадрах d_09 / d_10!)
    base: hexToRgb("#9998ac"),
    light: hexToRgb("#a7a6ba"),
    dark: hexToRgb("#89889d"),
    road: hexToRgb("#b59883"),
    roadHi: hexToRgb("#c6aa95"),
    roadEdge: hexToRgb("#7d685a"),
  },
  december: {
    base: hexToRgb("#bfcadd"),
    light: hexToRgb("#cdd8ea"),
    dark: hexToRgb("#afbcd2"),
    road: hexToRgb("#a6b4cb"),
    roadHi: hexToRgb("#b8c5da"),
    roadEdge: hexToRgb("#7e8ba6"),
  },
};

// Границы переходов биомов (ширина пиксельно-дизеринговой полосы ~150px!)
const BIOME_BANDS = [
  { name: "winter", start: -400, end: 1080 },
  { name: "spring", start: 1080, end: 2080 },
  { name: "summer", start: 2080, end: 3060 },
  { name: "autumn", start: 3060, end: 3560 },
  { name: "lateAutumn", start: 3560, end: 4040 },
  { name: "december", start: 4040, end: 5600 },
];

export class WorldMap {
  constructor(canvas, config, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.config = config;
    this.callbacks = callbacks;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.worldMinX = -260;
    this.worldMinY = -324;
    this.worldMaxY = 1440;

    this.nodes = [];
    this.buildNodes();
    this.props = this.buildProps();
    this.particles = this.buildParticles();

    // Единый мелкий пиксель-арт масштаб 3px (как у всех спрайтов!) в чанках по 768px
    this.pixelSize = 3;
    this.chunkWidth = 768;
    this.terrainChunks = new Map();

    // Пара персонажей
    this.currentNodeIndex = 0;
    this.coupleX = this.nodes[0].x;
    this.coupleY = this.nodes[0].y;
    this.facing = "right";
    this.isWalking = false;
    this.walkPhase = 0;
    this.walkPath = null;
    this.speechText = "";
    this.beamMonthIndex = -1;

    // Камера
    this.camX = this.coupleX + 45;
    this.camY = this.coupleY - 22;
    this.camZoom = 1;
    this.targetZoom = 1;

    // Пролёт по карте
    this.flyover = null;

    this.time = 0;
    this.lastTs = 0;
    this.rafId = null;

    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.canvas.addEventListener("click", (e) => this.handleClick(e));
  }

  buildNodes() {
    const startX = 280;
    const stepX = 330;

    // 0: Старт
    this.nodes.push({
      index: 0,
      type: "start",
      x: startX,
      y: roadY(startX),
      season: "winter",
    });

    // 1..12: Месяцы
    this.config.months.forEach((m, i) => {
      const x = startX + (i + 1) * stepX;
      this.nodes.push({
        index: i + 1,
        type: "month",
        monthIndex: i,
        monthId: m.id,
        season: m.season,
        x,
        y: roadY(x),
        chestX: x + 22,
        chestY: roadY(x) - 56,
      });
    });

    // 13: Финальный подарок 2027 на мощёной площади
    const finalX = startX + 13 * stepX + 100;
    this.nodes.push({
      index: 13,
      type: "finale",
      season: "winter",
      x: finalX - 88,
      y: roadY(finalX),
      giftX: finalX + 34,
      giftY: roadY(finalX) - 10,
    });

    this.worldMaxX = finalX + 520;
  }

  // Выбор биома с тонким 3px пиксельным дизерингом Bayer 4×4 на границах!
  biomeForPixel(px, py, worldX) {
    const transitionHalf = 66; // 132px полоса мелкого пиксельного дизеринга!
    for (let i = 0; i < BIOME_BANDS.length - 1; i++) {
      const boundary = BIOME_BANDS[i].end;
      if (Math.abs(worldX - boundary) < transitionHalf) {
        const wave = Math.sin(py * 0.085) * 14 + Math.cos(py * 0.04) * 9;
        const t = (worldX + wave - (boundary - transitionHalf)) / (transitionHalf * 2);
        const clamped = Math.max(0, Math.min(1, t));
        const threshold = (BAYER4[Math.abs(py) & 3][Math.abs(px) & 3] + 0.5) / 16;
        return clamped > threshold ? BIOME_BANDS[i + 1].name : BIOME_BANDS[i].name;
      }
    }
    for (const b of BIOME_BANDS) {
      if (worldX >= b.start && worldX < b.end) return b.name;
    }
    return "december";
  }

  seasonAtX(x) {
    if (x < 1080) return "winter";
    if (x < 2080) return "spring";
    if (x < 3060) return "summer";
    if (x < 4040) return "autumn";
    return "winter";
  }

  // Генерация одного закэшированного чанка в чёткой сетке 3×3px через ImageData
  getTerrainChunk(chunkIndex) {
    if (this.terrainChunks.has(chunkIndex)) return this.terrainChunks.get(chunkIndex);

    const PIX = this.pixelSize; // 3px — идеальное совпадение с детализацией спрайтов!
    const cw = this.chunkWidth;
    const ch = this.worldMaxY - this.worldMinY;
    const lw = Math.floor(cw / PIX);
    const lh = Math.floor(ch / PIX);

    // 1. Рисуем логические пиксели в ImageData (супербыстро!)
    const lowCanvas = document.createElement("canvas");
    lowCanvas.width = lw;
    lowCanvas.height = lh;
    const lowCtx = lowCanvas.getContext("2d");
    const imgData = lowCtx.createImageData(lw, lh);
    const data = imgData.data;

    const originX = chunkIndex * cw;
    const originY = this.worldMinY;

    const fin = this.nodes[13];
    const plazaCx = fin.giftX - 10;
    const plazaCy = fin.giftY + 12;
    const plazaR = 104;

    // Кэшируем высоту дороги для каждого столбца X (огромное ускорение!)
    const roadYs = new Float32Array(lw);
    for (let ix = 0; ix < lw; ix++) {
      roadYs[ix] = roadY(originX + (ix + 0.5) * PIX);
    }

    const setPx = (ix, iy, rgb) => {
      if (ix < 0 || ix >= lw || iy < 0 || iy >= lh) return;
      const o = (iy * lw + ix) * 4;
      data[o] = rgb[0];
      data[o + 1] = rgb[1];
      data[o + 2] = rgb[2];
      data[o + 3] = 255;
    };

    const RIVER_DEEP = [56, 136, 224];
    const RIVER_MID = [68, 152, 236];
    const RIVER_FOAM = [122, 192, 248];
    const BANK_SPRING = [110, 166, 90];
    const BANK_AUTUMN = [166, 124, 86];

    for (let iy = 0; iy < lh; iy++) {
      const wy = originY + (iy + 0.5) * PIX;
      const gy = Math.floor((originY + iy * PIX) / PIX);
      const sprRivX = riverCenterX(SPRING_RIVER_X, wy);
      const autRivX = riverCenterX(AUTUMN_RIVER_X, wy);

      for (let ix = 0; ix < lw; ix++) {
        const wx = originX + (ix + 0.5) * PIX;
        const gx = Math.floor((originX + ix * PIX) / PIX);

        // 1. Круглая мощёная площадь под финальным подарком 2027 (мелкие камешки!)
        const distPlaza = Math.hypot(wx - plazaCx, wy - plazaCy);
        if (distPlaza < plazaR) {
          if (distPlaza > plazaR - 4) {
            setPx(ix, iy, [120, 128, 148]);
          } else {
            const brickH = 3;
            const brickW = 5;
            const row = Math.floor(gy / brickH);
            const colShift = (row & 1) ? 2 : 0;
            const bx = ((gx + colShift) % brickW + brickW) % brickW;
            const by = ((gy % brickH) + brickH) % brickH;
            if (bx === 0 || by === 0) {
              setPx(ix, iy, [126, 134, 154]); // тонкий 3px шов между камнями
            } else {
              const bId = hash2D(Math.floor((gx + colShift) / brickW), row);
              const shade = bId < 0.32 ? [206, 213, 228] : bId < 0.7 ? [184, 192, 212] : [162, 171, 194];
              setPx(ix, iy, shade);
            }
          }
          continue;
        }

        const biome = this.biomeForPixel(gx, gy, wx);
        const pal = BIOME_PALETTES[biome];

        // 2. Дорога и реки
        const ry = roadYs[ix];
        const roadDist = Math.abs(wy - ry);
        const inRoadSpan = wx > 108 && wx < fin.giftX - 42;
        const inRoad = inRoadSpan && roadDist < 22;
        const onRoadEdge = inRoadSpan && roadDist >= 19.5 && roadDist < 23;

        const dSpr = Math.abs(wx - sprRivX);
        const dAut = Math.abs(wx - autRivX);
        const inRiver = dSpr < 26 || dAut < 26;
        const onRiverBank = (dSpr >= 26 && dSpr < 31) || (dAut >= 26 && dAut < 31);

        if (inRiver && !inRoad && !onRoadEdge) {
          const nearEdge = (dSpr > 21 && dSpr < 26) || (dAut > 21 && dAut < 26);
          if (nearEdge) {
            setPx(ix, iy, RIVER_FOAM);
          } else {
            const n = smoothNoise(gx * 0.14, gy * 0.08);
            setPx(ix, iy, n > 0.62 ? RIVER_MID : RIVER_DEEP);
          }
          continue;
        }

        if (onRiverBank && !inRoad && !onRoadEdge) {
          setPx(ix, iy, biome === "spring" ? BANK_SPRING : BANK_AUTUMN);
          continue;
        }

        if (onRoadEdge) {
          setPx(ix, iy, pal.roadEdge);
          continue;
        }

        if (inRoad) {
          const rn = smoothNoise(gx * 0.18, gy * 0.18);
          if (roadDist < 8 && rn > 0.56) setPx(ix, iy, pal.roadHi);
          else if (rn < 0.24) setPx(ix, iy, pal.roadEdge);
          else setPx(ix, iy, pal.road);
          continue;
        }

        // 3. Основной пол: мягкий органичный шум (сугробы / солнечные полянки / земля)
        const patch = smoothNoise(gx * 0.045, gy * 0.045);
        let col = pal.base;
        if (patch > 0.64) col = pal.light;
        else if (patch < 0.34) col = pal.dark;
        setPx(ix, iy, col);
      }
    }

    // 2. Тонкие 3px пиксельные микродетали поверх земли (травинки, цветочки, листья, искры снега)
    for (let iy = 2; iy < lh - 2; iy += 3) {
      const wy = originY + (iy + 0.5) * PIX;
      const sprRivX = riverCenterX(SPRING_RIVER_X, wy);
      const autRivX = riverCenterX(AUTUMN_RIVER_X, wy);
      for (let ix = 2; ix < lw - 2; ix += 3) {
        const wx = originX + (ix + 0.5) * PIX;
        if (Math.abs(wy - roadYs[ix]) < 28) continue;
        if (Math.abs(wx - sprRivX) < 35 || Math.abs(wx - autRivX) < 35) continue;
        if (Math.hypot(wx - plazaCx, wy - plazaCy) < plazaR + 8) continue;

        const gx = Math.floor((originX + ix * PIX) / PIX);
        const gy = Math.floor((originY + iy * PIX) / PIX);
        const r = hash2D(gx * 7, gy * 13);
        const biome = this.biomeForPixel(gx, gy, wx);

        if (biome === "spring" || biome === "summer") {
          if (r > 0.87) {
            // Аккуратный v-образный кустик травы (как на d_05!)
            const gCol = biome === "spring" ? [92, 158, 70] : [72, 140, 56];
            setPx(ix - 1, iy, gCol);
            setPx(ix, iy + 1, gCol);
            setPx(ix + 1, iy, gCol);
          } else if (r < 0.022) {
            // Крошечный полевой цветочек
            const fCol = biome === "spring"
              ? (r < 0.008 ? [255, 165, 200] : r < 0.015 ? [255, 240, 150] : [255, 255, 255])
              : (r < 0.011 ? [255, 215, 75] : [255, 255, 255]);
            setPx(ix, iy, fCol);
            setPx(ix, iy + 1, [82, 150, 62]);
          }
        } else if (biome === "autumn" || biome === "lateAutumn") {
          if (r < 0.036) {
            // Опавшие осенние листики 2×1 логических пикселя
            const lCol = r < 0.012 ? [216, 94, 38] : r < 0.024 ? [232, 168, 46] : [182, 60, 44];
            setPx(ix, iy, lCol);
            setPx(ix + 1, iy, lCol);
          }
        } else if (biome === "winter" || biome === "december") {
          if (r < 0.026) {
            // Крошечные снежные блики
            setPx(ix, iy, [242, 247, 255]);
            setPx(ix + 1, iy, [224, 234, 248]);
          }
        }
      }
    }

    lowCtx.putImageData(imgData, 0, 0);

    // 3. Масштабируем в чёткий чанк без сглаживания (PIX = 3) + дорисовываем мостики
    const off = document.createElement("canvas");
    off.width = cw;
    off.height = ch;
    const ctx = off.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(lowCanvas, 0, 0, cw, ch);

    for (const rx of [SPRING_RIVER_X, AUTUMN_RIVER_X]) {
      const bridgeY = roadY(rx) - originY;
      const bx = riverCenterX(rx, roadY(rx)) - originX;
      if (bx > -120 && bx < cw + 120) {
        ctx.fillStyle = "#171421";
        ctx.fillRect(Math.round(bx - 42), Math.round(bridgeY - 27), 84, 54);
        ctx.fillStyle = "#9b673b";
        ctx.fillRect(Math.round(bx - 39), Math.round(bridgeY - 24), 78, 48);
        for (let d = -36; d <= 33; d += 9) {
          ctx.fillStyle = "#7a4c28";
          ctx.fillRect(Math.round(bx + d), Math.round(bridgeY - 24), 3, 48);
          ctx.fillStyle = "#b87e4b";
          ctx.fillRect(Math.round(bx + d + 3), Math.round(bridgeY - 21), 6, 42);
        }
        // Перила моста (шаг 3px)
        ctx.fillStyle = "#5c361a";
        ctx.fillRect(Math.round(bx - 39), Math.round(bridgeY - 27), 78, 6);
        ctx.fillRect(Math.round(bx - 39), Math.round(bridgeY + 21), 78, 6);
        ctx.fillStyle = "#cb9059";
        ctx.fillRect(Math.round(bx - 36), Math.round(bridgeY - 24), 72, 3);
        ctx.fillRect(Math.round(bx - 36), Math.round(bridgeY + 21), 72, 3);
      }
    }

    this.terrainChunks.set(chunkIndex, off);
    return off;
  }

  buildProps() {
    const rand = mulberry32(202612);
    const props = [];

    // Указатель «2026» на старте
    props.push({ type: "sign", x: 185, y: roadY(185) - 24 });

    // Большая нарядная Новогодняя Ёлка прямо над финальной площадью 2027 (как на d_14!)
    const fin = this.nodes[13];
    props.push({ type: "xmas", x: fin.giftX - 24, y: fin.giftY - 128 });

    // Уютные домики с дымком вдоль всего года
    const houseSpots = [
      { x: 105, y: roadY(105) - 150, v: 0 },
      { x: 255, y: roadY(255) + 158, v: 1 },
      { x: 1320, y: roadY(1320) - 165, v: 1 },
      { x: 2440, y: roadY(2440) + 162, v: 0 },
      { x: 3740, y: roadY(3740) + 135, v: 1 }, // синий домик в поздней осени (как на d_09!)
      { x: 4230, y: roadY(4230) - 155, v: 0 }, // красный домик в декабре (как на d_12!)
      { x: 4545, y: roadY(4545) + 150, v: 1 }, // синий домик у финала (как на d_14!)
    ];
    for (const h of houseSpots) {
      props.push({ type: "house", x: h.x, y: h.y, variant: h.v, season: this.seasonAtX(h.x) });
      // Заборчик рядом с весенне-летним домом
      if (h.x > 1100 && h.x < 3100) {
        props.push({ type: "nature", kind: "fence", x: h.x + 68, y: h.y + 8 });
      }
    }

    // Фонари вдоль дороги (особенно в зимних и осенних локациях)
    for (let x = 210; x < this.worldMaxX - 180; x += 240) {
      const side = (Math.floor(x / 240) % 2 === 0) ? 1 : -1;
      const fx = x + (rand() - 0.5) * 26;
      const fy = roadY(fx) + side * 66;
      if (Math.abs(fx - SPRING_RIVER_X) < 75 || Math.abs(fx - AUTUMN_RIVER_X) < 75) continue;
      if (Math.hypot(fx - fin.giftX, fy - fin.giftY) < 130) continue;
      props.push({ type: "lamp", x: fx, y: fy });
    }

    // Снеговики в зимних частях
    const snowmen = [
      { x: 485, y: roadY(485) + 88 },
      { x: 855, y: roadY(855) - 96 },
      { x: 4380, y: roadY(4380) - 94 },
    ];
    for (const sm of snowmen) props.push({ type: "snowman", x: sm.x, y: sm.y });

    // Плотный лес, голые зимние деревья, сакуры, кипарисы, кусты, камни и тыквы!
    for (let x = -140; x < this.worldMaxX + 180; x += 58) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const px = x + (rand() - 0.5) * 46;
        const py = 95 + rand() * 920;
        const ry = roadY(px);

        // Не ставим на дорогу, реки, узлы, дома, площадь 2027
        if (Math.abs(py - ry) < 82) continue;
        if (Math.abs(px - riverCenterX(SPRING_RIVER_X, py)) < 58) continue;
        if (Math.abs(px - riverCenterX(AUTUMN_RIVER_X, py)) < 58) continue;
        if (Math.hypot(px - fin.giftX, py - fin.giftY) < 150) continue;
        if (Math.hypot(px - (fin.giftX - 24), py - (fin.giftY - 128)) < 90) continue;

        let blocked = false;
        for (const n of this.nodes) {
          if (Math.hypot(px - n.x, py - n.y) < 105) { blocked = true; break; }
          if (n.chestX && Math.hypot(px - n.chestX, py - n.chestY) < 92) { blocked = true; break; }
        }
        for (const h of houseSpots) {
          if (Math.hypot(px - h.x, py - h.y) < 96) { blocked = true; break; }
        }
        if (blocked) continue;

        // Определяем стиль дерева/природы в зависимости от биома (в том же 3px масштабе!)
        const tx = Math.floor(px / 3);
        const ty = Math.floor(py / 3);
        const biome = this.biomeForPixel(tx, ty, px);
        const roll = rand();

        if (roll < 0.34) {
          // Мелкий декор: сугробы, камни, кусты, тыквы, подсолнухи
          let kind = "rock";
          if (biome === "winter" || biome === "december") {
            kind = roll < 0.22 ? "snow_bush" : "rock";
          } else if (biome === "spring") {
            kind = roll < 0.25 ? "bush_spring" : "rock";
          } else if (biome === "summer") {
            kind = roll < 0.16 ? "sunflower" : roll < 0.28 ? "bush_summer" : "rock";
          } else {
            kind = roll < 0.22 ? "pumpkin" : "rock";
          }
          props.push({ type: "nature", kind, x: px, y: py });
        } else {
          // Деревья по биому
          let treeStyle = "pine";
          if (biome === "winter" || biome === "december") {
            treeStyle = roll > 0.86 ? "bare" : "pine";
          } else if (biome === "spring") {
            treeStyle = roll > 0.72 ? "sakura" : "spring";
          } else if (biome === "summer") {
            treeStyle = "summer";
          } else if (biome === "autumn") {
            treeStyle = "autumn";
          } else if (biome === "lateAutumn") {
            treeStyle = roll > 0.74 ? "bare" : "cypress";
          }
          props.push({ type: "tree", style: treeStyle, x: px, y: py, variant: Math.floor(rand() * 3) });
        }
      }
    }

    return props;
  }

  buildParticles() {
    const arr = [];
    for (let i = 0; i < 80; i++) {
      arr.push({
        x: Math.random() * 1600,
        y: Math.random() * 1000,
        r: 2 + Math.random() * 2.5,
        vy: 18 + Math.random() * 28,
        vx: -10 + Math.random() * 20,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return arr;
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  start() {
    if (this.rafId) return;
    this.lastTs = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setSpeech(text) {
    this.speechText = text || "";
  }

  setBeamMonth(monthIndex) {
    this.beamMonthIndex = monthIndex;
  }

  walkToNode(targetIndex, onArrive) {
    const target = this.nodes[targetIndex];
    if (!target) return;

    const fromX = this.coupleX;
    const toX = target.x;
    const dist = Math.abs(toX - fromX);

    if (dist < 6) {
      this.currentNodeIndex = targetIndex;
      this.coupleX = toX;
      this.coupleY = target.y;
      if (onArrive) onArrive();
      return;
    }

    this.facing = toX >= fromX ? "right" : "left";
    this.isWalking = true;
    // Плавная прогулка, чтобы успеть полюбоваться переходами сезонов!
    const duration = Math.min(2.6, Math.max(0.85, dist / 245));
    this.walkPath = {
      fromX,
      toX,
      elapsed: 0,
      duration,
      targetIndex,
      onArrive,
    };
  }

  startFlyover(allPhotos, onDone) {
    // По одной лучшей фотографии на каждый месяц (с жёлтой подписью месяца под Полароидом — как на d_12!)
    const thumbs = [];
    this.config.months.forEach((m, idx) => {
      let firstPhoto = null;
      for (const d of m.days) {
        const found = d.items.find((it) => it.type === "photo");
        if (found) { firstPhoto = found; break; }
      }
      if (!firstPhoto) return;
      const img = new Image();
      img.src = firstPhoto.src;
      const node = this.nodes[idx + 1];
      thumbs.push({
        img,
        x: node.x,
        y: node.y - 46,
        label: this.callbacks.getMonthName?.(idx) || "",
        revealT: (node.x - this.nodes[0].x) / (this.nodes[13].x - this.nodes[0].x),
        popped: 0,
      });
    });

    this.flyover = {
      progress: 0,
      duration: 7.4,
      startX: this.nodes[0].x,
      endX: this.nodes[13].x,
      trail: [],
      thumbs,
      onDone,
    };
    this.targetZoom = 0.70;
  }

  handleClick(e) {
    if (this.isWalking || this.flyover) return;
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    const wx = (sx - this.width / 2) / this.camZoom + this.camX;
    const wy = (sy - this.height / 2) / this.camZoom + this.camY;

    for (const n of this.nodes) {
      if (n.type === "month") {
        if (Math.hypot(wx - n.chestX, wy - n.chestY) < 52) {
          this.callbacks.onChestClick?.(n.monthIndex);
          return;
        }
      } else if (n.type === "finale") {
        if (Math.hypot(wx - n.giftX, wy - n.giftY) < 68) {
          this.callbacks.onFinalGiftClick?.();
          return;
        }
      }
    }
  }

  update(dt) {
    this.time += dt;

    if (this.walkPath) {
      this.walkPath.elapsed += dt;
      const rawT = Math.min(1, this.walkPath.elapsed / this.walkPath.duration);
      const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
      this.coupleX = lerp(this.walkPath.fromX, this.walkPath.toX, t);
      this.coupleY = roadY(this.coupleX);
      this.walkPhase += dt * 11.5;

      if (rawT >= 1) {
        const done = this.walkPath.onArrive;
        this.currentNodeIndex = this.walkPath.targetIndex;
        this.isWalking = false;
        this.walkPath = null;
        this.walkPhase = 0;
        if (done) done();
      }
    }

    if (this.flyover) {
      this.flyover.progress += dt / this.flyover.duration;
      const p = Math.min(1, this.flyover.progress);
      const cometX = lerp(this.flyover.startX, this.flyover.endX, p);
      const cometY = roadY(cometX) - 12;
      this.flyover.trail.push({ x: cometX, y: cometY, life: 1 });
      if (this.flyover.trail.length > 72) this.flyover.trail.shift();
      this.flyover.trail.forEach((pt) => { pt.life = Math.max(0, pt.life - dt * 0.85); });

      this.flyover.thumbs.forEach((th) => {
        if (p >= th.revealT - 0.02) {
          th.popped = Math.min(1, th.popped + dt * 3.8);
        }
      });

      this.camX = lerp(this.camX, cometX, dt * 4.5);
      this.camY = lerp(this.camY, cometY, dt * 4.5);
      this.camZoom = lerp(this.camZoom, this.targetZoom, dt * 2.6);

      if (p >= 1) {
        const cb = this.flyover.onDone;
        this.flyover = null;
        this.targetZoom = 1;
        this.currentNodeIndex = 13;
        this.coupleX = this.nodes[13].x;
        this.coupleY = this.nodes[13].y;
        if (cb) cb();
      }
    } else {
      const targetCamX = this.coupleX + (this.currentNodeIndex === 0 ? 55 : 22);
      const targetCamY = this.coupleY - 22;
      this.camX = lerp(this.camX, targetCamX, Math.min(1, dt * 5));
      this.camY = lerp(this.camY, targetCamY, Math.min(1, dt * 5));
      this.camZoom = lerp(this.camZoom, this.targetZoom, Math.min(1, dt * 4));
    }

    for (const pt of this.particles) {
      pt.y += pt.vy * dt;
      pt.x += (pt.vx + Math.sin(this.time * 1.4 + pt.phase) * 14) * dt;
      if (pt.y > this.height + 10) {
        pt.y = -10;
        pt.x = Math.random() * this.width;
      }
      if (pt.x < -10) pt.x = this.width + 10;
      if (pt.x > this.width + 10) pt.x = -10;
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    const viewHalfW = (this.width / 2) / this.camZoom + 180;
    const minX = this.camX - viewHalfW;
    const maxX = this.camX + viewHalfW;

    // 1. Отрисовка закэшированных пиксельных чанков ландшафта (земля + дизер-переходы + реки + дорога + площадь 2027)
    const startChunk = Math.floor(minX / this.chunkWidth);
    const endChunk = Math.floor(maxX / this.chunkWidth);
    ctx.imageSmoothingEnabled = false;
    for (let c = startChunk; c <= endChunk; c++) {
      const chunkCanvas = this.getTerrainChunk(c);
      ctx.drawImage(chunkCanvas, c * this.chunkWidth, this.worldMinY);
    }

    // 2. Живые анимированные блики на реках
    this.drawRiverRipples(ctx, minX, maxX);

    // 3. Пиксельные жёлтые шаговые квадратики к следующему месяцу (как на d_01!)
    this.drawSteppingDots(ctx);

    // 4. Сортировка всех объектов по Y для правильной глубины
    const drawables = [];

    for (const p of this.props) {
      if (p.x < minX - 80 || p.x > maxX + 80) continue;
      drawables.push({
        y: p.y,
        draw: () => {
          if (p.type === "tree") drawTree(ctx, p.x, p.y, p.style, p.variant);
          else if (p.type === "xmas") drawChristmasTree(ctx, p.x, p.y, this.time);
          else if (p.type === "house") drawHouse(ctx, p.x, p.y, p.season, p.variant, this.time);
          else if (p.type === "snowman") drawSnowman(ctx, p.x, p.y);
          else if (p.type === "lamp") drawLamppost(ctx, p.x, p.y, true, this.time);
          else if (p.type === "sign") drawSignpost(ctx, p.x, p.y, String(this.config.year));
          else if (p.type === "nature") drawNatureProp(ctx, p.x, p.y, p.kind);
        },
      });
    }

    // Сундуки 12 месяцев
    for (const n of this.nodes) {
      if (n.type === "month" && n.chestX > minX - 80 && n.chestX < maxX + 80) {
        const visited = this.callbacks.isMonthVisited?.(n.monthIndex) || false;
        const active = !this.flyover && (n.index === this.currentNodeIndex + 1 || n.index === this.currentNodeIndex);
        const beam = this.beamMonthIndex === n.monthIndex;
        const label = this.callbacks.getMonthName?.(n.monthIndex) || "";
        drawables.push({
          y: n.chestY,
          draw: () => drawChest(ctx, n.chestX, n.chestY, label, { opened: visited, active, beam, time: this.time }),
        });
      }
    }

    // Финальный подарок 2027 на мощёной площади
    const fin = this.nodes[13];
    if (fin.giftX > minX - 120 && fin.giftX < maxX + 120) {
      drawables.push({
        y: fin.giftY + 26,
        draw: () => {
          const pulse = Math.sin(this.time * 3) * 2.2;
          // Праздничный золотой ореол вокруг подарка
          const aura = ctx.createRadialGradient(fin.giftX, fin.giftY, 10, fin.giftX, fin.giftY, 72);
          aura.addColorStop(0, "rgba(255, 224, 118, 0.34)");
          aura.addColorStop(1, "rgba(255, 224, 118, 0)");
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(fin.giftX, fin.giftY, 72, 0, Math.PI * 2);
          ctx.fill();

          drawGiftBox(ctx, fin.giftX, fin.giftY + pulse, 2.5, 0);
          ctx.font = 'bold 12px "Press Start 2P", monospace';
          ctx.textAlign = "center";
          ctx.lineWidth = 4;
          ctx.strokeStyle = "#171421";
          ctx.strokeText(this.config.finale.giftLabel, fin.giftX, fin.giftY + 56);
          ctx.fillStyle = "#ffe575";
          ctx.fillText(this.config.finale.giftLabel, fin.giftX, fin.giftY + 56);
        },
      });
    }

    // Пара персонажей
    if (!this.flyover) {
      const names = this.callbacks.getCharNames?.() || { left: "", right: "" };
      const bob = this.isWalking ? 0 : Math.sin(this.time * 3.2) * 0.45;
      drawables.push({
        y: this.coupleY + 4,
        draw: () => {
          drawCharacter(ctx, this.coupleX - 20, this.coupleY, {
            ...this.config.characters.left,
            name: names.left,
            facing: this.isWalking ? this.facing : "right",
            walkPhase: this.walkPhase,
            bob,
            time: this.time,
          });
          drawCharacter(ctx, this.coupleX + 20, this.coupleY, {
            ...this.config.characters.right,
            name: names.right,
            facing: this.isWalking ? this.facing : "left",
            walkPhase: this.walkPhase + 0.65,
            bob: -bob,
            time: this.time,
          });
        },
      });
    }

    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    // Облачко реплики
    if (!this.flyover && this.speechText && !this.isWalking) {
      drawSpeechBubble(ctx, this.coupleX, this.coupleY - 94, this.speechText);
    }

    // Эффект пролёта кометы
    if (this.flyover) {
      this.renderFlyoverEffects(ctx);
    }

    ctx.restore();

    // Погодные частицы и уютная атмосферная виньетка
    this.renderWeatherParticles(ctx);
    this.renderVignette(ctx);
  }

  drawRiverRipples(ctx, minX, maxX) {
    for (const rx of [SPRING_RIVER_X, AUTUMN_RIVER_X]) {
      if (rx < minX - 100 || rx > maxX + 100) continue;
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      for (let i = 0; i < 16; i++) {
        const y = ((i * 75 + this.time * 28) % (this.worldMaxY - 40)) + 20;
        const ry = roadY(rx);
        if (Math.abs(y - ry) < 34) continue;
        const cx = riverCenterX(rx, y) + Math.sin(i * 2.4) * 10;
        ctx.fillRect(Math.round(cx - 5), Math.round(y), 10, 3);
      }
    }
  }

  drawSteppingDots(ctx) {
    if (this.flyover || this.currentNodeIndex >= 13) return;
    const from = this.nodes[this.currentNodeIndex];
    const next = this.nodes[this.currentNodeIndex + 1];
    if (!from || !next) return;

    // Чёткие квадратные золотые пиксельные маркеры на тропинке (как на d_01!)
    const count = 7;
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const x = lerp(from.x, next.x, t);
      const y = roadY(x);
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 4.5 - i * 0.55);
      ctx.fillStyle = "#171421";
      ctx.fillRect(Math.round(x - 6), Math.round(y - 6), 12, 12);
      ctx.fillStyle = `rgba(247, 212, 76, ${pulse})`;
      ctx.fillRect(Math.round(x - 4), Math.round(y - 4), 8, 8);
    }
  }

  renderFlyoverEffects(ctx) {
    const f = this.flyover;
    // Светящийся бусинный шлейф кометы (как на d_09, d_10, d_12!)
    for (let i = 0; i < f.trail.length; i++) {
      const pt = f.trail[i];
      const rad = 5 + (i / f.trail.length) * 13;
      ctx.fillStyle = `rgba(255, 228, 125, ${pt.life * 0.78})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    if (f.trail.length) {
      const head = f.trail[f.trail.length - 1];
      const grad = ctx.createRadialGradient(head.x, head.y, 4, head.x, head.y, 52);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.35, "rgba(255, 228, 118, 0.92)");
      grad.addColorStop(1, "rgba(255, 224, 102, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 52, 0, Math.PI * 2);
      ctx.fill();
    }

    // Всплывающие полароиды с жёлтой подписью месяца (как на d_12!)
    for (const th of f.thumbs) {
      if (th.popped <= 0) continue;
      const sc = th.popped;
      ctx.save();
      ctx.translate(th.x, th.y - (1 - sc) * 20);
      ctx.scale(sc, sc);
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "rgba(0,0,0,0.48)";
      ctx.shadowBlur = 14;
      ctx.fillRect(-38, -44, 76, 86);
      ctx.shadowBlur = 0;
      if (th.img.complete && th.img.naturalWidth > 0) {
        ctx.drawImage(th.img, -33, -39, 66, 66);
      }
      // Жёлтая пиксельная подпись месяца под Полароидом
      if (th.label) {
        ctx.font = 'bold 9px "Press Start 2P", monospace';
        ctx.textAlign = "center";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#171421";
        ctx.strokeText(th.label, 0, 56);
        ctx.fillStyle = "#ffe575";
        ctx.fillText(th.label, 0, 56);
      }
      ctx.restore();
    }
  }

  renderWeatherParticles(ctx) {
    const season = this.seasonAtX(this.camX);
    ctx.save();
    for (const pt of this.particles) {
      if (season === "winter") {
        ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), Math.round(pt.r + 1), Math.round(pt.r + 1));
      } else if (season === "spring") {
        ctx.fillStyle = "rgba(255, 186, 212, 0.85)";
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), Math.round(pt.r + 2), Math.round(pt.r));
      } else if (season === "summer") {
        const a = 0.35 + 0.45 * Math.sin(this.time * 3 + pt.phase);
        ctx.fillStyle = `rgba(255, 246, 170, ${a})`;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 3, 3);
      } else {
        ctx.fillStyle = pt.phase > 3 ? "rgba(224, 110, 42, 0.85)" : "rgba(238, 180, 52, 0.85)";
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), Math.round(pt.r + 3), Math.round(pt.r + 1));
      }
    }
    ctx.restore();
  }

  renderVignette(ctx) {
    const grad = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      Math.min(this.width, this.height) * 0.34,
      this.width / 2,
      this.height / 2,
      Math.max(this.width, this.height) * 0.72
    );
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, "rgba(8, 12, 28, 0.32)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }
}

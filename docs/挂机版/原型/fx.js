/* global window, document */
'use strict';

// 所有发光点以原画的 1672 × 941 像素标定。画布只绘制光，不读取或变换原画。
function mountGlow(canvas, art, levels = [11, 11, 11]) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  canvas.width = 1280;
  canvas.height = 720;
  canvas.style.pointerEvents = 'none';
  ctx.setTransform(1280 / 1672, 0, 0, 720 / 941, 0, 0);
  ctx.globalCompositeOperation = 'lighter';

  const gold = '#ffb453', blue = '#50bfff', fire = '#ff5f18';
  const violet = '#b384ff', jade = '#50ffca';
  const tau = 2 * Math.PI;
  const pulse = phase => 0.5 - 0.5 * Math.cos(tau * phase);
  const fract = n => n - Math.floor(n);
  const textures = new Map();
  let time = 0;

  // 每种颜色只创建一次柔光贴片，粒子共享贴片，避免逐帧执行模糊滤镜。
  function glow(x, y, radius, color, opacity, height = radius) {
    if (opacity < 0.01) return;
    let texture = textures.get(color);
    if (!texture) {
      texture = document.createElement('canvas');
      texture.width = texture.height = 96;
      const g = texture.getContext('2d');
      const gradient = g.createRadialGradient(48, 48, 0, 48, 48, 48);
      gradient.addColorStop(0, '#fff');
      gradient.addColorStop(0.13, color);
      gradient.addColorStop(0.47, color + '62');
      gradient.addColorStop(1, color + '00');
      g.fillStyle = gradient;
      g.fillRect(0, 0, 96, 96);
      textures.set(color, texture);
    }
    ctx.globalAlpha = opacity;
    ctx.drawImage(texture, x-radius, y-height, radius*2, height*2);
  }

  function glint(x, y, size, color, power, angle = 0) {
    if (power < 0.02) return;
    const r = size * Math.sqrt(power);
    glow(x, y, r * 1.9, color, power * 0.6);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = power;
    ctx.fillStyle = '#fffbe6';
    ctx.beginPath();
    ctx.moveTo(r, 0);
    for (let i = 0; i < 4; i++) {
      ctx.quadraticCurveTo(r * 0.07, r * 0.07, 0, r);
      ctx.rotate(Math.PI / 2);
    }
    ctx.fill();
    ctx.restore();
  }

  function wings(points, color) {
    points.forEach(([x, y], i) => {
      const phase = time / (3.7 + (i % 4) * 0.56) + i * 0.38;
      glint(x, y, 13 + i % 3 * 4, i % 3 ? color : gold, pulse(phase) ** 4, phase * 0.36);
    });
  }

  function jewel(x, y, color, phase = 0) {
    const p = pulse(time / 3.4 + phase);
    glow(x, y, 51 + p * 13, color, 0.08 + p * 0.37);
    glint(x, y, 26, color, p * 0.8, 0.12);
  }

  // 细长的高光沿剑芯或弓弦掠过，两端自然消隐。
  function trace(x, y, tx, ty, color, seconds, width) {
    const u = fract(time / seconds + 0.22);
    const power = pulse(u) ** 0.65;
    ctx.save();
    ctx.translate(x + (tx-x)*u, y + (ty-y)*u);
    ctx.rotate(Math.atan2(ty-y, tx-x));
    glow(0, 0, 109, color, 0.68*power, width);
    glow(0, 0, 72, '#fffbea', 0.9*power, 3);
    glint(0, 0, width * 0.86, color, power, 0.65);
    ctx.restore();
  }

  // 两段短弧绕过剑刃，空出护手和剑尖，避免整条剑身过曝。
  function filament(x, y, tx, ty, color, phase) {
    const length = Math.hypot(tx-x, ty-y);
    const progress = fract(time / 2.65 + phase);
    const strength = pulse(progress);
    if (strength < 0.03) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(Math.atan2(ty-y,tx-x));
    ctx.beginPath();
    for (let j=0; j<=30; j++) {
      const u = (j/30 - 0.5)*0.34 + progress;
      if (u < 0 || u > 1) continue;
      const a = Math.sin(u*16 - time*4.5 + phase*6.28);
      const offset = a*34 + Math.sin(39*u + time*6)*5 + Math.sin(153*u - time*12)*2;
      ctx.lineTo(u*length, offset * Math.sin(u*Math.PI)**0.6);
    }
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.globalAlpha = strength*0.32;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.globalAlpha = strength*0.86;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff4d9';
    ctx.stroke();
    ctx.restore();
  }

  function swordsman() {
    const [weapon, armor, feather] = levels;
    const hot = art === 'ember', color = hot ? fire : blue;
    const x = hot ? 656 : 672, tipX = hot ? 294 : 304, tipY = hot ? 812 : 802;
    if (feather >= 4) {
      const tips = [[445,183],[1258,49],[583,344],[1064,169],[1460,193],[297,150],
        [520,65],[1224,301],[639,214],[1393,104],[486,268],[1310,228]];
      wings(tips.slice(0, feather >= 11 ? 12 : Math.min(8, feather)), blue);
      if (feather >= 11) {
        trace(746, 215, 377, 81, blue, 4.1, 19);
        trace(984, 204, 1366, 68, blue, 4.5, 19);
      }
      if (feather >= 12) wings([[410,88],[592,112],[646,295],[1242,120],[1397,152],[1120,188]], gold);
    }
    if (armor >= 4) jewel(853, 181, blue);
    if (armor >= 11) {
      glint(979, 152, 18, gold, pulse(time/3.1)**4);
      glint(821, 322, 15, blue, pulse(time/3.7 + 0.6)**3);
    }
    if (armor >= 12) jewel(809, 407, blue, 0.3);
    if (weapon < 4) return;
    jewel(x, 436, color, 0.55);
    trace(x, 436, tipX, tipY, color, 2.65, weapon >= 11 ? 36 : 18);
    if (weapon >= 12) trace(tipX, tipY, x, 436, gold, 3.3, 22);
    if (weapon >= 11) {
      filament(x,436,tipX,tipY,color,0.22);
      filament(x,436,tipX,tipY,gold,0.71);
    }
    if (weapon < 7) return;
    const p = pulse(time / 2.65 + 0.56);
    glint(tipX, tipY, 48, color, p * 0.82, 0.27);
    glow(tipX, tipY + 3, 110, color, 0.45*p, 14);
    for (let i = 0; i < (weapon >= 11 ? 18 : 6); i++) {
      const f = fract(i * 0.618);
      const u = fract(i * 0.41 + time / (2.5 + i % 4 * 0.42));
      const sx = tipX + (x - tipX) * f + 44 * Math.sin(i * 9.4 + u);
      const sy = tipY + (436 - tipY) * f - u * 89;
      glow(sx, sy, 3.5, i % 3 ? gold : color, pulse(u), 6);
    }
  }

  function archer() {
    wings([[432,203],[1308,92],[632,141],[1375,215],[1480,100],[391,100],
      [518,307],[1245,292],[762,685],[515,522]], gold);
    jewel(960, 197, jade);
    jewel(1163, 248, jade, 0.36);
    jewel(1135, 393, jade, 0.65);
    trace(1090, 73, 1013, 606, jade, 3.8, 14);
  }

  function mage() {
    wings([[415,134],[1342,265],[592,354],[1072,14],[931,466],[1518,157],
      [1289,68],[338,71],[565,230],[1220,479]], violet);
    jewel(873, 171, violet);
    jewel(1251, 144, violet, 0.48);
    glow(626, 185, 91, violet, 0.19 + 0.3*pulse(time/3.9));
    for (let i = 0; i < 10; i++) {
      const u = fract(i * 0.39 + time / (3.5 + i % 3));
      glint(628 + 79 * Math.sin(i*3.6 + u), 185-u*125, 9, violet, pulse(u));
    }
  }

  function duel() {
    const t = time % 1.8;
    const impact = pulse(Math.min(t/0.94, 1)) ** 2;
    glow(898, 396, 108, blue, 0.15 + impact * 0.45);
    glint(898, 396, 77, gold, impact, 0.3+t*0.32);
    for (let i = 0; i < 26; i++) {
      const u = (t - 0.3 - 0.16 * fract(i * 0.54)) / (0.58 + i % 4 * 0.09);
      if (u < 0 || u > 1) continue;
      const distance = (2-u)*u * (72 + i % 6 * 16);
      const angle = 2.4*i;
      const x = 898 + Math.cos(angle)*distance, y = 396 + Math.sin(angle)*distance + 51*u*u;
      const color = i % 3 ? gold : blue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      glow(0, 0, 28 - 21*u, color, pulse(u)**0.65, 3.6);
      ctx.restore();
    }
    wings([[195,329],[355,474],[1141,323],[1324,283],[464,440]], blue);
    glow(1042, 344, 19, gold, 0.15 + impact * 0.38);
  }

  function boss() {
    const p = pulse(time / 3.8);
    glow(562, 268, 39, gold, 0.23+p*0.55, 22);
    glow(562, 268, 64, gold, 0.44*p, 3);
    glow(559, 346, 70, blue, 0.23+p*0.3);
    for (let i = 0; i < 24; i++) {
      const u = fract(i * 0.427 + time / (1.25 + i % 4 * 0.24));
      const offset = (12 + 51*u) * Math.sin(i*2.8 + u*5);
      const x = 555 + (256 + i % 6 * 18) * u;
      const y = 343 + 111*u + 18*Math.sin(3.8*u) + offset;
      const mist = i % 3 === 0;
      glow(x, y, mist ? 50 : 7, blue, pulse(u) * (mist ? 0.15 : 0.84), mist ? 29 : 4);
    }
    wings([[318,178],[445,441],[905,279],[588,168],[201,821],[754,674]], blue);
  }

  const paint = { knight:swordsman, ember:swordsman, archer, mage, duel, boss }[art];
  if (!paint) return () => {};
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const step = 1000/30;
  let frame, last, next;
  function draw(now) {
    frame = window.requestAnimationFrame(draw);
    if (now < next - 1) return;
    if (last !== undefined) time += Math.min(now-last, 100) / 1000;
    last = now;
    next = Math.max(now, next) + step;
    ctx.clearRect(0, 0, 1672, 941);
    paint();
  }
  function stop() {
    window.cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, 1672, 941);
  }
  function sync() {
    stop();
    if (document.hidden || reduced.matches) return;
    last = undefined;
    next = 0;
    frame = window.requestAnimationFrame(draw);
  }
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  sync();
  return () => {
    document.removeEventListener('visibilitychange', sync);
    reduced.removeEventListener('change', sync);
    stop();
  };
}

window.mountGlow = mountGlow;

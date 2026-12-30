'use strict';

// 所有发光点以原画的 1672 × 941 像素标定。画布只绘制光，不读取或变换原画。
// 胸甲的坐标依次是主宝石、腰饰、肩甲、下摆。羽翼从翼根向外延伸，左右独立计时。
const profiles = {
  knight: {
    armor: [[853,181],[842,302],[979,152],[809,407]],
    wings: [[746,215,603,75,302,65],[984,204,1170,50,1476,50]],
    tips: [[445,183],[1258,49],[583,344],[1064,169],[1460,193],[297,150],
      [520,65],[1224,301],[639,214],[1393,104],[486,268],[1310,228],[586,367],[1393,296]],
  },
  archer: {
    armor: [[960,197],[975,315],[879,167],[959,394]],
    wings: [[724,181,543,82,273,43],[1011,194,1235,100,1500,42]],
    tips: [[432,203],[1308,92],[632,141],[1375,215],[1480,100],[391,100],
      [518,307],[1245,292],[361,160],[1434,166],[616,340],[1348,256],[465,87],[1494,274]],
  },
  mage: {
    armor: [[873,171],[863,276],[966,165],[932,470]],
    wings: [[767,170,561,82,302,64],[1042,172,1250,27,1530,57]],
    tips: [[415,134],[1342,265],[592,354],[1080,98],[1474,225],[1518,157],
      [1289,68],[338,71],[565,230],[1224,348],[502,340],[1425,113],[277,241],[1555,40]],
  },
};

// 转成 RGB 十六进制，使贴片边缘可以直接使用带透明度的颜色。
function tint(hue) {
  const channel = offset => {
    const k = (offset + hue / 30 + 12) % 12;
    const value = 0.63 - 0.36 * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255).toString(16).padStart(2, '0');
  };
  return '#' + channel(0) + channel(8) + channel(4);
}

// 三组参数顺序均为武器、铠甲、翅膀。-1 或 null 表示空槽，色相 0 是红色。
export function mountGlow(canvas, art, levels = [11,11,11], additions = [0,0,0], hues = []) {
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

  const profile = profiles[art === 'ember' ? 'knight' : art];
  const hidden = [canvas.closest?.('.unarmed'), false, canvas.closest?.('.bare')];
  function effect(slot, original, originalHue) {
    const missing = hidden[slot] || !Number.isFinite(levels[slot]) || levels[slot] < 0;
    const lv = missing ? 0 : Math.min(15, Math.floor(levels[slot]));
    const add = missing ? 0 : Math.max(0, Math.min(10, Math.floor(additions[slot] || 0)));
    const custom = Number.isFinite(hues[slot]);
    const hue = custom ? hues[slot] : originalHue;
    return {
      lv, add, force: Math.min(1, 0.09 + lv * 0.083),
      main: custom ? tint(hue) : original,
      edge: tint(hue + 44 - lv * 2.2),
      accent: tint(46 - add * 3.5),
    };
  }
  const mageArt = art === 'mage', bowArt = art === 'archer', hot = art === 'ember';
  const gem = mageArt ? violet : bowArt ? jade : blue;
  const hue = mageArt ? 266 : bowArt ? 164 : 202;
  const weapon = effect(0, hot ? fire : gem, hot ? 18 : hue);
  const armor = effect(1, gem, hue);
  const wing = effect(2, bowArt ? gold : gem, bowArt ? 39 : hue);
  if (profile && ![weapon, armor, wing].some(e => e.lv || e.add)) return () => {};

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

  function backgroundStars(points, color) {
    points.forEach(([x, y], i) => {
      const phase = time / (3.7 + (i % 4) * 0.56) + i * 0.38;
      glint(x, y, 13 + i % 3 * 4, i % 3 ? color : gold, pulse(phase) ** 4, phase * 0.36);
    });
  }

  function jewel(x, y, e, phase = 0) {
    const p = pulse(time / (4.5 - 0.1 * e.lv) + phase);
    const size = 19 + e.lv * 3;
    glow(x, y, size * (1 + 0.25*p), e.main, e.force * (0.16 + p * 0.34));
    glint(x, y, 6 + e.lv * 1.8, e.edge, e.force * (0.16 + p * 0.66), 0.12);
  }

  // 直线刃光与杖身反光。强化逐级加宽外晕，内芯维持纤细。
  function trace(x, y, tx, ty, color, seconds, width, intensity = 1, offset = 0.22) {
    const u = fract(time / seconds + offset);
    const power = pulse(u) ** 0.65 * intensity;
    const length = Math.min(109, Math.hypot(tx - x, ty - y) * 0.28);
    ctx.save();
    ctx.translate(x + (tx-x)*u, y + (ty-y)*u);
    ctx.rotate(Math.atan2(ty-y, tx-x));
    glow(0, 0, length, color, 0.68*power, width);
    glow(0, 0, length * 0.66, '#fffbea', 0.9*power, 3);
    glint(0, 0, width * 0.86, color, power, 0.65);
    ctx.restore();
  }

  // 每条二次曲线只取 7 个相邻采样点，光尾由暖色向图鉴主色过渡。
  function stream([x, y, cx, cy, tx, ty], e, seconds, offset, reverse = false) {
    const head = fract(time / seconds + offset);
    const strength = pulse(head) ** 0.5 * e.force;
    if (strength < 0.03) return;
    for (let i = 6; i >= 0; i--) {
      const u = head - i * (0.012 + e.lv * 0.0015);
      if (u < 0) continue;
      const a = reverse ? u : 1-u, b = 1-a;
      const px = x*a*a + 2*cx*a*b + tx*b*b, py = y*a*a + 2*cy*a*b + ty*b*b;
      const fade = strength * (1 - i / 7);
      glow(px, py, 8 + e.lv * 2.2, i > 3 ? gold : i > 1 ? e.edge : e.main, fade * 0.46);
      if (i === 0) glint(px, py, 9 + e.lv * 1.6, e.main, fade, head * 0.54);
    }
  }

  // 电弧只覆盖刃线的一段，端点收束到剑尖、弓弦和杖柄。
  function filament(x, y, tx, ty, color, phase, radius, speed) {
    const length = Math.hypot(tx-x, ty-y);
    const progress = fract(time / speed + phase);
    const strength = pulse(progress);
    if (strength < 0.03) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(Math.atan2(ty-y,tx-x));
    ctx.beginPath();
    for (let j=0; j<=30; j++) {
      const u = (j/30 - 0.5)*0.34 + progress;
      if (u < 0 || u > 1) continue;
      const a = Math.sin(u*16 - time*4.5 + phase*tau);
      const offset = a*radius + Math.sin(39*u + time*6)*5 + Math.sin(153*u - time*12)*2;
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

  // 追加独立于强化。每级多一颗环绕的金色光点，紧贴宝石或翼脊，避免覆盖面部。
  function accents(x, y, e, radius, offset = 0) {
    if (!e.add) return;
    const ring = radius * (0.7 + e.add * 0.055);
    const turn = time * (0.52 + e.add * 0.04) + offset;
    for (let i = 0; i < e.add; i++) {
      const phase = turn + tau * i / e.add;
      const px = x + Math.cos(phase)*ring, py = y + Math.sin(phase)*ring*0.58;
      const power = 0.35 + 0.56*pulse(time/2.2 + i*0.37);
      glow(px, py, 8 + e.add*0.72, e.accent, power * 0.66);
      if (i % 3 === 0) glint(px, py, 10 + e.add, gold, power, phase*0.27);
    }
  }

  function plumage() {
    const { lv, main, edge, force } = wing;
    const [left, right] = profile.wings;
    for (const [x,y] of [profile.tips[0], profile.tips[1]]) accents(x, y, wing, 57, x);
    if (!lv) return;
    const count = Math.min(profile.tips.length, lv + 1);
    for (let i = 0; i < count; i++) {
      const [x,y] = profile.tips[i];
      const phase = time / (3.7 + (i % 4) * 0.56) + i * 0.38;
      const power = force * (0.16 + 0.84 * pulse(phase) ** 3);
      glint(x, y, 8 + lv * 0.8 + i % 3 * 4, i % 3 ? main : gold, power, phase * 0.36);
      if (lv >= 7) {
        const f = fract(phase + 0.14);
        glow(x + (x < 830 ? -1 : 1)*f*55, y+f*80, 4 + lv * 0.28, edge, pulse(f)*force, 10);
      }
    }
    if (lv < 4) return;
    const speed = 5.2 - lv*0.1;
    stream(left, wing, speed, 0.22);
    stream(right, wing, speed + 0.4, 0.31);
    if (lv >= 11) {
      trace(left[0], left[1], left[4], left[5], main, speed, 8 + lv);
      trace(right[0], right[1], right[4], right[5], main, speed+0.4, 8 + lv);
    }
    if (lv >= 13) {
      stream(left, wing, 5.5, 0.75, true);
      stream(right, wing, 5.8, 0.68, true);
    }
  }

  function cuirass() {
    const { lv, force, main } = armor;
    const [[x,y], [waistX,waistY], [sx,sy], [lowerX,lowerY]] = profile.armor;
    accents(x, y, armor, 41);
    if (!lv) return;
    jewel(x, y, armor, 0.13);
    if (lv >= 3) glint(waistX, waistY, 8 + lv, main, force * pulse(time / 3.7 + 0.6) ** 2);
    if (lv >= 5) glint(sx, sy, 7 + lv, gold, force * pulse(time / 3.1) ** 3);
    if (lv >= 7) trace(x, y, waistX, waistY, armor.edge, 4.4 - lv*0.08, lv*1.4, force * 0.86);
    if (lv >= 11) glow(x, y, 57 + lv, main, 0.27 + 0.2*pulse(time/3.5), 5);
    if (lv >= 12) jewel(lowerX, lowerY, armor, 0.3);
    if (lv >= 14) trace(waistX, waistY, lowerX, lowerY, gold, 3.5, lv, 0.82, 0.64);
  }

  function blade(x, y, tx, ty, span) {
    const { lv, main, edge, force } = weapon;
    if (lv < 4) return;
    const seconds = 3.75 - lv * 0.1;
    const width = (7 + lv * 2.6) * span;
    trace(x, y, tx, ty, main, seconds, width, force);
    if (lv >= 11) {
      filament(x,y,tx,ty,main,0.22,width*0.96,seconds);
      filament(x,y,tx,ty,gold,0.71,width*0.88,seconds);
    }
    if (lv >= 12) trace(tx,ty,x,y,gold,seconds+0.75,width*0.6);
    if (lv < 7) return;
    const p = pulse(time / seconds + 0.56);
    glint(tx, ty, (15 + 3*lv) * span, main, p * 0.82, 0.27);
    glow(tx, ty+3, 10*lv*span, main, 0.45*p, 14);
    const dust = lv >= 11 ? 18 + (lv-11)*2 : lv;
    for (let i = 0; i < dust; i++) {
      const f = fract(i * 0.618);
      const u = fract(i * 0.41 + time / (2.5 + i % 4 * 0.42));
      const sx = tx + (x - tx) * f + 44 * span * Math.sin(i * 9.4 + u);
      const sy = ty + (y - ty) * f - u * (34 + 5*lv);
      glow(sx, sy, 2 + lv*0.17, i % 3 ? gold : edge, pulse(u), 6);
    }
    if (lv === 15) glint(tx, ty, 62*span, gold, 0.78 * (1-p), time*0.43);
  }

  function swordsman() {
    const x = hot ? 656 : 672, tipX = hot ? 294 : 304, tipY = hot ? 812 : 802;
    accents(x, 436, weapon, 68);
    if (!weapon.lv) return;
    jewel(x, 436, weapon, 0.55);
    blade(x, 436, tipX, tipY, 1);
  }

  const upperBow = [1163,248,1205,143,1088,70], lowerBow = [1135,393,1162,535,1013,606];
  function archer() {
    const { lv, force, main } = weapon;
    accents(1163, 248, weapon, 57);
    if (!lv) return;
    jewel(1163, 248, weapon, 0.36);
    if (lv >= 3) jewel(1135, 393, weapon, 0.65);
    blade(1090, 73, 1013, 606, 0.58);
    if (lv >= 6) {
      stream(upperBow, weapon, 4.2-lv*0.1, 0.16);
      stream(lowerBow, weapon, 4.2-lv*0.1, 0.27);
    }
    if (lv >= 10) glint(1088, 70, 3*lv, main, force * pulse(time / 3.1 + 0.43), 0.44);
    if (lv >= 13) {
      stream(upperBow, weapon, 3.7, 0.66, true);
      stream(lowerBow, weapon, 3.7, 0.78, true);
    }
  }

  function mage() {
    const { lv, main, edge, force } = weapon;
    accents(1251,144,weapon,73);
    if (!lv) return;
    jewel(1251,144,weapon,0.48);
    if (lv < 4) return;
    blade(951, 755, 1140, 347, 0.5);
    glow(626, 185, 36 + lv*5, main, force * (0.19 + 0.3*pulse(time/3.9)));
    for (let i = 0; i < lv; i++) {
      const u = fract(i * 0.39 + time / (3.5 + i % 3));
      glint(628 + 79 * Math.sin(i*3.6 + u), 185-u*125, 9, edge, pulse(u) * force);
    }
    if (lv >= 8) {
      const radius = 41 + 4*lv;
      for (let i = 0; i < 12; i++) {
        const a = time * (0.75 + lv*0.07) + (i % 6)*0.095 + (i < 6 ? 0 : Math.PI);
        const x = 1251 + radius*Math.cos(a), y = 144 + radius*0.66*Math.sin(a) - (x-1251)*0.36;
        glow(x, y, 4 + (i%6)*2.3, i < 6 ? gold : edge, force * (i%6+1)*0.14);
      }
    }
    if (lv >= 11) glint(1251,144,6*lv,gold,pulse(time/2.5),time*0.3);
    if (lv >= 13) trace(1157, 298, 1235, 171, main, 2.2, lv*1.5, 0.83);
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
    backgroundStars([[195,329],[355,474],[1141,323],[1324,283],[464,440]], blue);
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
    backgroundStars([[318,178],[445,441],[905,279],[588,168],[201,821],[754,674]], blue);
  }

  function wolfboss(){
    glow(651,320,36,gold,0.4+0.5*pulse(time/2.9),12);
    backgroundStars([[139,196],[315,47],[447,173],[530,94],[557,227],[657,196]],fire);
    trace(443,179,329,36,fire,3.7,18);
  }
  function fireboss(){
    for(let i=0;i<52;i++){
      const t=fract(i*.48+time/(2+i%6*.49));
      const x=70+fract(i*.618)*880+Math.sin(t*5+i)*57;
      glow(x,830-t*653,4+i%7,i%3?fire:gold,pulse(t),14);
    }
  }
  function deepice(){
    trace(466,433,824,311,violet,1.7,30);
    glint(822,315,87,violet,pulse(time/1.7),time*.4);
    glow(796,208,55,blue,.4+pulse(time/3)*.4);
  }
  const lord = /^lord(\d+)$/.exec(art);
  function weather() {
    const id=Number(lord[1])-4;
    const hue=[153,168,195,42,51,349,195,276,25,168,246,312][id];
    const color=tint(hue);
    const fall=id===0 || id===4 || id===9;
    for(let i=0;i<38;i++){
      const u=fract(i*.3145+time/(2.8+(i%6)*.54));
      const x=95+fract(.618*i+id*.22)*925+Math.sin(u*6+i)*(id===3?108:35);
      const y=65+710*(fall?u:1-u);
      if(i%9===0)glint(x,y,18,color,pulse(u)**3,u*2);
      else glow(x,y,3+i%6,i%5?color:gold,.79*pulse(u),id===3?3:10+i%4);
    }
  }
  const paint = lord ? weather : { knight:swordsman, ember:swordsman, archer, mage, duel, boss, fireboss, wolfboss, deepice, deeplava:fireboss }[art];
  if (!paint) return () => {};
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const step = 1000/30;
  let frame, next;
  function render() {
    ctx.clearRect(0, 0, 1672, 941);
    if (profile) {
      plumage();
      cuirass();
    }
    paint();
  }
  function draw(now) {
    frame = window.requestAnimationFrame(draw);
    if (now < next - 1) return;
    next = Math.max(now, next) + step;
    // 轮询可能重建画布。以 RAF 时间为准，让不同窗口和重新挂载后的流光保持相位。
    time = now / 1000;
    render();
  }
  function stop() {
    window.cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, 1672, 941);
  }
  function sync() {
    stop();
    if (document.hidden) return;
    if (reduced.matches) {
      time = 0;
      if (profile) render();
      return;
    }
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
    textures.clear();
  };
}




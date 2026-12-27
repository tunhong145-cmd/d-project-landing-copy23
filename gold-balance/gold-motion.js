// 鎏金天秤 — all geometry is in the original photograph's coordinate system.
(() => {
  'use strict';
  const dial = document.querySelector('#glow');
  const photo = document.querySelector('#stone');
  const screen = document.querySelector('#calculator');
  const ctx = dial?.getContext('2d');
  if (!ctx || !photo || !screen || !document.body.classList.contains('gold')) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, PI, exp } = Math;
  const width = 1794, height = 877;

  // The two hung trays must stay upright even as the triangular fulcrum rocks.
  // Keep the printed tick marks, plinth, and upright completely stationary.
  const beam = new Path2D('M1099 245Q1100 214 1131 217L1305 218L1297 192H1412L1401 218L1583 216Q1614 216 1607 256L1594 270H1567L1545 258L1375 268L1355 301L1334 267L1163 257L1140 269H1111Z');
  const pans = [
    { x:1127, shape:new Path2D('M1104 246H1150V266L1247 513L1264 519Q1252 574 1130 578Q1016 574 996 522L1008 516L1104 266Z') },
    { x:1581, shape:new Path2D('M1558 246H1604V266L1700 515L1709 523Q1684 577 1581 578Q1462 577 1444 520L1460 514L1558 266Z') }
  ];
  // Narrow clean plate beneath the movable metalwork, matched to the studio light.
  const underlay = new Path2D('M1096 208L1299 207V191H1413V208H1613V266L1708 520Q1690 591 1580 587Q1470 590 1441 548L1440 511L1552 265L1367 271L1364 285H1344L1340 274L1154 265L1267 512V543Q1222 590 1128 587Q1020 586 995 521L1096 267Z');
  const ivory = ctx.createLinearGradient(1220, 570, 1430, 210);
  ivory.addColorStop(0, '#ffecd0');
  ivory.addColorStop(.52, '#fde7ca');
  ivory.addColorStop(1, '#f9dfc0');
  const pedestal = new Path2D('M1032 736Q1050 722 1230 716Q1352 737 1477 716Q1620 720 1672 736V777Q1647 797 1350 795Q1066 793 1032 776Z');
  const rim = new Path2D();
  rim.ellipse(1350, 423, 377, 380, 0, -PI, 0);
  const clamp = n => Math.max(0, Math.min(1, n));
  let visible = true, frame = 0, last = 0, time = 0;
  let slope = 0, speed = 0, burst = 0, target = 0, position = 0;

  function layer(mask) {
    ctx.save();
    ctx.clip(mask);
    ctx.drawImage(photo, 0, 0, width, height);
    ctx.restore();
  }

  function reflection(x, y, size, energy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = clamp(energy);
    const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
    wash.addColorStop(0, '#fff');
    wash.addColorStop(.13, '#fffbd2e0');
    wash.addColorStop(.42, '#fff3a94f');
    wash.addColorStop(1, '#ffe67a00');
    ctx.fillStyle = wash;
    ctx.fillRect(-size, -size, 2*size, 2*size);
    ctx.fillStyle = '#fffef6';
    ctx.rotate(.13 * sin(time));
    ctx.beginPath();
    for (let i=0; i<4; i++) {
      ctx.moveTo(-size*.05, 0);
      ctx.quadraticCurveTo(0, -5, 0, -size*(i%2 ? 1 : .74));
      ctx.quadraticCurveTo(0, -5, size*.05, 0);
      ctx.rotate(PI/2);
    }
    ctx.fill();
    ctx.restore();
  }

  function balance(angle) {
    ctx.fillStyle = ivory;
    ctx.fill(underlay);
    ctx.save();
    ctx.translate(1354, 288);
    ctx.rotate(angle);
    ctx.translate(-1354, -288);
    layer(beam);
    ctx.restore();
    for (const pan of pans) {
      const arm = pan.x - 1354;
      const dx = arm*(cos(angle)-1) + 44*sin(angle);
      const dy = arm*sin(angle) + 44*(1-cos(angle));
      ctx.save();
      ctx.translate(dx, dy);
      layer(pan.shape);
      const shine = Math.max(0, sin(time*1.8 + Math.sign(arm)*PI/2)) ** 6;
      reflection(pan.x + 86*sin(time*1.8), 529, 55, .86*shine + burst*.24);
      ctx.restore();
    }
  }

  function polish() {
    const phase = -2.94 + 2.74*position;
    const x = 1350 + 377*cos(phase), y = 423 + 380*sin(phase);
    const gleam = ctx.createRadialGradient(x, y, 0, x, y, 144);
    gleam.addColorStop(0, '#fffdeb');
    gleam.addColorStop(.39, '#fff1907a');
    gleam.addColorStop(1, '#ffee8100');
    ctx.strokeStyle = gleam;
    ctx.lineWidth = 29;
    ctx.stroke(rim);
    reflection(x, y, 79 + 29*burst, .8 + .16*cos(time*4) + .25*burst);
    const sx = 1350 + 365*sin(time*1.05 - .9);
    const stripe = ctx.createLinearGradient(sx - 118, 726, sx + 118, 796);
    stripe.addColorStop(0, '#fff6c000');
    stripe.addColorStop(.4, '#fff6b536');
    stripe.addColorStop(.5, '#fffbd6b2');
    stripe.addColorStop(.62, '#fff4a141');
    stripe.addColorStop(1, '#fff6c000');
    ctx.fillStyle = stripe;
    ctx.fill(pedestal);
    reflection(1354, 232, 58, burst);
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (last && now - last < 31) return;
    const dt = last ? Math.min(.05, (now-last)/1000) : 0;
    last = now;
    time += dt;
    // A small damped recoil on a change of amount or duration; always settles.
    speed -= dt * (66*slope + 5.4*speed);
    slope += dt * speed;
    burst *= exp(-dt * 1.28);
    const sweep = .5 - .47*cos(time*1.1);
    position += ((sweep + burst*(target-sweep)) - position) * (1-exp(-dt*(7+burst*9)));
    ctx.setTransform(dial.width/width, 0, 0, dial.height/height, 0, 0);
    ctx.clearRect(845, 0, width-845, height);
    balance(.038*sin(time*1.8) + .045*Math.tanh(slope));
    polish();
  }

  function sync() {
    if (document.hidden || screen.hidden || !visible || motion.matches ||
        !photo.complete || !photo.naturalWidth || !dial.clientWidth) {
      cancelAnimationFrame(frame);
      last = frame = speed = burst = slope = 0;
      ctx.resetTransform();
      ctx.clearRect(0, 0, dial.width, dial.height);
      return;
    }
    const pixelWidth = Math.min(1240, Math.round(dial.clientWidth*Math.max(2,devicePixelRatio)));
    if (pixelWidth !== dial.width) {
      dial.width = pixelWidth;
      dial.height = Math.round(pixelWidth*height/width);
    }
    if (!frame) frame = requestAnimationFrame(tick);
  }
  window.addEventListener('jade-pulse', ({detail}) => {
    if (!frame) return;
    const level = clamp(Number(detail?.level) || 0);
    const dragging = detail?.kind === 'amount';
    const sign = dragging ? Math.sign(level-target) : (slope>0 ? -1 : 1);
    speed = sign * (dragging ? 5.2 : 9.6);
    target = level;
    burst = 1;
  });
  new ResizeObserver(sync).observe(photo);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(photo);
  new MutationObserver(sync).observe(screen, {attributeFilter:['hidden']});
  photo.addEventListener('load', sync);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  sync();
})();

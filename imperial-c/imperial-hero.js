// All coordinates follow the artwork, not the device's pixel density.
(() => {
  'use strict';
  const canvas = document.querySelector('#glow');
  const image = document.querySelector('#stone');
  const calculator = document.querySelector('#calculator');
  const ctx = canvas?.getContext('2d');
  if (!ctx || !image || !calculator) return;

  const W = 1796, H = 876, TAU = Math.PI * 2;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = v => Math.max(0, Math.min(1, v));
  const { sin, cos } = Math;
  // The slightly tilted rim isn't an ellipse. Trace the actual gold inlay
  // and use arc length, so the travelling reflection never leaves its edge.
  const outline = 'M1361 40 C1565 40 1643 240 1643 353 C1643 564 1484 759 1288 759 ' +
    'C1066 759 986 559 986 441 C986 191 1221 40 1361 40Z';
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', outline);
  const arcLength = path.getTotalLength();
  const rim = new Path2D(outline);
  const jade = new Path2D(outline);
  jade.ellipse(1301, 395, 71, 86, .42, 0, TAU);
  const copyMask = ctx.createLinearGradient(W * .535, 0, 985, 0);
  copyMask.addColorStop(0, '#fff');
  copyMask.addColorStop(1, 'transparent');

  let time = 0, frame = 0, last = 0, inView = true;
  let flash = 0, level = 0, tilt = 0, orbit = .865;
  const waves = [];

  function halo(x, y, radius, color, opacity) {
    const paint = ctx.createRadialGradient(x, y, 0, x, y, radius);
    paint.addColorStop(0, color);
    paint.addColorStop(1, color + '00');
    ctx.globalAlpha = clamp(opacity);
    ctx.fillStyle = paint;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function glint(x, y, size, opacity, angle) {
    if (opacity < .012) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    halo(0, 0, size * 1.4, '#ffda60', opacity * .51);
    halo(0, 0, size * .52, '#fffec9', opacity);
    ctx.globalAlpha = clamp(opacity);
    ctx.fillStyle = '#fffef3';
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.moveTo(size * -.065, 0);
      ctx.quadraticCurveTo(-size * .032, -size * .069, 0, -size * (i % 2 ? .79 : 1));
      ctx.quadraticCurveTo(size * .032, -size * .069, size * .065, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.fill();
    ctx.restore();
  }

  function illuminate() {
    ctx.save();
    ctx.clip(jade, 'evenodd');
    // Broad translucent light passing through the mineral at an angle.
    const offset = 1330 + 405 * sin(time * .79 - 1) + tilt * 95;
    const light = ctx.createLinearGradient(offset - 157, 302, offset + 157, 508);
    light.addColorStop(0, '#beffdd00');
    light.addColorStop(.33, '#beffdd3d');
    light.addColorStop(.48, '#fffed992');
    light.addColorStop(.52, '#ecfff766');
    light.addColorStop(.71, '#baffcf28');
    light.addColorStop(1, '#baffcf00');
    ctx.globalAlpha = .32 + flash * .47;
    ctx.fillStyle = light;
    ctx.fillRect(975, 30, 680, 742);
    halo(1285 + 122 * sin(time * 1.36), 555 - 93 * sin(time * 1.36), 210, '#bdfec3', .17 + .11 * cos(time * 2));
    halo(1300, 396, 270, '#fffcab', flash * .5);
    ctx.restore();

    const point = path.getPointAtLength(orbit * arcLength);
    const gleam = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, 158);
    gleam.addColorStop(0, '#fffffe');
    gleam.addColorStop(.42, '#fff6a6ec');
    gleam.addColorStop(1, '#fff6a600');
    ctx.strokeStyle = gleam;
    ctx.lineWidth = 6;
    ctx.globalAlpha = .86;
    ctx.stroke(rim);
    const intensity = .66 + .24 * sin(time * 3.8) + flash * .25;
    glint(point.x, point.y, 67 + 26 * intensity + 34 * flash, intensity, .13 + .33 * sin(time));
    glint(1264, 326, 64, Math.max(0, cos(time * 2.1 + .8)) ** 6 * .7 + flash, -.15);
    glint(1574, 585, 82, Math.max(0, sin(time * 1.78 - 1)) ** 6 * .91, .33);
    // Sparse motes rising along the inner veins.
    for (let i = 0; i < 17; i++) {
      const phase = (time * .19 + i * .618) % 1;
      const x = 1317 + 242 * sin(i * 12.37) + phase * 28;
      const y = 420 + 209 * cos(i * 6.83) - phase * 99;
      if ((x - 1300) ** 2 + (y - 390) ** 2 < 105 ** 2) continue;
      const weight = sin(phase * Math.PI) ** 5;
      halo(x, y, 15, '#fff4aa', .54 * weight);
      ctx.globalAlpha = .88 * weight;
      ctx.fillStyle = '#fffde4';
      ctx.beginPath();
      ctx.arc(x, y, 1.6 + i % 3, 0, TAU);
      ctx.fill();
    }
  }

  // Refract just the reflection below the stone. Align slices on physical
  // pixel boundaries; subpixel seams here would look like thin scanlines.
  function refract() {
    const w = canvas.width, h = canvas.height;
    const start = Math.ceil(.876 * h);
    const stride = Math.ceil((h - start) / 55);
    const sourceScale = image.naturalHeight / h;
    ctx.save();
    ctx.resetTransform();
    ctx.globalAlpha = 1;
    for (let row = start; row < h; row += stride) {
      const depth = (row - start) / (h - start);
      const swell = depth * (.85 + flash * .85);
      const drift = sin(depth * 11 - time * 2.25) + .31 * cos(depth * 36 - time * 3.8);
      const dy = sin(depth * 16 - time * 2.8) + .35 * sin(depth * 31 - time * 3.1);
      const source = Math.min(h - stride, row + dy * swell * h * .006);
      ctx.drawImage(image, 0, source * sourceScale, image.naturalWidth, stride * sourceScale,
        drift * swell * w * .011, row, w, stride);
    }
    ctx.restore();
  }

  function ripple(phase, force) {
    const alpha = sin(phase * Math.PI) * force;
    const radius = 91 + phase * 940;
    const y = 760 + 10 * phase;
    const height = radius * .115;
    // Only the near shore crosses the bottom of the stone.
    ctx.beginPath();
    const extension = .29 * clamp((radius - 228) / 170);
    ctx.ellipse(1336, y, radius, height, 0, -extension, Math.PI + extension);
    ctx.strokeStyle = '#edce6a';
    ctx.globalAlpha = .29 * alpha;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = '#ffffec';
    ctx.globalAlpha = .98 * alpha;
    ctx.lineWidth = 3.3;
    ctx.stroke();
    const angle = 1.89 + .42 * sin(time * .79 + phase * 4);
    ctx.save();
    ctx.translate(1336 + radius * cos(angle), y + height * sin(angle));
    ctx.scale(1, .18);
    halo(0, 0, 185, '#ffeda8', alpha * .99);
    halo(0, 0, 82, '#fffffb', alpha);
    ctx.restore();
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (last && now - last < 32) return;
    const dt = last ? Math.min(.07, (now - last) / 1000) : 0;
    last = now;
    time += dt;
    tilt += (level - tilt) * (1 - Math.exp(-dt * 4));
    flash *= Math.exp(-dt * 2.75);
    orbit = (orbit + dt * (.098 + .18 * flash)) % 1;
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    refract();
    for (let i = 0; i < 3; i++) ripple((time * .23 + i / 3) % 1, .52);
    while (waves.length && time - waves[0] >= 1.7) waves.shift();
    for (const start of waves) ripple((time - start) / 1.7, .98);
    glint(1355 + 28 * sin(time * 2), 795, 64, .48 + .37 * sin(time * 3.3) + .42 * flash, .19);
    glint(938, 835, 41, Math.max(0, sin(time * 2.3)) ** 4, .07);
    illuminate();
    // Feather the travelling star at the boundary of the headline.
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = copyMask;
    ctx.fillRect(720, 0, 266, H * .82);
    ctx.restore();
  }

  function sync() {
    const active = inView && !document.hidden && !calculator.hidden &&
      !reduced.matches && image.complete && image.naturalWidth && canvas.clientWidth;
    if (!active) {
      if (frame) cancelAnimationFrame(frame);
      last = frame = flash = waves.length = 0;
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const width = Math.min(1120, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2.5)));
    if (width !== canvas.width) {
      canvas.width = width;
      canvas.height = Math.round(width * H / W);
    }
    if (!frame) frame = requestAnimationFrame(draw);
  }
  window.addEventListener('jade-pulse', ({ detail = {} }) => {
    if (!frame) return;
    level = clamp(Number(detail.level) || 0);
    const dragging = detail.kind === 'amount';
    flash = dragging ? .76 : 1;
    if (!waves.length || time - waves[waves.length - 1] > (dragging ? .33 : .2)) waves.push(time);
  });
  image.addEventListener('load', sync);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  new MutationObserver(sync).observe(calculator, { attributeFilter: ['hidden'] });
  new ResizeObserver(sync).observe(image);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(image);
  sync();
})();

// Kalahan, from Shamboo Canyon to the eclipse. Only the active round is cached.
const Backdrop = (() => {
  const W = 1344, H = 600, skyW = 1472, ridgeW = 2400, ridgeY = 200;
  const tau = 2 * Math.PI;
  let scene;
  function sheet(w, h, paint) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    paint(c.getContext('2d'));
    return c;
  }
  function seed(n) {
    return () => (n = Math.imul(n, 1664525) + 1013904223 >>> 0) / 4294967296;
  }
  function grad(g, top, bottom, ...colors) {
    const f = g.createLinearGradient(0, top, 0, bottom);
    colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
    return f;
  }
  function shape(g, color, points) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.closePath();
    g.fill();
  }
  function glow(g, x, y, w, h, color) {
    g.save();
    g.translate(x, y);
    g.scale(w, h);
    const light = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + '00');
    g.fillStyle = light;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  function sky(g, image, r, height) {
    const random = seed(310 + r);
    const cx = skyW * 954 / 1921, cy = height * 389 / 819;
    g.drawImage(image, 0, 0, skyW, height);
    const tones = [
      null,
      ['#fff143', '#fff38f', '#ffc69c'],
      ['#aa3d2e', '#ffaf41', '#ffd677'],
      ['#682c18', '#ff811e', '#ffbc31'],
      ['#351db1', '#a162e5', '#ff73ba'],
      ['#6c1721', '#fa311d', '#fb7522']
    ];
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = grad(g, 0, height, ...tones[r]);
    g.fillRect(0, 0, skyW, height);
    g.globalCompositeOperation = 'screen';
    if (r === 1) glow(g, cx, cy, 332, 268, '#fffa8f');
    if (r === 2) glow(g, cx, cy + 50, 494, 285, '#feb750');
    if (r === 3) {
      g.fillStyle = grad(g, 0, height, '#271a1c', '#bf3f00', '#ff6d06');
      g.fillRect(0, 0, skyW, height);
      glow(g, cx, cy, 346, 281, '#fff393');
    }
    if (r === 4) {
      g.fillStyle = grad(g, 0, height, '#15104e', '#561c8c', '#fa5447');
      g.fillRect(0, 0, skyW, height);
      glow(g, cx, cy, 439, 305, '#ffb5ff');
    }
    if (r === 5) {
      glow(g, cx, cy, 451, 344, '#ff7a1a');
      for (let i = 0; i < 145; i++) {
        const angle = random() * tau;
        const len = 1.04 + Math.pow(random(), 4) * .29;
        const point = (a, rad) => [cx + Math.cos(a) * 289 * rad, cy + Math.sin(a) * 220 * rad];
        shape(g, '#ff76251b', [...point(angle - .027, .98), ...point(angle, len), ...point(angle + .027, .98)]);
      }
    }
    if (r >= 4) {
      for (let i = 0; i < 220; i++) {
        const x = random() * skyW, y = random() * 330, s = .5 + random() ** 4 * 1.7;
        if (Math.hypot((x - cx) / 330, (y - cy) / 260) < 1) continue;
        g.fillStyle = r === 4 ? '#e5d6ff9f' : '#ffc37b8f';
        g.fillRect(x, y, s, s);
      }
    }
    g.globalCompositeOperation = 'source-over';
    if (r === 2 || r === 3 || r === 4) {
      for (let i = 0; i < 55; i++) {
        const x = random() * skyW, y = 88 + random() * 295, w = 18 + random() ** 2 * 235;
        shape(g, r === 3 ? '#38062630' : '#620f2f20',
          [x-w,y, x-w*.18,y-2, x+w*.2,y-1, x+w,y, x+w*.44,y+2, x,y+random()*6]);
      }
    }
  }

  function eclipse(g, p) {
    g.save();
    g.translate(731 - (1 - p) * 71, 231 - (1 - p) * 18);
    g.scale(1, .755);
    const disk = g.createRadialGradient(0, 0, 155, 0, 0, 280);
    disk.addColorStop(0, '#100819');
    disk.addColorStop(.86, '#230817');
    disk.addColorStop(.99, '#4a0a13');
    disk.addColorStop(1, '#ec3914');
    g.fillStyle = disk;
    g.beginPath();
    g.arc(0, 0, 279, 0, tau);
    g.fill();
    g.strokeStyle = '#ffbb51';
    g.lineWidth = 2.25;
    g.stroke();
    g.restore();
  }

  function ruins(g, x, y, size, r) {
    g.save();
    g.translate(x, y);
    g.scale(size, size);
    const ink = r === 4 ? '#1a0a28' : '#180611';
    const light = r === 4 ? '#bd88ff' : '#ff4c13';
    for (const dx of [-72, -37, 0, 37, 72]) {
      if (dx === 72 && size < 1.01 || dx === -72 && size < 1.18) continue;
      const h = 145 + Math.sin(x + dx) * 18 - .89 * Math.abs(dx);
      shape(g, ink, [dx-22,65, dx-9,30-h, dx,-h, dx+9,30-h, dx+22,65]);
      shape(g, light, [dx-1,68-h, dx,34-h, dx+1.6,68-h]);
      glow(g, dx, 46 - h, 7, 26, r === 4 ? '#a852fec0' : '#ff541b88');
      if (r === 4) {
        g.fillStyle = ink;
        g.fillRect(dx - 13, 25 - h, 26, 5);
      }
    }
    g.restore();
  }

  // Build the irregular rocky contour and broken faces once, with fixed seeds.
  function ridge(g, r) {
    const random = seed(99 + r);
    const dark = r === 4 ? '#0c0615' : '#080307';
    const rim = [null, '#731021', '#943124', '#af2c12', '#5e3385', '#a41016'][r];
    const face = [null, '#30070f', '#44110d', '#41100a', '#281239', '#380614'][r];
    g.translate(0, -ridgeY);
    if (r >= 4) {
      for (let x = 140; x < ridgeW + 75; x += 410 + random() * 185) {
        ruins(g, x, 438, .74 + random() * .68, r);
      }
    }
    let x = -110, y = 458;
    while (x < ridgeW) {
      const w = 112 + random() * 190;
      const peak = x + w * (.25 + random() * .47);
      const cap = r === 2 ? w * (.13 + random() * .16) : r === 3 ? w * .09 : w * .015;
      const summit = 411 - random() * (r === 2 ? 126 : r === 3 ? 114 : 53);
      const valley = 435 + random() * 39;
      const path = [x,y];
      function edge(tx, ty, steps, jag) {
        const fx = path[path.length-2], fy = path[path.length-1];
        for (let i = 1; i <= steps; i++) {
          path.push(fx + (tx-fx)*i/steps, fy + (ty-fy)*i/steps + (i===steps ? 0 : (random()-.5)*jag));
        }
      }
      edge(peak-cap-w*.075, summit + (y-summit)*(r === 2 ? .72 : .22), 13, 9);
      edge(peak-cap, summit, 5, 6);
      edge(peak+cap, summit + 2, 6, 5);
      edge(peak+cap+w*.05, summit + (valley-summit)*(r === 2 ? .58 : .18), 4, 7);
      edge(x+w, valley, 16, 10);
      const active = r === 3 && (summit < 367 || (peak > 590 && peak < 900));
      if (active) {
        glow(g, peak, summit, w*.51, 84, '#ff501190');
        for (let j = 0; j < 16; j++) {
          const px = peak + (random() - .5) * w * .4;
          const py = summit - random() * 65;
          shape(g, '#ffda59', [px-1,py, px,py-3-random()*5, px+1.5,py+1]);
        }
      }
      shape(g, dark, [...path, x+w+1.5, valley+1, x+w+1.5, H, x-1, H, x-1, y+1]);
      g.save();
      g.clip();
      const sign = peak < 710 ? 1 : -1;
      for (let j = 0; j < 21; j++) {
        const px = peak + sign * (random() * .35 * w + cap*.32);
        const py = summit + random() * (valley - summit) * .6;
        const dx = sign * (.04 + random()*.21) * w, dy = Math.min(random() * 58 + 6, valley-py + 5);
        shape(g, j%11 ? face : rim,
          [px,py, px+dx*.34,py+dy*.5, px+dx*.19,py+dy*.47,
           px+dx,py+dy, px+dx*.22,py+dy*.71, px+dx*.26,py+dy*.75]);
      }
      if (active) {
        shape(g, '#fb4011', [peak-1,summit, peak+5,summit, peak+11,summit+20, peak+5,summit+28,
          peak+19,summit+47, peak+16,summit+56, peak+31,summit+83, peak+13,summit+58,
          peak+16,summit+48, peak+1,summit+28, peak+7,summit+19]);
        glow(g, peak, summit, 48, 40, '#ff6811');
      }
      g.restore();
      x += w;
      y = valley;
    }
    g.fillStyle = grad(g, 465, 565, '#5e080000', '#690c09', '#e23608');
    g.fillRect(0, 465, ridgeW, 105);
  }

  function lava(g) {
    const random = seed(2026);
    g.fillStyle = grad(g, 0, 86, '#ff480000', '#ff6715', '#ffe746', '#ff7917', '#e52b09');
    g.fillRect(0, 0, W, 86);
    for (let i = 0; i < 230; i++) {
      const x = random()*W, y = 26 + random()*60, w = 14 + random()*122, h = 1 + random()*4;
      const color = ['#ffb31a', '#fff978', '#bd1b04', '#fc5c09', '#731308'][i%5];
      for (let a = x-W; a < 2*W; a += W) {
        if (a < -w || a > W+w) continue;
        shape(g, color, [a-w*.6,y, a,y-h*.66, a+w*.06,y-h, a+w*.55,y, a+w*.15,y+h*.4, a,y+h]);
      }
    }
  }
  return {
    draw(g, images, round, cameraX = 0, time = 0, progress = 0, timeout = 0) {
      const r = round;
      if (!scene || scene.r !== r || scene.src !== images.sky) {
        const height = [0, 478, 523, 494, 552, 487][r];
        scene = {
          r, src: images.sky,
          sky: sheet(skyW, height, c => sky(c, images.sky, r, height)),
          ridge: sheet(ridgeW, H-ridgeY, c => ridge(c, r)),
          lava: sheet(W, 86, lava)
        };
      }
      g.save();
      g.beginPath();
      g.rect(0, 0, W, H);
      g.clip();
      const shift = -Math.round(46 + Math.min(80, cameraX*.0105));
      g.save();
      g.translate(shift, 0);
      g.drawImage(scene.sky, 0, 0);
      if (r === 5) eclipse(g, Math.min(1, Math.max(0, progress*1.25)));
      g.restore();
      g.drawImage(scene.ridge, -Math.min(ridgeW-W, Math.round(cameraX*.14)), ridgeY);
      const phase = Math.floor((cameraX*.33 + time*23)%W);
      const wave = 518 + 2*Math.sin(time*2.4);
      g.drawImage(scene.lava, -phase, wave);
      g.drawImage(scene.lava, W-phase, wave);
      if (timeout > 0) {
        g.globalAlpha = Math.min(.67, timeout*.2);
        g.fillStyle = '#080016';
        g.fillRect(0, 0, W, H);
      }
      g.restore();
    }
  };
})();

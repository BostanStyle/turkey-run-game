// Everything the eye sees: a golden farmyard at dawn, drawn fresh on canvas
// every frame. The turkey, the farmer, the oven, the knives and the corn are
// all shapes, no images; the HUD, title and end screens are drawn too.
import {
  CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_Y, PLAYER_X, PLAYER_WIDTH,
  PLAYER_HEIGHT, PLAYER_DUCK_HEIGHT, ESCAPE_METRES,
} from './config.js';
import {
  KIND_FENCE, KIND_BALE, KIND_PUMPKIN, KIND_OVEN, KIND_KNIFE_HIGH,
  KIND_KNIFE_LOW, KIND_MUD, PICKUP_CORN, PICKUP_FEATHER,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** A cheap deterministic hash for scattering scenery: same index, same spot. */
function hash(index) {
  let value = (index * 2654435761) >>> 0;
  value ^= value >>> 15;
  value = Math.imul(value, 2246822519) >>> 0;
  value ^= value >>> 13;
  return value / 4294967296;
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground(distance, phase) {
    // Dawn sky: pale gold at the horizon rising to soft blue.
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#8ec9e8');
    sky.addColorStop(0.55, '#cfe8d8');
    sky.addColorStop(1, '#ffe3a3');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);

    // Low sun, half-risen over the yard.
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(1080, 130, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 215, 106, 0.35)';
    ctx.beginPath();
    ctx.arc(1080, 130, 74, 0, Math.PI * 2);
    ctx.fill();

    // Slow clouds, drifting with the far layer.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    for (let i = 0; i < 5; i += 1) {
      const span = CANVAS_WIDTH + 400;
      const x = ((i * 397 + 120 - distance * 0.08) % span + span) % span - 200;
      const y = 60 + i * 38;
      ctx.beginPath();
      ctx.ellipse(x, y, 70, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 46, y + 6, 52, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 48, y + 8, 44, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Far treeline and hills.
    ctx.fillStyle = '#8fae6d';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= CANVAS_WIDTH; x += 80) {
      const hill = Math.sin((x + distance * 0.2) / 260) * 26;
      ctx.lineTo(x, GROUND_Y - 90 - hill);
    }
    ctx.lineTo(CANVAS_WIDTH, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Pine trees on the far ridge, marching past.
    ctx.fillStyle = '#5d8148';
    for (let i = 0; i < 9; i += 1) {
      const span = CANVAS_WIDTH + 200;
      const x = ((i * 173 + 60 - distance * 0.25) % span + span) % span - 100;
      const base = GROUND_Y - 78;
      ctx.beginPath();
      ctx.moveTo(x, base - 64);
      ctx.lineTo(x - 26, base);
      ctx.lineTo(x + 26, base);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(x - 4, base, 8, 12);
    }

    // The red barn, far off, passing slowly.
    const barnX = ((900 - distance * 0.4) % 2200 + 2200) % 2200 - 400;
    ctx.fillStyle = '#a63d2f';
    ctx.fillRect(barnX, GROUND_Y - 170, 190, 110);
    ctx.beginPath();
    ctx.moveTo(barnX - 12, GROUND_Y - 170);
    ctx.lineTo(barnX + 95, GROUND_Y - 225);
    ctx.lineTo(barnX + 202, GROUND_Y - 170);
    ctx.closePath();
    ctx.fillStyle = '#7e2d22';
    ctx.fill();
    ctx.fillStyle = '#f4e8d0';
    ctx.fillRect(barnX + 70, GROUND_Y - 110, 50, 50);
    ctx.strokeStyle = '#a63d2f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(barnX + 70, GROUND_Y - 110);
    ctx.lineTo(barnX + 120, GROUND_Y - 60);
    ctx.moveTo(barnX + 120, GROUND_Y - 110);
    ctx.lineTo(barnX + 70, GROUND_Y - 60);
    ctx.stroke();

    // Fence posts, mid layer.
    ctx.fillStyle = '#8a6a42';
    for (let i = 0; i < 12; i += 1) {
      const span = CANVAS_WIDTH + 160;
      const x = ((i * 137 + 40 - distance * 0.6) % span + span) % span - 80;
      ctx.fillRect(x, GROUND_Y - 66, 10, 66);
    }
    ctx.fillStyle = '#a07d4e';
    ctx.fillRect(0, GROUND_Y - 56, CANVAS_WIDTH, 7);
    ctx.fillRect(0, GROUND_Y - 34, CANVAS_WIDTH, 7);

    // The ground: dirt with a grassy lip, tufts and leaves scrolling by.
    ctx.fillStyle = '#c98f4e';
    ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);
    ctx.fillStyle = '#7fae4c';
    ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, 12);
    ctx.strokeStyle = '#6d9c3e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i += 1) {
      const span = CANVAS_WIDTH + 80;
      const x = ((i * 97 + 30 - distance) % span + span) % span - 40;
      const tuft = hash(i);
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 12);
      ctx.lineTo(x + 4, GROUND_Y + 2 - tuft * 6);
      ctx.moveTo(x + 8, GROUND_Y + 12);
      ctx.lineTo(x + 12, GROUND_Y + 4 - tuft * 5);
      ctx.stroke();
    }
    ctx.fillStyle = '#b57a3a';
    for (let i = 0; i < 30; i += 1) {
      const span = CANVAS_WIDTH + 60;
      const x = ((i * 211 + 70 - distance * 1.0) % span + span) % span - 30;
      const y = GROUND_Y + 22 + hash(i + 50) * 66;
      ctx.beginPath();
      ctx.ellipse(x, y, 9, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // A few autumn leaves tumbling along the ground.
    ctx.fillStyle = '#d98e32';
    for (let i = 0; i < 6; i += 1) {
      const span = CANVAS_WIDTH + 200;
      const x = ((i * 331 + 90 - distance * 1.15 - phase * 40) % span + span) % span - 100;
      const y = GROUND_Y - 14 - Math.abs(Math.sin(phase * 2 + i)) * 22;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(phase * 3 + i) * 0.6);
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawTurkey(x, feetY, phase, ducking, invuln, running) {
    const blink = invuln > 0 && Math.floor(phase * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.45;
    const legSwing = running ? Math.sin(phase * 16) * 14 : 0;
    const bodyY = feetY - (ducking ? 30 : 44) - (running ? Math.abs(Math.sin(phase * 16)) * 3 : 0);
    const bodyX = x + 32;

    ctx.save();
    ctx.translate(bodyX, bodyY);

    // Tail fan: five feathers fanned behind.
    for (let i = -2; i <= 2; i += 1) {
      const angle = -Math.PI / 2 + i * 0.42;
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = i % 2 === 0 ? '#a06a35' : '#6b4423';
      ctx.beginPath();
      ctx.ellipse(0, -34, 11, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d98e32';
      ctx.beginPath();
      ctx.ellipse(0, -58, 7, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Body.
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, ducking ? 20 : 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(-4, 2, 16, 11, -0.3 + (running ? Math.sin(phase * 16) * 0.25 : 0), 0, Math.PI * 2);
    ctx.fill();

    // Neck and head.
    const headX = 22;
    const headY = ducking ? -26 : -34;
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(12, -12);
    ctx.lineTo(headX, headY + 6);
    ctx.stroke();
    ctx.fillStyle = '#c98f4e';
    ctx.beginPath();
    ctx.arc(headX, headY, 10, 0, Math.PI * 2);
    ctx.fill();
    // Wattle and beak.
    ctx.fillStyle = '#d23c2e';
    ctx.beginPath();
    ctx.ellipse(headX + 6, headY + 9, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a541';
    ctx.beginPath();
    ctx.moveTo(headX + 8, headY - 2);
    ctx.lineTo(headX + 22, headY + 3);
    ctx.lineTo(headX + 8, headY + 7);
    ctx.closePath();
    ctx.fill();
    // Eye, wide and worried.
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(headX + 3, headY - 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(headX + 4, headY - 4, 1, 0, Math.PI * 2);
    ctx.fill();

    // Legs, pumping.
    ctx.strokeStyle = '#e08a2e';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, 20);
    ctx.lineTo(-8 + legSwing, feetY - bodyY);
    ctx.moveTo(8, 20);
    ctx.lineTo(8 - legSwing, feetY - bodyY);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFarmer(x, feetY, phase, gap) {
    // The closer the gap is to 0, the closer he looms.
    const bob = Math.abs(Math.sin(phase * 12)) * 4;
    const armSwing = Math.sin(phase * 12) * 18;
    ctx.save();
    ctx.translate(x, feetY - bob);
    // Legs.
    ctx.strokeStyle = '#3a5a8c';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.lineTo(-6 + armSwing * 0.5, 0);
    ctx.moveTo(6, -34);
    ctx.lineTo(6 - armSwing * 0.5, 0);
    ctx.stroke();
    // Body: red plaid shirt over blue overalls.
    ctx.fillStyle = '#b03a2e';
    roundRect(ctx, -20, -78, 40, 48, 8);
    ctx.fill();
    ctx.fillStyle = '#3a5a8c';
    ctx.fillRect(-16, -46, 32, 16);
    // Arms pumping.
    ctx.strokeStyle = '#b03a2e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-18, -70);
    ctx.lineTo(-30, -48 + armSwing * 0.4);
    ctx.moveTo(18, -70);
    ctx.lineTo(30, -48 - armSwing * 0.4);
    ctx.stroke();
    // Head and straw hat.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(0, -88, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c85a';
    ctx.beginPath();
    ctx.ellipse(0, -96, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-13, -110, 26, 14);
    // Moustache, because he has one.
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(-9, -84, 18, 4);
    ctx.restore();
    // A little shout bubble when he is close.
    if (gap < 35) {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, x - 8, feetY - 152, 92, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#1d1d1d';
      ctx.font = 'bold 15px Trebuchet MS, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Come back!', x + 2, feetY - 132);
    }
  }

  function drawFence(o) {
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(o.x, o.y, 10, o.height);
    ctx.fillRect(o.x + o.width - 10, o.y, 10, o.height);
    ctx.fillStyle = '#a07d4e';
    ctx.fillRect(o.x - 4, o.y + 14, o.width + 8, 8);
    ctx.fillRect(o.x - 4, o.y + 42, o.width + 8, 8);
  }

  function drawBale(o) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(o.x + o.width / 2, o.y + o.height / 2, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b57f22';
    ctx.lineWidth = 3;
    for (let r = 12; r <= 34; r += 11) {
      ctx.beginPath();
      ctx.arc(o.x + o.width / 2, o.y + o.height / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#8a6a1a';
    ctx.beginPath();
    ctx.moveTo(o.x + 10, o.y + 12);
    ctx.lineTo(o.x + 66, o.y + 66);
    ctx.stroke();
  }

  function drawPumpkin(o, phase) {
    ctx.save();
    ctx.translate(o.x + o.width / 2, o.y + o.height / 2);
    ctx.rotate(o.spin || 0);
    ctx.fillStyle = '#e07b1f';
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85c10';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(i * 11, 0, 9, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#3f7a2a';
    ctx.fillRect(-4, -34, 8, 10);
    ctx.restore();
  }

  function drawOven(o, phase) {
    const flicker = 0.75 + Math.sin(phase * 9) * 0.25;
    // Heat glow on the ground around it.
    ctx.fillStyle = `rgba(255, 123, 0, ${0.18 * flicker})`;
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, GROUND_Y + 4, o.width * 0.8, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Brick body.
    ctx.fillStyle = '#9c4a2f';
    roundRect(ctx, o.x, o.y, o.width, o.height, 8);
    ctx.fill();
    ctx.strokeStyle = '#7e3a24';
    ctx.lineWidth = 2;
    for (let row = 0; row < 4; row += 1) {
      ctx.beginPath();
      ctx.moveTo(o.x + 6, o.y + 22 + row * 22);
      ctx.lineTo(o.x + o.width - 6, o.y + 22 + row * 22);
      ctx.stroke();
    }
    // Arched door with fire inside.
    const doorLeft = o.x + o.width * 0.3;
    const doorRight = o.x + o.width * 0.7;
    const doorCentre = o.x + o.width / 2;
    const doorRadius = o.width * 0.2;
    ctx.fillStyle = '#2a150c';
    ctx.beginPath();
    ctx.moveTo(doorLeft, o.y + o.height);
    ctx.lineTo(doorLeft, o.y + 52);
    ctx.arc(doorCentre, o.y + 52, doorRadius, Math.PI, 0);
    ctx.lineTo(doorRight, o.y + o.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(255, ${Math.floor(123 + 60 * flicker)}, 0, ${0.85 * flicker})`;
    ctx.beginPath();
    ctx.moveTo(doorLeft + 6, o.y + o.height - 4);
    ctx.quadraticCurveTo(doorLeft + 12, o.y + 34, doorCentre, o.y + 30);
    ctx.quadraticCurveTo(doorRight - 12, o.y + 34, doorRight - 6, o.y + o.height - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.ellipse(doorCentre, o.y + o.height - 12, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Chimney with a smoke puff.
    ctx.fillStyle = '#7e3a24';
    ctx.fillRect(o.x + o.width - 28, o.y - 34, 18, 36);
    ctx.fillStyle = 'rgba(200, 200, 200, 0.75)';
    ctx.beginPath();
    ctx.arc(o.x + o.width - 19, o.y - 46 - (phase * 14 % 26), 9, 0, Math.PI * 2);
    ctx.arc(o.x + o.width - 13, o.y - 62 - (phase * 14 % 26), 7, 0, Math.PI * 2);
    ctx.fill();
    // Warning sign.
    ctx.fillStyle = '#ffd23c';
    ctx.fillRect(o.x + 8, o.y + 8, 30, 18);
    ctx.fillStyle = '#1d1d1d';
    ctx.font = 'bold 12px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT', o.x + 23, o.y + 21);
  }

  function drawKnife(o, phase) {
    ctx.save();
    ctx.translate(o.x + o.width / 2, o.y + o.height / 2);
    ctx.rotate(Math.sin(phase * 6) * 0.08);
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath();
    ctx.moveTo(-46, -6);
    ctx.lineTo(18, -9);
    ctx.lineTo(46, 0);
    ctx.lineTo(18, 9);
    ctx.lineTo(-46, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9aa5ab';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#5d3a1a';
    roundRect(ctx, -46, -7, 26, 14, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, -4);
    ctx.lineTo(8, -6);
    ctx.stroke();
    ctx.restore();
  }

  function drawMud(o) {
    ctx.fillStyle = '#7a5a34';
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + 8, o.width / 2, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2 - 20, o.y + 5, 26, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCorn(p, phase) {
    const bob = Math.sin(phase * 4 + p.bob) * 5;
    ctx.save();
    ctx.translate(p.x + 17, p.y + 22 + bob);
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    for (let row = -1; row <= 1; row += 1) {
      for (let col = -1; col <= 1; col += 1) {
        ctx.beginPath();
        ctx.arc(col * 6, row * 11, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#4e8c3a';
    ctx.beginPath();
    ctx.moveTo(-10, 12);
    ctx.lineTo(-18, 26);
    ctx.lineTo(-2, 20);
    ctx.closePath();
    ctx.moveTo(10, 12);
    ctx.lineTo(18, 26);
    ctx.lineTo(2, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFeather(p, phase) {
    const bob = Math.sin(phase * 4 + p.bob) * 6;
    const glow = 0.5 + Math.sin(phase * 5) * 0.3;
    ctx.save();
    ctx.translate(p.x + 15, p.y + 20 + bob);
    ctx.fillStyle = `rgba(255, 210, 60, ${0.25 * glow})`;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(0.5);
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 20);
    ctx.stroke();
    ctx.restore();
  }

  function drawParticles(particles) {
    for (const particle of particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    const metres = Math.floor(state.distancePx / 50);
    // Top bar.
    ctx.fillStyle = 'rgba(20, 20, 20, 0.55)';
    roundRect(ctx, 16, 14, 1248, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px Trebuchet MS, sans-serif';
    ctx.fillText(`SCORE ${state.score}`, 34, 42);
    ctx.font = '16px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 34, 64);

    // Distance to the forest, centre.
    const barX = 420;
    const barWidth = 440;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TO THE FOREST', barX + barWidth / 2, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, barX, 44, barWidth, 16, 8);
    ctx.fill();
    const progress = Math.min(1, metres / ESCAPE_METRES);
    ctx.fillStyle = '#7fae4c';
    roundRect(ctx, barX, 44, barWidth * progress, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.fillText(`${metres} m / ${ESCAPE_METRES} m`, barX + barWidth / 2, 73);
    // Pine at the end of the bar, turkey marker on it.
    ctx.fillStyle = '#5d8148';
    ctx.beginPath();
    ctx.moveTo(barX + barWidth + 26, 22);
    ctx.lineTo(barX + barWidth + 12, 48);
    ctx.lineTo(barX + barWidth + 40, 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.arc(barX + barWidth * progress, 52, 7, 0, Math.PI * 2);
    ctx.fill();

    // Lives, right.
    ctx.textAlign = 'right';
    for (let i = 0; i < 3; i += 1) {
      const x = 1180 - i * 34;
      ctx.fillStyle = i < state.lives ? '#e63946' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(x, 52);
      ctx.bezierCurveTo(x - 12, 40, x - 24, 50, x, 64);
      ctx.bezierCurveTo(x + 24, 50, x + 12, 40, x, 52);
      ctx.fill();
    }
    // Farmer gap bar, under the hearts.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillText('FARMER', 1240, 88);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 1060, 94, 180, 10, 5);
    ctx.fill();
    ctx.fillStyle = state.farmerGap < 30 ? '#e63946' : '#ffb703';
    roundRect(ctx, 1060, 94, 180 * (state.farmerGap / 100), 10, 5);
    ctx.fill();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(30, 18, 8, 0.45)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 84px Trebuchet MS, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 18;
    ctx.fillText("GIBLET'S", CANVAS_WIDTH / 2, 210);
    ctx.fillText('GREAT ESCAPE', CANVAS_WIDTH / 2, 296);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = '28px Trebuchet MS, sans-serif';
    ctx.fillText('One turkey. One farmer. One thousand metres to the forest.', CANVAS_WIDTH / 2, 350);
    ctx.font = '22px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffe3a3';
    ctx.fillText('SPACE / ↑ / click — jump      ↓ — duck under the high knives', CANVAS_WIDTH / 2, 420);
    ctx.fillText('Grab corn, dodge the oven, and do not let Farmer Bram catch you.', CANVAS_WIDTH / 2, 452);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Trebuchet MS, sans-serif';
    const pulse = 0.7 + Math.sin(state.elapsed * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillText('Press SPACE or click to run', CANVAS_WIDTH / 2, 540);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.font = '20px Trebuchet MS, sans-serif';
      ctx.fillStyle = '#ffd76a';
      ctx.fillText(`Best score: ${best}`, CANVAS_WIDTH / 2, 580);
    }
    ctx.font = '16px Trebuchet MS, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('P — pause · M — mute · R — restart', CANVAS_WIDTH / 2, 640);
  }

  function drawEnd(state, best) {
    const escaped = state.over === 'escaped';
    ctx.fillStyle = escaped ? 'rgba(20, 60, 25, 0.55)' : 'rgba(60, 15, 10, 0.55)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? '#b7f5a8' : '#ffb3a0';
    ctx.font = 'bold 88px Trebuchet MS, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 18;
    ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', CANVAS_WIDTH / 2, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = '28px Trebuchet MS, sans-serif';
    if (escaped) {
      ctx.fillText('Giblet made it to the pine forest — no Thanksgiving dinner today!', CANVAS_WIDTH / 2, 310);
    } else if (state.cause === 'farmer') {
      ctx.fillText('Farmer Bram closed the gap and scooped Giblet up.', CANVAS_WIDTH / 2, 310);
    } else {
      ctx.fillText('Three stumbles too many — Farmer Bram caught up.', CANVAS_WIDTH / 2, 310);
    }
    ctx.font = 'bold 34px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`Score ${state.score}   ·   Best ${Math.max(best, state.score)}`, CANVAS_WIDTH / 2, 380);
    ctx.font = '22px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffffff';
    const metres = Math.floor(state.distancePx / 50);
    ctx.fillText(`Distance ${metres} m   ·   Corn ${state.corn}   ·   Golden feathers ${state.feathers}`, CANVAS_WIDTH / 2, 424);
    const pulse = 0.7 + Math.sin(state.elapsed * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 28px Trebuchet MS, sans-serif';
    ctx.fillText('Press R or click to run again', CANVAS_WIDTH / 2, 500);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 20, 20, 0.5)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px Trebuchet MS, sans-serif';
    ctx.fillText('PAUSED', CANVAS_WIDTH / 2, 340);
    ctx.font = '24px Trebuchet MS, sans-serif';
    ctx.fillText('Press P or click to keep running', CANVAS_WIDTH / 2, 390);
  }

  /**
   * Paint the whole frame. `screen` is one of the SCREEN_* constants.
   */
  function draw(state, screen, best) {
    const phase = state.elapsed;
    drawBackground(state.distancePx, phase);
    for (const obstacle of state.obstacles) {
      if (obstacle.kind === KIND_FENCE) drawFence(obstacle);
      else if (obstacle.kind === KIND_BALE) drawBale(obstacle);
      else if (obstacle.kind === KIND_PUMPKIN) drawPumpkin(obstacle, phase);
      else if (obstacle.kind === KIND_OVEN) drawOven(obstacle, phase);
      else if (obstacle.kind === KIND_KNIFE_HIGH || obstacle.kind === KIND_KNIFE_LOW) drawKnife(obstacle, phase);
      else if (obstacle.kind === KIND_MUD) drawMud(obstacle);
    }
    for (const pickup of state.pickups) {
      if (pickup.kind === PICKUP_CORN) drawCorn(pickup, phase);
      else drawFeather(pickup, phase);
    }
    drawParticles(state.particles);
    // The farmer trails the turkey by the gap: close means danger.
    const farmerX = PLAYER_X - 30 - state.farmerGap * 1.1;
    drawFarmer(Math.max(20, farmerX), GROUND_Y, phase, state.farmerGap);
    const running = screen === SCREEN_PLAY || screen === SCREEN_TITLE;
    drawTurkey(PLAYER_X, state.player.feetY, phase, state.player.ducking, state.invuln, running);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_OVER) drawEnd(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw };
}

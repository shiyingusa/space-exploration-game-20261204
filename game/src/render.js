// Canvas rendering for Starlight Survey: the space view follows the ship
// with a camera; the surface view is a side-on terrain scene. All art is
// drawn with canvas shapes — no image assets.
import { VIEW_W, VIEW_H } from './config.js';
import { planetPos, stationPos } from './world.js';

function drawShip(ctx, x, y, angle, thrusting, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (thrusting) {
    const flick = 14 + Math.sin(time * 40) * 5;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8ecf4';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#57c8ff';
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSpace(ctx, game, time) {
  const { system, ship } = game;
  const camX = ship.x - VIEW_W / 2;
  const camY = ship.y - VIEW_H / 2;
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Background stars (parallax 0.3).
  for (const s of system.stars) {
    const sx = s.x * 0.3 - camX * 0.3 + VIEW_W / 2;
    const sy = s.y * 0.3 - camY * 0.3 + VIEW_H / 2;
    if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(time + s.tw));
    ctx.fillStyle = '#cdd8ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const toScreen = (x, y) => ({ x: x - camX, y: y - camY });
  // Orbit rings.
  ctx.strokeStyle = 'rgba(120,140,190,0.25)';
  ctx.lineWidth = 1;
  for (const p of system.planets) {
    ctx.beginPath();
    ctx.arc(-camX, -camY, p.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The star.
  const star = toScreen(0, 0);
  const glow = ctx.createRadialGradient(star.x, star.y, 10, star.x, star.y, 190);
  glow.addColorStop(0, 'rgba(255,214,120,0.9)');
  glow.addColorStop(0.4, 'rgba(255,160,60,0.35)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(star.x, star.y, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(star.x, star.y, system.star.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(star.x, star.y, 82, 0, Math.PI * 2);
  ctx.fill();
  // Waystation.
  const st = stationPos(system, time);
  const sp = toScreen(st.x, st.y);
  ctx.strokeStyle = '#7ae8c9';
  ctx.lineWidth = 2;
  ctx.strokeRect(sp.x - 14, sp.y - 14, 28, 28);
  ctx.fillStyle = '#7ae8c9';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('WAYSTATION KESTREL', sp.x + 18, sp.y + 4);
  // Planets.
  for (const p of system.planets) {
    const pos = planetPos(p, time);
    const s = toScreen(pos.x, pos.y);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(s.x - p.radius * 0.3, s.y - p.radius * 0.3, p.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    if (!p.scanned) {
      ctx.strokeStyle = '#ffd678';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(s.x, s.y, p.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = '#e8ecf4';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`${p.name}${p.scanned ? ' ✓' : ''}`, s.x - p.radius, s.y - p.radius - 8);
  }
  // Anomalies.
  for (const a of system.anomalies) {
    const s = toScreen(a.x, a.y);
    ctx.strokeStyle = a.color;
    ctx.lineWidth = 2;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(time * 0.5);
    ctx.strokeRect(-12, -12, 24, 24);
    ctx.restore();
    ctx.fillStyle = a.color;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(a.scanned ? `${a.label} ✓` : `? ${a.label}`, s.x + 16, s.y + 4);
  }
  // Asteroids.
  ctx.fillStyle = '#8a8f9e';
  for (const a of system.asteroids) {
    if (a.mined) continue;
    const s = toScreen(a.x, a.y);
    ctx.beginPath();
    ctx.arc(s.x, s.y, a.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  // Autopilot target line.
  if (ship.target) {
    const t = toScreen(ship.target.x, ship.target.y);
    ctx.strokeStyle = 'rgba(87,200,255,0.6)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ship.x - camX, ship.y - camY);
    ctx.lineTo(t.x, t.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Scan ring.
  if (game.scanner.target && game.scanner.progress > 0) {
    const t = game.scanner.target;
    const s = toScreen(t.pos.x, t.pos.y);
    ctx.strokeStyle = '#57c8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 46, -Math.PI / 2, -Math.PI / 2 + game.scanner.progress * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#57c8ff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`SCANNING ${Math.round(game.scanner.progress * 100)}%`, s.x - 44, s.y - 52);
  }
  drawShip(ctx, ship.x - camX, ship.y - camY, ship.angle, ship.thrusting, time);
  // Prompt when something is in scan range.
  if (game.scanner.target && game.mode === 'playing') {
    ctx.fillStyle = '#e8ecf4';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`Hold SPACE to scan: ${game.scanner.target.label}`, 16, VIEW_H - 16);
  }
}

export function drawSurface(ctx, game) {
  const surf = game.surface;
  const p = surf.planet;
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#1a1030');
  sky.addColorStop(1, p.color);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#e8ecf4';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`SURFACE — ${p.name} (${p.kind})`, 24, 40);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Drive with ← →  •  Hold SPACE near a sample to collect it  •  Press E to launch back to the ship', 24, 66);
  // Terrain.
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (const g of surf.ground) ctx.lineTo(g.x, g.y);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = p.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < surf.ground.length; i++) {
    const g = surf.ground[i];
    if (i === 0) ctx.moveTo(g.x, g.y);
    else ctx.lineTo(g.x, g.y);
  }
  ctx.stroke();
  // Samples.
  for (const s of surf.samples) {
    if (s.taken) continue;
    ctx.fillStyle = '#7ae8c9';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#06281e';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText('◆', s.x - 4, s.y + 3);
  }
  // Rover.
  const ry = surf.heightAt(surf.roverX);
  ctx.fillStyle = '#e8ecf4';
  ctx.fillRect(surf.roverX - 18, ry - 16, 36, 12);
  ctx.fillStyle = '#57c8ff';
  ctx.fillRect(surf.roverX - 8, ry - 26, 16, 10);
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(surf.roverX - 11, ry - 4, 6, 0, Math.PI * 2);
  ctx.arc(surf.roverX + 11, ry - 4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8ecf4';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`Samples: ${surf.samples.filter((s) => s.taken).length} / 3`, 24, 96);
}

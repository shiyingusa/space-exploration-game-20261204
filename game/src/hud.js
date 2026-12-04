// The right-hand HUD panel: system map, reachable planets, resource numbers
// and the discovery log. It is always on screen so every screenshot shows
// the ship, the map, the planets, the resources and the log.
import { VIEW_W, VIEW_H } from './config.js';
import { chartPercent, planetPos, stationPos } from './world.js';

const PANEL_X = VIEW_W;
const PANEL_W = 1280 - VIEW_W;

function bar(ctx, x, y, w, value, color, label) {
  ctx.fillStyle = '#1b2338';
  ctx.fillRect(x, y, w, 12);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, value / 100)), 12);
  ctx.fillStyle = '#e8ecf4';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(label, x, y - 3);
}

export function drawHud(ctx, game, time) {
  const { system, ship } = game;
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(PANEL_X, 0, PANEL_W, VIEW_H);
  ctx.strokeStyle = '#2a3552';
  ctx.beginPath();
  ctx.moveTo(PANEL_X, 0);
  ctx.lineTo(PANEL_X, VIEW_H);
  ctx.stroke();
  let y = 24;
  ctx.fillStyle = '#ffd678';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('STARLIGHT SURVEY', PANEL_X + 14, y);
  y += 18;
  ctx.fillStyle = '#9fb0d0';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`System: ${system.name}`, PANEL_X + 14, y);
  y += 26;
  // System map.
  ctx.fillStyle = '#e8ecf4';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('SYSTEM MAP', PANEL_X + 14, y);
  y += 8;
  const mapX = PANEL_X + 14;
  const mapY = y;
  const mapS = 150;
  ctx.fillStyle = '#05070f';
  ctx.fillRect(mapX, mapY, mapS, mapS);
  ctx.strokeStyle = '#2a3552';
  ctx.strokeRect(mapX, mapY, mapS, mapS);
  const toMap = (x, wy) => ({
    x: mapX + mapS / 2 + (x / 2600) * (mapS / 2 - 4),
    y: mapY + mapS / 2 + (wy / 2600) * (mapS / 2 - 4),
  });
  const starM = toMap(0, 0);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(starM.x, starM.y, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const p of system.planets) {
    const pos = planetPos(p, time);
    const m = toMap(pos.x, pos.y);
    ctx.fillStyle = p.scanned ? p.color : '#ffd678';
    ctx.beginPath();
    ctx.arc(m.x, m.y, p.scanned ? 4 : 5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const a of system.anomalies) {
    const m = toMap(a.x, a.y);
    ctx.fillStyle = a.scanned ? '#7ae8c9' : '#e8d27a';
    ctx.fillRect(m.x - 3, m.y - 3, 6, 6);
  }
  const shipM = toMap(ship.x, ship.y);
  ctx.fillStyle = '#57c8ff';
  ctx.beginPath();
  ctx.arc(shipM.x, shipM.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#57c8ff';
  ctx.beginPath();
  ctx.arc(shipM.x, shipM.y, 7, 0, Math.PI * 2);
  ctx.stroke();
  y = mapY + mapS + 22;
  // Reachable planets.
  ctx.fillStyle = '#e8ecf4';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('REACHABLE PLANETS — click to set course', PANEL_X + 14, y);
  y += 6;
  for (const p of system.planets) {
    y += 18;
    const pos = planetPos(p, time);
    const d = Math.round(Math.hypot(pos.x - ship.x, pos.y - ship.y));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(PANEL_X + 20, y - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.scanned ? '#7ae8c9' : '#e8ecf4';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${p.name} (${p.kind}) ${p.scanned ? '✓ charted' : `${d} u`}`, PANEL_X + 30, y);
  }
  y += 26;
  // Resources.
  ctx.fillStyle = '#e8ecf4';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('RESOURCES', PANEL_X + 14, y);
  y += 18;
  bar(ctx, PANEL_X + 14, y + 4, 220, ship.fuel, ship.fuel < 25 ? '#e85f5f' : '#57c8ff', `FUEL ${Math.round(ship.fuel)}`);
  y += 30;
  bar(ctx, PANEL_X + 14, y + 4, 220, ship.hull, ship.hull < 30 ? '#e85f5f' : '#7ae8c9', `HULL ${Math.round(ship.hull)}`);
  y += 30;
  bar(ctx, PANEL_X + 14, y + 4, 220, ship.oxygen, ship.oxygen < 25 ? '#e85f5f' : '#bfe3ea', `OXYGEN ${Math.round(ship.oxygen)}`);
  y += 32;
  ctx.fillStyle = '#e8ecf4';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`ORE  ${ship.ore}      DATA  ${ship.data}`, PANEL_X + 14, y);
  y += 22;
  ctx.fillStyle = '#ffd678';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`STAR CHART  ${chartPercent(system)}%`, PANEL_X + 14, y);
  y += 30;
  // Discovery log.
  ctx.fillStyle = '#e8ecf4';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', PANEL_X + 14, y);
  y += 6;
  ctx.font = '11px system-ui, sans-serif';
  const entries = game.log.slice(-7);
  for (const line of entries) {
    y += 16;
    ctx.fillStyle = '#9fb0d0';
    const short = line.length > 42 ? `${line.slice(0, 42).replace(/\s+\S*$/, '')}…` : line;
    ctx.fillText(`• ${short}`, PANEL_X + 14, y);
  }
  // Controls footer.
  ctx.fillStyle = '#5f6f8f';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('WASD / arrows fly • SPACE scan • E land/launch', PANEL_X + 14, VIEW_H - 34);
  ctx.fillText('Click a planet to autopilot • P pause', PANEL_X + 14, VIEW_H - 18);
}

export function drawBanner(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(5,7,15,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = accent;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW_W / 2, 300);
  ctx.fillStyle = '#e8ecf4';
  ctx.font = '18px system-ui, sans-serif';
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 350 + i * 30));
  ctx.textAlign = 'left';
}

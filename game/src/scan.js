// Scanning and mining: hold Space near a planet, anomaly or asteroid and a
// scan ring fills; when it completes, the discovery is logged, chart progress
// rises and resources are paid out. Gas giants also refuel the ship.
import { SCAN } from './config.js';
import { planetPos } from './world.js';

export class Scanner {
  constructor() {
    this.target = null; // {kind, ref, label, seconds, need}
    this.progress = 0;
  }

  nearestScannable(ship, system, time) {
    let best = null;
    let bestD = SCAN.range + 60;
    for (const p of system.planets) {
      if (p.scanned) continue;
      const pos = planetPos(p, time);
      const d = Math.hypot(pos.x - ship.x, pos.y - ship.y) - p.radius;
      if (d < bestD) {
        bestD = d;
        best = { kind: 'planet', ref: p, label: `planet ${p.name}`, seconds: SCAN.planetSeconds, pos };
      }
    }
    for (const a of system.anomalies) {
      if (a.scanned) continue;
      const d = Math.hypot(a.x - ship.x, a.y - ship.y) - 30;
      if (d < bestD) {
        bestD = d;
        best = { kind: 'anomaly', ref: a, label: a.label, seconds: SCAN.anomalySeconds, pos: { x: a.x, y: a.y } };
      }
    }
    for (const a of system.asteroids) {
      if (a.mined) continue;
      const d = Math.hypot(a.x - ship.x, a.y - ship.y) - a.radius;
      if (d < bestD) {
        bestD = d;
        best = { kind: 'asteroid', ref: a, label: 'asteroid', seconds: SCAN.asteroidSeconds, pos: { x: a.x, y: a.y } };
      }
    }
    return best;
  }

  // Returns a log line when a scan completes, else null.
  update(dt, input, ship, system, time) {
    const near = this.nearestScannable(ship, system, time);
    if (!input.held(' ', 'Spacebar') || !near) {
      this.target = near;
      this.progress = 0;
      return null;
    }
    if (!this.target || this.target.kind !== near.kind || this.target.ref !== near.ref) {
      this.target = near;
      this.progress = 0;
    }
    this.progress += dt / near.seconds;
    if (this.progress < 1) return null;
    this.progress = 0;
    const ref = near.ref;
    if (near.kind === 'planet') {
      ref.scanned = true;
      ship.data += ref.data;
      if (ref.kind === 'gas') {
        ship.fuel = Math.min(100, ship.fuel + 35);
        return `Scanned gas giant ${ref.name}: +${ref.data} data, scooped +35 fuel`;
      }
      return `Charted planet ${ref.name} (${ref.kind}): +${ref.data} data, ${ref.ore} ore noted`;
    }
    if (near.kind === 'anomaly') {
      ref.scanned = true;
      ship.data += ref.data;
      ship.oxygen = Math.min(100, ship.oxygen + 20);
      return `Investigated ${ref.label}: +${ref.data} data, +20 oxygen from supplies`;
    }
    ref.mined = true;
    ship.ore += ref.ore;
    ship.fuel = Math.min(100, ship.fuel + 8);
    return `Mined asteroid: +${ref.ore} ore, +8 fuel refined`;
  }
}

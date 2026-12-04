// The surface rover: land on a scanned planet, drive across its terrain and
// collect surface samples, then launch back to the ship. Terrain is a small
// seeded heightfield; samples are nodes the rover collects by driving close.
import { makeRng, range } from './rng.js';
import { ROVER } from './config.js';

export class Surface {
  constructor(planet) {
    this.planet = planet;
    this.rng = makeRng(9000 + planet.id * 131);
    this.width = 960;
    this.ground = [];
    let h = 560;
    for (let x = 0; x <= this.width; x += 16) {
      h += range(this.rng, -26, 26);
      h = Math.max(470, Math.min(660, h));
      this.ground.push({ x, y: h });
    }
    this.samples = [];
    for (let i = 0; i < 3; i++) {
      const gx = 140 + i * 300 + range(this.rng, -40, 40);
      this.samples.push({ x: gx, y: this.heightAt(gx) - 10, taken: false });
    }
    this.roverX = 60;
    this.done = false;
  }

  heightAt(x) {
    const i = Math.max(0, Math.min(this.ground.length - 2, Math.floor(x / 16)));
    const a = this.ground[i];
    const b = this.ground[i + 1];
    const t = (x - a.x) / 16;
    return a.y + (b.y - a.y) * t;
  }

  update(dt, input) {
    let move = 0;
    if (input.held('ArrowLeft', 'a')) move -= 1;
    if (input.held('ArrowRight', 'd')) move += 1;
    this.roverX = Math.max(30, Math.min(this.width - 30, this.roverX + move * ROVER.speed * dt));
    if (input.held(' ', 'Spacebar')) {
      for (const s of this.samples) {
        if (!s.taken && Math.abs(s.x - this.roverX) < ROVER.collectRange) {
          s.taken = true;
          this.planet.samplesTaken += 1;
          return 'sample';
        }
      }
    }
    if (this.samples.every((s) => s.taken)) this.done = true;
    return null;
  }
}

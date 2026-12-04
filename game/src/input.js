// Keyboard + mouse input for Starlight Survey. Tracks held keys and the most
// recent mouse click in canvas coordinates; the game loop consumes clicks.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.click = null; // {x, y, consumed:false}
    this.mouse = { x: 0, y: 0 };
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      this.click = {
        x: ((e.clientX - r.left) / r.width) * canvas.width,
        y: ((e.clientY - r.top) / r.height) * canvas.height,
      };
    });
  }

  held(...names) {
    return names.some((n) => this.keys.has(n));
  }

  takeClick() {
    const c = this.click;
    this.click = null;
    return c;
  }
}

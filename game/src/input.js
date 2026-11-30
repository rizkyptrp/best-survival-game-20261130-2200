// input.js — keyboard and mouse state for Emberfall Vale.
// One job: track keys, mouse position and clicks, and expose clean helpers
// (pressed-once edges, held movement axes) to the game loop.
export function createInput(canvas) {
  const input = {
    keys: {},
    pressed: {},
    mouse: { x: 0, y: 0, worldX: 0, worldY: 0, clicked: false, down: false },
    init() {
      window.addEventListener('keydown', (e) => {
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (!this.keys[k]) this.pressed[k] = true;
        this.keys[k] = true;
        if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) e.preventDefault();
      });
      window.addEventListener('keyup', (e) => {
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        this.keys[k] = false;
      });
      canvas.addEventListener('mousemove', (e) => {
        const r = canvas.getBoundingClientRect();
        this.mouse.x = e.clientX - r.left;
        this.mouse.y = e.clientY - r.top;
      });
      canvas.addEventListener('mousedown', (e) => {
        if (e.button === 0) { this.mouse.down = true; this.mouse.clicked = true; }
      });
      window.addEventListener('mouseup', () => { this.mouse.down = false; });
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    },
    isDown(...names) { return names.some((n) => !!this.keys[n]); },
    wasPressed(...names) { return names.some((n) => !!this.pressed[n]); },
    moveAxis() {
      let x = 0, y = 0;
      if (this.isDown('a', 'ArrowLeft')) x -= 1;
      if (this.isDown('d', 'ArrowRight')) x += 1;
      if (this.isDown('w', 'ArrowUp')) y -= 1;
      if (this.isDown('s', 'ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
      return { x, y };
    },
    endFrame() {
      this.pressed = {};
      this.mouse.clicked = false;
    },
  };
  return input;
}

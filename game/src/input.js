// Keyboard and mouse, kept in one place so the match logic never
// touches DOM events directly. Arrow keys and WASD move, Space shoots,
// X passes, Shift sprints, and a mouse click sets a run target.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    // Keys pressed since the last frame: a quick tap lands in this
    // set even if it is released before the next frame runs, so a
    // fast pass or shot is never lost between frames.
    this.justPressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false, clickX: 0, clickY: 0 };
    this.canvas = canvas;
    this.attach();
  }

  attach() {
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      this.keys.add(event.key.toLowerCase());
      this.justPressed.add(event.key.toLowerCase());
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => this.keys.clear());
    this.canvas.addEventListener('mousemove', (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * this.canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * this.canvas.height;
    });
    this.canvas.addEventListener('mousedown', (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.down = true;
      this.mouse.clicked = true;
      this.mouse.clickX = ((event.clientX - rect.left) / rect.width) * this.canvas.width;
      this.mouse.clickY = ((event.clientY - rect.top) / rect.height) * this.canvas.height;
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  axis() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    return { x, y };
  }

  get sprinting() {
    return this.keys.has('shift');
  }

  pressed(key) {
    return this.keys.has(key);
  }

  // True once per key press, for actions (pass, shoot, kick off)
  // that must fire on the tap rather than while the key is held.
  consume(key) {
    if (!this.justPressed.has(key)) return false;
    this.justPressed.delete(key);
    return true;
  }

  // Called once per frame, after the match has read the input.
  endFrame() {
    this.justPressed.clear();
  }

  // A click is consumed once, so one click never fires two passes.
  takeClick() {
    if (!this.mouse.clicked) return null;
    this.mouse.clicked = false;
    return { x: this.mouse.clickX, y: this.mouse.clickY };
  }
}

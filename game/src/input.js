// Ashenvale — keyboard + mouse input. One shared state object the loop
// reads each frame; also tracks the mouse in world coordinates.
export function createInput(canvas) {
  const keys = { up: false, down: false, left: false, right: false };
  const input = {
    keys,
    mouse: { x: 0, y: 0, worldX: 0, worldY: 0, clicked: false, clickX: 0, clickY: 0 },
    pressed: {}, // one-shot keys, consumed by the loop each frame
    attach() {
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const k = e.key.toLowerCase();
        if (k === "w" || k === "arrowup") keys.up = true;
        if (k === "s" || k === "arrowdown") keys.down = true;
        if (k === "a" || k === "arrowleft") keys.left = true;
        if (k === "d" || k === "arrowright") keys.right = true;
        input.pressed[k] = true;
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      });
      window.addEventListener("keyup", (e) => {
        const k = e.key.toLowerCase();
        if (k === "w" || k === "arrowup") keys.up = false;
        if (k === "s" || k === "arrowdown") keys.down = false;
        if (k === "a" || k === "arrowleft") keys.left = false;
        if (k === "d" || k === "arrowright") keys.right = false;
      });
      canvas.addEventListener("mousemove", (e) => {
        const r = canvas.getBoundingClientRect();
        input.mouse.x = e.clientX - r.left;
        input.mouse.y = e.clientY - r.top;
      });
      canvas.addEventListener("mousedown", (e) => {
        const r = canvas.getBoundingClientRect();
        input.mouse.x = e.clientX - r.left;
        input.mouse.y = e.clientY - r.top;
        input.mouse.clicked = true;
        input.mouse.clickX = input.mouse.x;
        input.mouse.clickY = input.mouse.y;
      });
      canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    },
    // Call once per frame after the loop has read the one-shots.
    endFrame() {
      input.pressed = {};
      input.mouse.clicked = false;
    },
  };
  return input;
}

/**
 * Live input for the walkthrough, written by DOM event handlers (keys, pointer,
 * joystick) and read every frame by the rig. Kept outside React state so input
 * does not re-render anything.
 */
export class WalkInput {
  /** Pressed movement keys, by KeyboardEvent.code. */
  readonly keys = new Set<string>();
  /** Joystick deflection: x to the right, y forwards, each -1 to 1. */
  joy = { x: 0, y: 0 };
  /** Look movement in pixels since the last frame. Positive dx turns right. */
  private look = { dx: 0, dy: 0 };
  private onWake: () => void = () => {};

  /** Called by the rig: how to ask for a frame (rendering is on demand). */
  setWake(fn: () => void) {
    this.onWake = fn;
  }
  wake() {
    this.onWake();
  }
  setJoystick(x: number, y: number) {
    this.joy = { x, y };
    this.wake();
  }
  addLook(dx: number, dy: number) {
    this.look = { dx: this.look.dx + dx, dy: this.look.dy + dy };
    this.wake();
  }
  /** Look movement since the last call, then reset. */
  takeLook() {
    const l = this.look;
    this.look = { dx: 0, dy: 0 };
    return l;
  }
  get active() {
    return this.keys.size > 0 || this.joy.x !== 0 || this.joy.y !== 0;
  }
}

export const createWalkInput = () => new WalkInput();

export const MOVE_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

/** Walking speed in metres per second. */
export const WALK_SPEED = 1.4;
/** Turning speed for the arrow keys, in radians per second. */
export const TURN_SPEED = 1.8;
/** Radians per pixel of mouse or finger movement. */
export const LOOK_SENSITIVITY = 0.004;
/** The view can tilt this far up or down, in radians. */
export const MAX_PITCH = 1.2;

/**
 * Turns pressed keys and the joystick into a movement for this frame.
 * Returns the heading change and a ground-plane step in world coordinates.
 */
export function movementFor(input: Pick<WalkInput, "keys" | "joy">, heading: number, dt: number) {
  const k = input.keys;
  const forward = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) + input.joy.y;
  const strafe = (k.has("KeyD") ? 1 : 0) - (k.has("KeyA") ? 1 : 0) + input.joy.x;
  const turn = (k.has("ArrowLeft") ? 1 : 0) - (k.has("ArrowRight") ? 1 : 0);
  const dHeading = turn * TURN_SPEED * dt;
  const h = heading + dHeading;
  // Never faster diagonally than straight ahead.
  const len = Math.hypot(forward, strafe);
  const scale = len > 1 ? 1 / len : 1;
  // Facing (sin h, cos h); the right-hand side is (-cos h, sin h).
  const f = forward * scale * WALK_SPEED * dt;
  const s = strafe * scale * WALK_SPEED * dt;
  return { dHeading, dx: Math.sin(h) * f - Math.cos(h) * s, dz: Math.cos(h) * f + Math.sin(h) * s };
}

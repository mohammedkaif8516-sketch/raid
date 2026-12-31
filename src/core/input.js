// Unified desktop (WASD + mouse drag/wheel) and mobile touch (virtual joystick + look drag) controller.
export class InputManager {
  constructor(canvas, onFirstGesture) {
    this.canvas = canvas;
    this.onFirstGesture = onFirstGesture;
    this.keys = new Set();

    // Normalized movement vector (-1..1)
    this.moveX = 0;
    this.moveZ = 0;
    this.joyX = 0;
    this.joyZ = 0;
    this.running = false;

    // One-shot action flags
    this.jumpQueued = false;
    this.interactQueued = false;
    this.mountQueued = false;
    this.abilityQueued = false;

    // Continuous flight touch states
    this.touchAscend = false;
    this.touchDescend = false;
    this.touchBoost = false;

    // Flight arrow-key altitude option
    this.isFlying = false;
    this.arrowFlightAltitude = true;

    // Camera deltas accumulated per frame
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.zoomDelta = 0;

    // Pointer drag tracking
    this.draggingPointerId = null;
    this.lastPointerX = 0;
    this.lastPointerY = 0;

    // Mobile pinch zoom
    this.activeTouches = new Map();
    this.lastPinchDist = null;

    this.isTouchDevice =
      'ontouchstart' in window || navigator.maxTouchPoints > 0;

    this._bindEvents();
  }

  _notifyGesture() {
    if (this.onFirstGesture) {
      this.onFirstGesture();
      this.onFirstGesture = null;
    }
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      this._notifyGesture();
      const code = e.code;
      this.keys.add(code);
      if (code === 'Space') {
        this.jumpQueued = true;
      }
      if (code === 'KeyE' || code === 'KeyF') {
        this.interactQueued = true;
      }
      if (code === 'KeyR') {
        this.mountQueued = true;
      }
      if (code === 'KeyX') {
        this.abilityQueued = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.joyX = 0;
      this.joyZ = 0;
      this.touchAscend = false;
      this.touchDescend = false;
      this.touchBoost = false;
      this.draggingPointerId = null;
    });

    // Mouse / Touch camera orbit on canvas
    this.canvas.addEventListener('pointerdown', (e) => {
      this._notifyGesture();
      this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activeTouches.size === 1) {
        this.draggingPointerId = e.pointerId;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.canvas.setPointerCapture?.(e.pointerId);
      } else if (this.activeTouches.size === 2) {
        this.draggingPointerId = null;
        this.lastPinchDist = this._getPinchDistance();
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.activeTouches.has(e.pointerId)) {
        this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (this.activeTouches.size === 2) {
        const dist = this._getPinchDistance();
        if (this.lastPinchDist !== null) {
          this.zoomDelta += (this.lastPinchDist - dist) * 0.025;
        }
        this.lastPinchDist = dist;
        return;
      }

      if (this.draggingPointerId === e.pointerId) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.lookDeltaX += dx * 0.0065;
        this.lookDeltaY += dy * 0.0055;
      }
    });

    const endPointer = (e) => {
      this.activeTouches.delete(e.pointerId);
      if (this.draggingPointerId === e.pointerId) {
        this.draggingPointerId = null;
      }
      if (this.activeTouches.size < 2) {
        this.lastPinchDist = null;
      }
    };

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoomDelta += e.deltaY * 0.004;
      },
      { passive: false }
    );

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _getPinchDistance() {
    const pts = Array.from(this.activeTouches.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  setJoystick(x, z) {
    this._notifyGesture();
    this.joyX = x;
    this.joyZ = z;
  }

  triggerJump() {
    this._notifyGesture();
    this.jumpQueued = true;
  }

  triggerInteract() {
    this._notifyGesture();
    this.interactQueued = true;
  }

  triggerMountToggle() {
    this._notifyGesture();
    this.mountQueued = true;
  }

  triggerAbility() {
    this._notifyGesture();
    this.abilityQueued = true;
  }

  setFlightAscend(active) {
    this._notifyGesture();
    this.touchAscend = Boolean(active);
  }

  setFlightDescend(active) {
    this._notifyGesture();
    this.touchDescend = Boolean(active);
  }

  setFlightBoost(active) {
    this._notifyGesture();
    this.touchBoost = Boolean(active);
  }

  setFlying(active) {
    this.isFlying = Boolean(active);
  }

  setArrowFlightAltitude(enabled) {
    this.arrowFlightAltitude = Boolean(enabled);
  }

  sample() {
    const useArrowsForAlt = this.isFlying && this.arrowFlightAltitude;
    let kx = 0;
    let kz = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || (!useArrowsForAlt && this.keys.has('ArrowUp'))) kz -= 1;
    if (this.keys.has('KeyS') || (!useArrowsForAlt && this.keys.has('ArrowDown'))) kz += 1;

    let mx = kx + this.joyX;
    let mz = kz + this.joyZ;
    const len = Math.hypot(mx, mz);
    if (len > 1) {
      mx /= len;
      mz /= len;
    }

    this.moveX = mx;
    this.moveZ = mz;
    this.running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || len > 0.88;

    const ascend =
      this.keys.has('Space') ||
      (useArrowsForAlt && this.keys.has('ArrowUp')) ||
      this.touchAscend;
    const descend =
      this.keys.has('KeyC') ||
      this.keys.has('KeyQ') ||
      this.keys.has('ControlLeft') ||
      this.keys.has('ControlRight') ||
      (useArrowsForAlt && this.keys.has('ArrowDown')) ||
      this.touchDescend;
    const boost = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchBoost;

    const frame = {
      moveX: this.moveX,
      moveZ: this.moveZ,
      running: this.running,
      jump: this.jumpQueued,
      interact: this.interactQueued,
      mountToggle: this.mountQueued,
      ability: this.abilityQueued,
      ascend,
      descend,
      boost,
      lookDeltaX: this.lookDeltaX,
      lookDeltaY: this.lookDeltaY,
      zoomDelta: this.zoomDelta
    };

    this.jumpQueued = false;
    this.interactQueued = false;
    this.mountQueued = false;
    this.abilityQueued = false;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.zoomDelta = 0;

    return frame;
  }
}

// Cần điều khiển trôi cho điện thoại dọc: chạm trong vùng cho phép (nửa trái dưới) thì vòng hiện ra đúng chỗ ngón tay.
// Dùng Pointer Events + pointerId để vừa giữ cần vừa bấm nút bằng ngón khác.
// Chạm nhanh không kéo (ở bất kỳ đâu trên lớp chạm) báo về onTap(x, y) để chọn quái hay NPC.

const RADIUS = 56;      // bán kính kéo tối đa (px)
const DEAD = 0.15;      // vùng chết 15%
const TAP_MS = 280;
const TAP_PX = 10;

export function createJoystick(layer, base, knob, { onTap, inZone = () => true } = {}) {
  const st = { x: 0, y: 0, mag: 0, active: false };
  let id = null, ox = 0, oy = 0;
  const taps = new Map(); // pointerId -> {x, y, t, moved}

  const rest = () => {
    st.x = st.y = st.mag = 0; st.active = false; id = null;
    knob.style.transform = 'translate(-50%,-50%)';
    base.classList.remove('on');
  };

  const down = (e) => {
    taps.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), moved: false });
    try { layer.setPointerCapture?.(e.pointerId); } catch { /* sự kiện giả lập */ }
    if (id === null && inZone(e.clientX, e.clientY)) {
      id = e.pointerId; ox = e.clientX; oy = e.clientY;
      const r = layer.getBoundingClientRect();
      base.style.left = `${ox - r.left}px`; base.style.top = `${oy - r.top}px`;
      base.classList.add('on');
      st.active = true;
    }
    e.preventDefault();
  };
  const move = (e) => {
    const tp = taps.get(e.pointerId);
    if (tp && Math.hypot(e.clientX - tp.x, e.clientY - tp.y) > TAP_PX) tp.moved = true;
    if (e.pointerId !== id) return;
    let dx = e.clientX - ox, dy = e.clientY - oy;
    const d = Math.hypot(dx, dy);
    if (d > RADIUS) { dx *= RADIUS / d; dy *= RADIUS / d; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const m = Math.min(1, d / RADIUS);
    const k = m < DEAD ? 0 : (m - DEAD) / (1 - DEAD);
    st.mag = k;
    st.x = d ? (dx / Math.min(d, RADIUS)) * k : 0;
    st.y = d ? (dy / Math.min(d, RADIUS)) * k : 0;
    e.preventDefault();
  };
  const up = (e) => {
    const tp = taps.get(e.pointerId); taps.delete(e.pointerId);
    if (e.pointerId === id) rest();
    if (tp && !tp.moved && performance.now() - tp.t < TAP_MS && e.type === 'pointerup') onTap?.(e.clientX, e.clientY);
  };

  layer.addEventListener('pointerdown', down);
  layer.addEventListener('pointermove', move);
  layer.addEventListener('pointerup', up);
  layer.addEventListener('pointercancel', up);
  rest();

  return {
    state: st,
    reset() { taps.clear(); rest(); },
    destroy() {
      layer.removeEventListener('pointerdown', down);
      layer.removeEventListener('pointermove', move);
      layer.removeEventListener('pointerup', up);
      layer.removeEventListener('pointercancel', up);
    },
  };
}

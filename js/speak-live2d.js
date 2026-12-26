// Nhân vật Live2D (Cubism 2/3/4) cho Phòng Luyện Nói IELTS (tích hợp từ Aura_assistant · v3.32.0).
// Tải lười (lazy-load) PIXI + Live2D chỉ khi mở tab Nói; đồng bộ lip-sync miệng thật (ParamMouthOpenY)
// theo biên độ giọng Neural HD từ speech.js và ánh nhìn theo con trỏ. Lỗi mạng/CDN tự fallback về 3D cục bộ.
import { onSpeechLevel } from './speech.js';

export const LIVE2D_COACHES = [
  {
    id: 'haru', kind: 'live2d', name: 'Haru 🌸', role: 'Gia sư Anh–Anh', accent: 'en-GB', gender: 'f', color: '#2563eb',
    displayMode: 'portrait', fallback3d: 'eira',
    url: 'https://cdn.jsdelivr.net/gh/guansss/pixi-live2d-display/test/assets/haru/haru_greeter_t03.model3.json',
  },
  {
    id: 'hiyori', kind: 'live2d', name: 'Hiyori 💖', role: 'Gia sư Anh–Mỹ', accent: 'en-US', gender: 'f', color: '#db2777',
    displayMode: 'portrait', fallback3d: 'sola',
    url: 'https://cdn.jsdelivr.net/gh/Live2D/CubismWebSamples/Samples/Resources/Hiyori/Hiyori.model3.json',
  },
  {
    id: 'shizuku', kind: 'live2d', name: 'Shizuku ✨', role: 'Trợ giảng Anh–Anh', accent: 'en-GB', gender: 'f', color: '#7c3aed',
    displayMode: 'full', fallback3d: 'eira',
    url: 'https://raw.githubusercontent.com/guansss/pixi-live2d-display/master/test/assets/shizuku/shizuku.model.json',
  },
];

const CORE_SCRIPTS = [
  './vendor/live2d/live2d.min.js',
  './vendor/live2d/live2dcubismcore.min.js',
  './vendor/live2d/pixi.min.js',
];
const DISPLAY_SCRIPT = './vendor/live2d/pixi-live2d-display.min.js';

let sdkPromise = null;

function loadScript(src, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-l2d-src="${src}"]`);
    if (existing?.dataset.loaded === '1') return resolve();
    if (existing) existing.remove();
    const s = document.createElement('script');
    const timer = setTimeout(() => { s.remove(); reject(new Error('live2d_script_timeout')); }, timeoutMs);
    const ok = () => { clearTimeout(timer); s.dataset.loaded = '1'; resolve(); };
    const fail = () => { clearTimeout(timer); s.remove(); reject(new Error('live2d_script_error')); };
    s.addEventListener('load', ok, { once: true });
    s.addEventListener('error', fail, { once: true });
    s.src = src;
    s.async = false;
    s.dataset.l2dSrc = src;
    document.head.appendChild(s);
  });
}

function ensureLive2DSDK() {
  if (window.PIXI?.live2d?.Live2DModel) return Promise.resolve(window.PIXI);
  if (!sdkPromise) {
    sdkPromise = (async () => {
      await Promise.all(CORE_SCRIPTS.map((src) => loadScript(src)));
      await loadScript(DISPLAY_SCRIPT);
      if (!window.PIXI?.live2d?.Live2DModel) throw new Error('live2d_missing');
      return window.PIXI;
    })().catch((e) => { sdkPromise = null; throw e; });
  }
  return sdkPromise;
}

function setParam(core, id, value) {
  if (!core) return;
  if (typeof core.setParameterValueById === 'function') core.setParameterValueById(id, value);
  else if (typeof core.setParamFloat === 'function') core.setParamFloat(id, value);
}

/**
 * Gắn nhân vật Live2D vào `host`. Trả controller `{ setState(state, level), dispose() }`.
 * Nếu mất mạng hoặc lỗi CDN sẽ gọi `onFail()` để chuyển sang nhân vật 3D cục bộ.
 */
export async function mountLive2DAvatar(host, coach, { onFail } = {}) {
  let disposed = false;
  let app = null;
  let model = null;
  let ro = null;
  let mode = 'idle';
  let level = 0;
  let currentOpen = 0;
  let phase = 0;

  host.innerHTML = `
    <div class="spk3d-stage spk-l2d" data-state="idle" style="--coach:${coach.color}">
      <div class="spk-l2d-mount"></div>
      <div class="spk-l2d-loading">Đang nạp ${coach.name}…</div>
      <div class="spk3d-ring" aria-hidden="true"></div>
      <div class="spk3d-badge">
        <span class="spk3d-dot"></span>
        <span class="spk3d-status">${coach.name} · Sẵn sàng</span>
      </div>
    </div>`;

  const wrap = host.querySelector('.spk3d-stage');
  const mountEl = host.querySelector('.spk-l2d-mount');
  const loadingEl = host.querySelector('.spk-l2d-loading');
  const ring = host.querySelector('.spk3d-ring');
  const statusEl = host.querySelector('.spk3d-status');

  const STATUS_TXT = {
    idle: `${coach.name} · Sẵn sàng`,
    speaking: `${coach.name} đang nói…`,
    listening: 'Đang lắng nghe bạn…',
    celebrate: 'Tuyệt vời! Phát âm rõ ràng',
  };

  const applyState = (next, lv) => {
    if (disposed) return;
    if (next) mode = next;
    if (typeof lv === 'number') level = Math.max(0, Math.min(1, lv));
    wrap.dataset.state = mode;
    if (statusEl) statusEl.textContent = STATUS_TXT[mode] || STATUS_TXT.idle;
    if (ring) {
      const sc = 1 + level * 0.2;
      ring.style.transform = `translate(-50%,-50%) scale(${sc.toFixed(3)})`;
      ring.style.opacity = mode === 'idle' ? '0.14' : String((0.32 + level * 0.5).toFixed(2));
    }
    if (mode === 'celebrate' && model) {
      try { model.motion?.('TapBody') || model.motion?.('Tap') || model.expression?.(); } catch {}
    }
  };

  const unsubTTS = onSpeechLevel(({ speaking, level: lv }) => {
    if (disposed || mode === 'listening') return;
    applyState(speaking ? 'speaking' : 'idle', speaking ? lv : 0);
  });

  const handleMouseMove = (e) => {
    if (disposed || !model || !wrap) return;
    const rect = wrap.getBoundingClientRect();
    try { model.focus(e.clientX - rect.left, e.clientY - rect.top); } catch {}
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    unsubTTS();
    window.removeEventListener('mousemove', handleMouseMove);
    ro?.disconnect();
    if (model) {
      try { model._cleanupLipSync?.(); } catch {}
      try { model.destroy(); } catch {}
      model = null;
    }
    if (app) {
      try { app.destroy(true, { children: true, texture: true, baseTexture: true }); } catch {}
      app = null;
    }
  };

  const fitModel = () => {
    if (disposed || !model || !wrap) return;
    const internal = model.internalModel;
    const ow = internal?.width || 1;
    const oh = internal?.height || 1;
    const cw = Math.max(180, wrap.clientWidth || 260);
    const ch = Math.max(200, wrap.clientHeight || 240);
    if (model.anchor) model.anchor.set(0, 0);
    if ((coach.displayMode || 'portrait') === 'portrait') {
      const s = Math.max((ch / oh) * 2.05, (cw / ow) * 0.88);
      model.scale.set(s, s);
      model.x = (cw - ow * s) / 2;
      model.y = ch * 0.02;
    } else {
      const s = Math.min(cw / ow, ch / oh) * 1.18;
      model.scale.set(s, s);
      model.x = (cw - ow * s) / 2;
      model.y = (ch - oh * s) / 2;
    }
  };

  try {
    const PIXI = await ensureLive2DSDK();
    if (disposed) return { setState: applyState, dispose };
    app = new PIXI.Application({
      resizeTo: wrap,
      backgroundAlpha: 0,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });
    mountEl.appendChild(app.view);

    const loaded = await Promise.race([
      PIXI.live2d.Live2DModel.from(coach.url, { autoInteract: false }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('live2d_model_timeout')), 12000)),
    ]);
    if (disposed) { try { loaded.destroy(); } catch {} return { setState: applyState, dispose }; }
    model = loaded;
    app.stage.addChild(model);
    fitModel();
    if (loadingEl) loadingEl.hidden = true;

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(fitModel);
      ro.observe(wrap);
    }

    const lipSyncUpdate = () => {
      if (disposed || !model?.internalModel?.coreModel) return;
      const core = model.internalModel.coreModel;
      phase += 0.05;
      const targetOpen = mode === 'speaking' ? Math.min(1, level * 2.15 + 0.06) : 0;
      currentOpen += (targetOpen - currentOpen) * 0.42;
      if (currentOpen > 0.01 || targetOpen === 0) {
        setParam(core, 'ParamMouthOpenY', currentOpen);
        setParam(core, 'PARAM_MOUTH_OPEN_Y', currentOpen);
      }
      if (mode === 'listening') {
        setParam(core, 'ParamMouthForm', 0.65);
        setParam(core, 'ParamAngleY', Math.sin(phase * 1.6) * (4 + level * 8));
      } else if (mode === 'celebrate') {
        setParam(core, 'ParamMouthForm', 1.0);
        setParam(core, 'ParamEyeLSmile', 0.9);
        setParam(core, 'ParamEyeRSmile', 0.9);
      } else if (mode === 'speaking') {
        setParam(core, 'ParamAngleX', Math.sin(phase * 0.9) * 6);
      }
    };
    model.internalModel.on('beforeModelUpdate', lipSyncUpdate);
    model._cleanupLipSync = () => model?.internalModel?.off('beforeModelUpdate', lipSyncUpdate);

    return { setState: applyState, dispose };
  } catch {
    dispose();
    if (typeof onFail === 'function') return onFail();
    return null;
  }
}

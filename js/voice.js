// ─────────────────────────────────────────────────────────────
//  Voice questions for Gubbi: the visitor speaks, the words appear typed, Gubbi answers.
//
//  1. The browser's own speech recognition (Chrome, Edge, Safari, Samsung Internet, Chrome on
//     Android) — instant, and the words appear live while you talk. Indian English (en-IN).
//  2. Browsers that don't have it, or have it switched off (Opera / Opera GX, Firefox, Brave…):
//     a small speech-to-text model (OpenAI Whisper "tiny", ~40 MB) runs right on the visitor's
//     device. It downloads once — only when someone taps the mic in such a browser — and the
//     browser keeps it cached. The recording never leaves the device.
// ─────────────────────────────────────────────────────────────
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const KEY = 'gubbi-voice-local';
const TRANSFORMERS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
const MODEL = 'Xenova/whisper-tiny.en';

const params = new URLSearchParams(location.search);
function nativeUsable() {
  if (!SR) return false;
  if (params.get('voice') === 'local') return false;
  if (params.get('voice') === 'native') return true;
  try { if (localStorage.getItem(KEY) === '1') return false; } catch (e) { /* storage blocked */ }
  // These Chromium browsers expose the API, but there is no speech service behind it — it just fails.
  const brands = (navigator.userAgentData?.brands || []).map((b) => b.brand).join(' ');
  if (navigator.brave || /OPR\/|OPX\/|OPT\/|Opera|Brave|Vivaldi|YaBrowser|DuckDuckGo/i.test(`${navigator.userAgent} ${brands}`)) return false;
  return true;
}
const canLocal = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.WebAssembly && (window.AudioContext || window.webkitAudioContext));

// ── the on-device model (loaded once, shared) ──
let modelP = null;
const progressListeners = new Set();
let lastProgress = 0;
function loadModel() {
  if (!modelP) {
    modelP = (async () => {
      const { pipeline, env } = await import(/* webpackIgnore: true */ TRANSFORMERS);
      env.allowLocalModels = false;
      const files = new Map();
      return pipeline('automatic-speech-recognition', MODEL, {
        device: 'wasm', dtype: 'q8',
        progress_callback: (p) => {
          if (p.status !== 'progress' || !p.total) return;
          files.set(p.file, [p.loaded, p.total]);
          let a = 0, b = 0;
          for (const [l, t] of files.values()) { a += l; b += t; }
          lastProgress = b > 2e6 ? a / b : 0; // ignore the tiny config files: they'd read as "100%"
          progressListeners.forEach((f) => f(lastProgress));
        },
      });
    })();
    modelP.then(() => { lastProgress = 1; progressListeners.forEach((f) => f(1)); }, () => { modelP = null; });
  }
  return modelP;
}
const modelReady = () => lastProgress >= 1;

async function decode16k(buffer) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ac = new AC({ sampleRate: 16000 }); // decoding into a 16 kHz context resamples for us
  try {
    const audio = await ac.decodeAudioData(buffer);
    if (audio.numberOfChannels === 1) return audio.getChannelData(0);
    const a = audio.getChannelData(0), b = audio.getChannelData(1), out = new Float32Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = (a[i] + b[i]) / 2;
    return out;
  } finally { ac.close(); }
}
// Whisper writes things like "[BLANK_AUDIO]" or "(music)" when it hears no words
const clean = (s) => s.replace(/\[[^\]]*\]|\([^)]*\)|\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[.,!?\s-]+$/, '');

/**
 * createVoice({ onState(state, detail), onText(text, final), onLevel(0..1), onProgress(0..1) })
 * states: 'idle' | 'starting' | 'listening' | 'thinking'; on 'idle' detail is an error code or null:
 *   'not-allowed' (mic blocked) · 'audio-capture' (no mic) · 'no-speech' · 'unsupported' · 'failed'
 */
export function createVoice({ onState, onText, onLevel = () => {}, onProgress = () => {} }) {
  let mode = nativeUsable() ? 'native' : canLocal() ? 'local' : 'none';
  let session = null;
  progressListeners.add(onProgress);

  function startNative() {
    const rec = new SR();
    rec.lang = 'en-IN'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    let text = '', err = null;
    session = { stop: () => rec.stop(), abort: () => { err = 'aborted'; rec.abort(); } };
    rec.onstart = () => onState('listening');
    rec.onresult = (e) => { text = [...e.results].map((r) => r[0].transcript).join(''); onText(text, false); };
    rec.onerror = (e) => { err = err || e.error; };
    rec.onend = () => {
      session = null;
      // the API exists but there's no speech service behind it: switch to the on-device model for good
      if ((err === 'network' || err === 'service-not-allowed') && !text && canLocal()) {
        mode = 'local';
        try { localStorage.setItem(KEY, '1'); } catch (e) { /* fine */ }
        startLocal();
        return;
      }
      if (err === 'aborted') { onState('idle', null); return; }
      if (text.trim()) onText(text.trim(), true);
      onState('idle', text.trim() ? null : err === 'not-allowed' || err === 'audio-capture' ? err : 'no-speech');
    };
    try { rec.start(); onState('starting'); } catch (e) { session = null; onState('idle', 'failed'); }
  }

  async function startLocal() {
    onState('starting');
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      onState('idle', e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'not-allowed' : 'audio-capture');
      return;
    }
    const model = loadModel(); // downloads (first time only) while the visitor is talking
    model.catch(() => {});
    const chunks = [];
    const rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    // a level meter, and stop by itself after a pause
    const AC = window.AudioContext || window.webkitAudioContext;
    const ac = new AC();
    const an = ac.createAnalyser(); an.fftSize = 1024;
    ac.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize);
    const t0 = performance.now();
    let raf = 0, lastLoud = t0, loudMs = 0, prev = t0, stopped = false, aborted = false, floor = 0.004;
    const finish = () => { if (stopped) return; stopped = true; cancelAnimationFrame(raf); if (rec.state !== 'inactive') rec.stop(); };
    const tick = (now) => {
      an.getFloatTimeDomainData(buf);
      let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
      const rms = Math.sqrt(s / buf.length);
      if (now - t0 < 400) floor = Math.max(floor, rms * 0.9); // room noise in the first moment
      onLevel(Math.min(1, rms * 9));
      const loud = rms > Math.max(0.018, floor * 2.4);
      if (loud) { loudMs += now - prev; lastLoud = now; }
      prev = now;
      const spoke = loudMs > 180;
      if ((spoke && now - lastLoud > 1400) || now - t0 > 15000 || (!spoke && now - t0 > 7000)) { finish(); return; }
      raf = requestAnimationFrame(tick);
    };
    session = { stop: finish, abort: () => { aborted = true; finish(); }, get spoke() { return loudMs > 180; } };
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      ac.close(); onLevel(0);
      const spoke = loudMs > 180;
      session = null;
      if (aborted) { onState('idle', null); return; }
      if (!spoke) { onState('idle', 'no-speech'); return; }
      onState('thinking', modelReady() ? null : 'loading');
      try {
        const audio = await decode16k(await new Blob(chunks, { type: rec.mimeType || 'audio/webm' }).arrayBuffer());
        const asr = await model;
        onState('thinking', null);
        const out = await asr(audio);
        const text = clean(out?.text || '');
        if (text) onText(text, true);
        onState('idle', text ? null : 'no-speech');
      } catch (e) {
        console.warn('[gubbi] on-device speech failed', e);
        onState('idle', 'failed');
      }
    };
    rec.start(250);
    onState('listening');
    raf = requestAnimationFrame(tick);
  }

  return {
    get mode() { return mode; },
    get supported() { return mode !== 'none'; },
    get active() { return !!session; },
    /** 'local' mode still has to download its model before the first answer */
    get needsDownload() { return mode === 'local' && !modelReady(); },
    start() {
      if (session) return;
      if (mode === 'native') startNative();
      else if (mode === 'local') startLocal();
      else onState('idle', 'unsupported');
    },
    stop() { session?.stop(); },
    abort() { session?.abort(); },
    toggle() { if (session) session.stop(); else this.start(); },
  };
}

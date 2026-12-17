(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const fx = $("fx"), ctx = fx.getContext("2d");
  const root = document.documentElement;
  const BINS = 72;
  const palettes = {
    adaptive: null,
    ice: ["#65f3ff", "#a16bff"],
    violet: ["#b88aff", "#ff66d2"],
    amber: ["#ffc66b", "#ff6c42"],
    matrix: ["#67ffb5", "#39a9ff"],
  };
  const S = { gain: 1, sens: 1, palette: "adaptive", parallax: true, hud: true, level: 0, hasSignal: false, lastAudio: 0, mx: 0, my: 0 };
  try { Object.assign(S, JSON.parse(localStorage.getItem("neonroom") || "{}")); } catch (e) {}
  const save = () => { try { localStorage.setItem("neonroom", JSON.stringify({ gain: S.gain, sens: S.sens, palette: S.palette, parallax: S.parallax })); } catch (e) {} };

  let bins = new Float32Array(BINS), smooth = new Float32Array(BINS), accent = ["#65f3ff", "#a16bff"], particles = [];
  const rgb = (a) => `rgb(${a[0]},${a[1]},${a[2]})`;
  function vivid(c) { // lift dull album colours so UI accents stay readable
    let [r, g, b] = c, m = Math.max(r, g, b, 1), k = Math.min(255 / m, 2.2);
    r *= k; g *= k; b *= k;
    const mix = 0.35, l = (r + g + b) / 3;
    return [r, g, b].map((v) => Math.round(Math.min(255, Math.max(70, v + (v - l) * mix))));
  }
  function applyAccent() {
    let p = palettes[S.palette];
    if (!p) {
      const ac = typeof albumColor !== "undefined" ? albumColor : [101, 243, 255];
      const a = vivid(ac);
      p = [rgb(a), rgb(a.map((v, i) => Math.round(v * 0.55 + [161, 107, 255][i] * 0.45)))];
    }
    accent = p;
    root.style.setProperty("--ac", p[0]);
    root.style.setProperty("--ac2", p[1]);
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    fx.width = innerWidth * dpr; fx.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    particles = Array.from({ length: Math.min(70, Math.floor(innerWidth / 22)) }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      z: 0.3 + Math.random() * 0.9, r: 0.6 + Math.random() * 1.5, p: Math.random() * 6.28,
    }));
  }
  addEventListener("resize", resize); resize();

  // ---- Lively callbacks (wrap the engine's own) ----
  const origAudio = window.livelyAudioListener;
  window.livelyAudioListener = function (data) {
    if (typeof origAudio === "function") origAudio(data);
    if (!data || !data.length) return;
    S.lastAudio = performance.now();
    // Lively sends 0..1 floats; take the lower, musical part of the spectrum
    const usable = Math.min(data.length, 96);
    let sum = 0;
    for (let i = 0; i < BINS; i++) {
      const pos = (i / BINS) * usable, i0 = Math.floor(pos), f = pos - i0;
      const v = (data[i0] || 0) * (1 - f) + (data[Math.min(i0 + 1, data.length - 1)] || 0) * f;
      bins[i] = Math.min(1, Math.pow(v, 0.7) * S.sens * (1 + (i / BINS) * 0.9));
      sum += bins[i];
    }
    S.level = Math.min(1, (sum / BINS) * 1.6);
    if (window.musicLight && typeof isSignalNotFound !== "undefined" && !isSignalNotFound)
      window.musicLight.intensity = window.musicLightIntensity * S.gain * Math.min(1, S.level * 1.8);
  };

  const origTrack = window.livelyCurrentTrack;
  window.livelyCurrentTrack = function (raw) {
    if (typeof origTrack === "function") { try { origTrack(raw); } catch (e) { console.warn(e); } }
    let obj = null;
    try { obj = JSON.parse(raw); } catch (e) {}
    S.hasSignal = !!obj;
    $("title").textContent = obj?.Title || "Nothing playing";
    $("artist").textContent = obj?.Artist || "Play something to light up the room";
    $("stateTxt").textContent = obj ? "Now playing" : "Standby";
    $("np").classList.toggle("idle", !obj);
    $("art").firstElementChild.src = obj?.Thumbnail ? "data:image/png;base64," + obj.Thumbnail : "photos/painting.jpg";
    if (!obj) { bins.fill(0); S.level = 0; }
    setTimeout(applyAccent, 80); // album colour is extracted on image load
  };
  $("art").firstElementChild.addEventListener("load", () => setTimeout(applyAccent, 60));

  const origProp = window.livelyPropertyListener;
  window.livelyPropertyListener = function (name, val) {
    if (typeof origProp === "function") origProp(name, val);
    if (name === "hudOverlay") setHud(!!val);
    else if (name === "mouseParallax") { S.parallax = !!val; $("parallax").checked = S.parallax; }
    else if (name === "musicLight") { S.gain = +val; $("light").value = S.gain; $("lightV").textContent = S.gain.toFixed(1) + "×"; }
  };

  // ---- drawing ----
  function draw(now) {
    const w = innerWidth, h = innerHeight, t = now * 0.001;
    ctx.clearRect(0, 0, w, h);
    const live = now - S.lastAudio < 600;
    if (!live) S.level *= 0.94;

    for (let i = 0; i < BINS; i++) { const tg = live ? bins[i] : 0; smooth[i] += (tg - smooth[i]) * (tg > smooth[i] ? 0.45 : 0.14); }
    const cx = w / 2, cy = h * 0.47, lv = S.level;
    ctx.globalCompositeOperation = "lighter";
    // background lights: soft drifting orbs that pulse with the music
    for (let i = 0; i < 5; i++) {
      const ox = cx + Math.cos(t * 0.13 + i * 1.9) * w * 0.34, oy = cy + Math.sin(t * 0.17 + i * 2.7) * h * 0.3;
      const r = Math.min(w, h) * (0.3 + 0.08 * Math.sin(t * 0.5 + i)) * (1 + lv * 0.35);
      const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
      g.addColorStop(0, accent[i % 2]); g.addColorStop(1, "transparent");
      ctx.globalAlpha = 0.07 + lv * 0.12; ctx.fillStyle = g;
      ctx.fillRect(ox - r, oy - r, r * 2, r * 2);
    }
    // radial audio visualiser behind the room
    const R = Math.min(w, h) * 0.4, N = 120, rot = t * 0.05;
    ctx.lineCap = "round"; ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.004);
    for (let i = 0; i < N; i++) {
      const k = Math.min(BINS - 1, Math.floor((i < N / 2 ? i : N - 1 - i) / (N / 2) * BINS));
      const v = live ? smooth[k] : 0.03 + 0.02 * Math.sin(t * 1.4 + i * 0.3);
      const a = (i / N) * 6.283 + rot, len = 6 + v * R * 0.38;
      const x0 = cx + Math.cos(a) * R, y0 = cy + Math.sin(a) * R * 0.62;
      const x1 = cx + Math.cos(a) * (R + len), y1 = cy + Math.sin(a) * (R + len) * 0.62;
      ctx.globalAlpha = 0.3 + v * 0.7; ctx.strokeStyle = accent[i % 3 === 0 ? 1 : 0];
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    // dust motes
    ctx.fillStyle = accent[0];
    for (const p of particles) {
      p.y -= 0.1 * p.z + S.level * 0.9; p.x += Math.sin(t * 0.6 + p.p) * 0.15;
      if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w; }
      ctx.globalAlpha = 0.12 + p.z * 0.22 + S.level * 0.3;
      ctx.beginPath(); ctx.arc(p.x + S.mx * 14 * p.z, p.y + S.my * 14 * p.z, p.r + S.level * 1.2, 0, 6.283); ctx.fill();
    }

    if (S.hud) {
      // mirrored spectrum along the bottom edge
      const baseY = h - 16, maxH = Math.min(120, h * 0.14);
      const gap = w / BINS, bw = Math.max(2, gap * 0.5);
      const g = ctx.createLinearGradient(0, baseY - maxH, 0, baseY);
      g.addColorStop(0, accent[1]); g.addColorStop(1, accent[0]);
      ctx.fillStyle = g;
      for (let i = 0; i < BINS; i++) {
        const idle = 0.03 + 0.025 * (Math.sin(t * 1.4 + i * 0.35) + 1);
        const target = Math.max(smooth[i], live ? 0 : idle);
        // mirror so low frequencies sit in the centre
        const k = i, sv = Math.max(smooth[k], target), hh = Math.max(3, sv * maxH);
        ctx.globalAlpha = 0.35 + sv * 0.6;
        const xr = w / 2 + (i + 0.5) * (gap / 2), xl = w / 2 - (i + 0.5) * (gap / 2);
        for (const x of [xr, xl]) {
          ctx.beginPath(); ctx.roundRect(x - bw / 4, baseY - hh, bw / 2, hh, bw / 4); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  // ---- clock ----
  function tick() {
    const d = new Date();
    $("clock").textContent = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
    $("date").textContent = d.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });
    setTimeout(tick, 1000 * (60 - d.getSeconds()) + 50);
  }
  tick();

  // ---- UI ----
  function toast(s) { const el = $("toast"); el.textContent = s; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 1600); }
  function setHud(on) { S.hud = on; $("hud").classList.toggle("off", !on); $("hudToggle").checked = on; }
  function setPanel(open) { $("panel").classList.toggle("hide", !open); $("gear").classList.toggle("open", open); $("gear").setAttribute("aria-expanded", open); }
  function syncUi() {
    $("light").value = S.gain; $("lightV").textContent = S.gain.toFixed(1) + "×";
    $("sens").value = S.sens; $("sensV").textContent = S.sens.toFixed(1) + "×";
    $("palette").value = S.palette; $("parallax").checked = S.parallax; $("hudToggle").checked = S.hud;
  }
  $("gear").onclick = () => setPanel($("panel").classList.contains("hide"));
  $("close").onclick = () => setPanel(false);
  $("light").oninput = (e) => { S.gain = +e.target.value; $("lightV").textContent = S.gain.toFixed(1) + "×"; save(); };
  $("sens").oninput = (e) => { S.sens = +e.target.value; $("sensV").textContent = S.sens.toFixed(1) + "×"; save(); };
  $("palette").onchange = (e) => { S.palette = e.target.value; applyAccent(); save(); toast("ACCENT: " + e.target.selectedOptions[0].text.toUpperCase()); };
  $("hudToggle").onchange = (e) => setHud(e.target.checked);
  $("parallax").onchange = (e) => { S.parallax = e.target.checked; save(); };
  $("reset").onclick = () => { Object.assign(S, { gain: 1, sens: 1, palette: "adaptive", parallax: true }); setHud(true); syncUi(); applyAccent(); save(); toast("DEFAULTS RESTORED"); };

  // mouse: parallax around the user's chosen camera angle (not a hard-coded one)
  addEventListener("mousemove", (e) => {
    S.mx = e.clientX / innerWidth - 0.5; S.my = e.clientY / innerHeight - 0.5;
    if (S.parallax && window.cameraContainer) {
      const d = Math.PI / 180;
      cameraContainer.rotation.y = (window.baseRotY ?? 30 * d) - S.mx * 0.09;
      cameraContainer.rotation.x = (window.baseRotX ?? -30 * d) - S.my * 0.06;
    }
    document.body.classList.add("active"); document.body.classList.remove("idle");
    clearTimeout(S.idleT); S.idleT = setTimeout(() => { if ($("panel").classList.contains("hide")) { document.body.classList.remove("active"); document.body.classList.add("idle"); } }, 3500);
  });
  addEventListener("keydown", (e) => {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.key !== "Escape") return;
    const k = e.key.toLowerCase();
    if (k === "h") setHud(!S.hud);
    if (k === "o") setPanel($("panel").classList.contains("hide"));
    if (e.key === "Escape") setPanel(false);
  });

  // ---- transport controls ----
  let paused = false;
  function setPlayIcon() { $("icPause").style.display = paused ? "none" : ""; $("icPlay").style.display = paused ? "" : "none"; }
  // Sends a media key through the tiny local helper (media-helper.ps1 / START-media-helper.bat).
  function mediaCmd(action) {
    fetch("http://127.0.0.1:8777/" + action, { mode: "no-cors", cache: "no-store" })
      .catch(() => toast("RUN START-media-helper.bat FIRST"));
  }
  $("bPlay").onclick = () => { paused = !paused; setPlayIcon(); mediaCmd("playpause"); toast(paused ? "PAUSE" : "PLAY"); };
  $("bNext").onclick = () => { mediaCmd("next"); toast("NEXT TRACK"); };
  setInterval(() => { // keep the icon in sync with the actual audio
    const live = performance.now() - S.lastAudio < 600 && S.level > 0.01;
    if (S.hasSignal && live === paused) { paused = !live; setPlayIcon(); }
  }, 1000);

  syncUi(); applyAccent();
  window.__hud = { S, applyAccent };
})();

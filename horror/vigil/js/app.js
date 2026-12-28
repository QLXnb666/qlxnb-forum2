/* ==========================================================================
   VIGIL — behaviour
   Things start normal. Then they don't.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (a, b, value) => {
    if (a === b) return value < a ? 0 : 1;
    const t = clamp((value - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  const docEl = document.documentElement;
  const body = document.body;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileMq = window.matchMedia('(max-width: 900px)');
  let reducedMotion = prefersReducedMotion.matches;

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  /* ------------------------------------------------------------------------
     Elements
     ------------------------------------------------------------------------ */
  const header = $('#siteHeader');
  const sections = $$('main > section');
  const navLinks = $$('.primary-nav .nav-link');
  const chapterLinks = $$('.chapter-rail a');
  const headerCta = $('.header-cta');
  const featuresSticky = $('#featuresSticky');
  const featurePanels = $$('.feature');
  const featureCount = $('#featureCount');
  const liveText = $('#liveText');
  const reserveBlackout = $('#reserveBlackout');
  const nightSection = $('#night');
  const nightSticky = $('#nightSticky');
  const nightScene = $('#nightScene');
  const nightDark = $('#nightDark');
  const nightHud = $('#nightHud');
  const nightZone = $('#nightZone');
  const nightDoorLeaf = $('#nightDoorLeaf');
  const nightDoorRim = $('#nightDoorRim');
  const nightFloorSpill = $('#nightFloorSpill');
  const nightDoorPool = $('#nightDoorPool');
  const nightEntity = $('#nightEntity');
  const nightEntityHead = $('#nightEntityHead');
  const nightLampGlow = $('#nightLampGlow');
  const nightLamp = $('#nightLamp');
  const nightCaptions = $$('[data-night-caption]');
  const finale = $('#finale');
  const nightEnd = $('#nightEnd');
  const replayButton = $('#replay');
  const bookingModal = $('#bookingModal');
  const bookingForm = $('#bookingForm');
  const bookingFormWrap = $('#bookingFormWrap');
  const mobileMenu = $('#mobileMenu');
  const menuOpen = $('#menuOpen');
  const menuClose = $('#menuClose');

  /* ------------------------------------------------------------------------
     Scene progress
     ------------------------------------------------------------------------ */
  const scenes = new Map();
  $$('[data-scene]').forEach((el) => {
    scenes.set(el.dataset.scene, {
      el,
      mode: el.dataset.mode || 'flow',
      p: 0
    });
  });

  const sceneP = (name) => (scenes.has(name) ? scenes.get(name).p : 0);

  function computeProgress(el, mode) {
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    if (mode === 'sticky') {
      const total = el.offsetHeight - vh;
      if (total > 1) return clamp(-rect.top / total);
      return clamp(-rect.top / vh);
    }
    const total = el.offsetHeight + vh;
    return clamp((vh - rect.top) / Math.max(total, 1));
  }

  function sectionAtViewportY(y) {
    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      if (rect.top <= y && rect.bottom > y) return section;
    }
    return null;
  }

  /* ------------------------------------------------------------------------
     Swaps / reveals
     ------------------------------------------------------------------------ */
  const swapItems = $$('[data-swap]').map((el) => ({
    el,
    at: parseFloat(el.dataset.at) || 0,
    scene: el.closest('[data-scene]'),
    state: null
  }));

  const showItems = $$('[data-show-at]').map((el) => ({
    el,
    at: parseFloat(el.dataset.showAt) || 0,
    scene: el.closest('[data-scene]'),
    state: null
  }));

  function applySwap(item, corrupt) {
    if (item.state === corrupt) return;
    item.state = corrupt;
    item.el.classList.toggle('is-corrupt', corrupt);
    const a = item.el.querySelector('.swap__a');
    const b = item.el.querySelector('.swap__b');
    if (a) a.setAttribute('aria-hidden', corrupt ? 'true' : 'false');
    if (b) b.setAttribute('aria-hidden', corrupt ? 'false' : 'true');
  }

  function applyShow(item, shown) {
    if (item.state === shown) return;
    item.state = shown;
    item.el.classList.toggle('is-shown', shown);
    if (item.el.classList.contains('intruder')) {
      item.el.setAttribute('aria-hidden', shown ? 'false' : 'true');
    }
  }

  /* ------------------------------------------------------------------------
     Feature section
     ------------------------------------------------------------------------ */
  let activeFeature = -1;
  function updateFeatures(p) {
    const index = p < 0.36 ? 0 : p < 0.68 ? 1 : 2;
    if (index === activeFeature) return;
    activeFeature = index;
    if (featuresSticky) featuresSticky.dataset.active = String(index);
    featurePanels.forEach((panel) => {
      const active = Number(panel.dataset.feature) === index;
      panel.classList.toggle('is-active', active);
      panel.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    if (featureCount) featureCount.textContent = `0${index + 1} / 03`;
  }

  /* ------------------------------------------------------------------------
     Header, titles, labels
     ------------------------------------------------------------------------ */
  let phase = 'hero';
  let currentTitle = document.title;
  let currentFavicon = $('#favicon') ? $('#favicon').getAttribute('href') : '';
  const favicon = $('#favicon');
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function setTitle(title) {
    if (title !== currentTitle) {
      currentTitle = title;
      document.title = title;
    }
  }

  function setFavicon(href) {
    if (favicon && href !== currentFavicon) {
      currentFavicon = href;
      favicon.setAttribute('href', href);
    }
  }

  function setNavLabel(key, weird) {
    const link = navLinks.find((item) => item.dataset.nav === key);
    if (link) link.classList.toggle('is-weird', !!weird);
  }

  function updateHeaderAndMeta(pFeatures, pMoods, pVoices, pReserve) {
    const normal = 'VIGIL — 家，会比你先睡。';
    let title = normal;
    let eye = false;

    if (ended) {
      title = '灯还亮着。— VIGIL';
      eye = true;
    } else if (finaleTriggered) {
      title = '它在你面前。';
      eye = true;
    } else if (phase === 'night') {
      eye = true;
      if (nightProgress > 0.77) title = '别回头。';
      else if (nightProgress > 0.42) title = 'VIGIL — 有人站在那里。';
      else title = 'VIGIL — 02:13';
    } else if (pReserve > 0.3) {
      title = 'VIGIL — 灯自己亮了。';
      eye = true;
    } else if (pVoices > 0.7) {
      title = 'VIGIL — 来自：这个房间。';
      eye = true;
    } else if (pMoods > 0.45) {
      title = 'VIGIL — 光知道你在哪里。';
      eye = true;
    } else if (pFeatures > 0.55) {
      title = 'VIGIL — 它学会的，不只是等待。';
    }
    setTitle(title);
    setFavicon(eye ? 'assets/favicon-eye.svg' : 'assets/favicon.svg');

    setNavLabel('features', pFeatures > 0.53);
    setNavLabel('philosophy', pMoods > 0.5);
    setNavLabel('moods', pMoods > 0.38);
    setNavLabel('voices', pVoices > 0.22);
    if (headerCta) {
      headerCta.classList.toggle('is-weird', pReserve > 0.27 || pVoices > 0.68 || phase === 'night');
    }

    const activeKey = ['philosophy', 'features', 'moods', 'voices', 'reserve'].includes(phase)
      ? phase
      : null;
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.nav === activeKey);
    });
    chapterLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.chapter === activeKey);
    });
  }

  /* ------------------------------------------------------------------------
     Mobile menus / rails content movement
     ------------------------------------------------------------------------ */
  const carousels = $$('[data-carousel]').map((el) => ({
    el,
    name: el.dataset.carousel,
    max: 0
  }));

  function measureCarousels() {
    carousels.forEach((carousel) => {
      const track = carousel.el;
      if (!mobileMq.matches) {
        carousel.max = 0;
        track.style.transform = '';
        return;
      }
      carousel.max = Math.max(0, track.scrollWidth - window.innerWidth);
    });
  }

  function updateCarousels(pMoods, pVoices) {
    carousels.forEach((carousel) => {
      if (!mobileMq.matches) {
        if (carousel.el.style.transform) carousel.el.style.transform = '';
        return;
      }
      const start = carousel.name === 'moods' ? 0.1 : 0.08;
      const end = carousel.name === 'moods' ? 0.7 : 0.58;
      const t = smoothstep(start, end, carousel.name === 'moods' ? pMoods : pVoices);
      const x = -carousel.max * t;
      const value = x ? `translate3d(${x.toFixed(2)}px, 0, 0)` : 'translate3d(0, 0, 0)';
      if (carousel.el.style.transform !== value) carousel.el.style.transform = value;
    });
  }

  /* ------------------------------------------------------------------------
     Live counter
     ------------------------------------------------------------------------ */
  let liveCount = 38213;
  let liveRenderKey = '';
  function updateLive(pVoices) {
    if (!liveText) return;
    const key = pVoices > 0.68 ? 'one' : String(liveCount);
    if (key === liveRenderKey) return;
    liveRenderKey = key;
    if (pVoices > 0.68) {
      liveText.textContent = '此刻，1 个家庭正在守夜';
    } else {
      liveText.textContent = `此刻，${liveCount.toLocaleString('en-US')} 个家庭正在守夜`;
    }
  }
  window.setInterval(() => {
    if (liveCount < 38219) {
      liveCount += 1;
      liveRenderKey = '';
      updateLive(sceneP('voices'));
    }
  }, 9000);

  /* ------------------------------------------------------------------------
     Nightmare — state driven by scroll, small life driven by time
     ------------------------------------------------------------------------ */
  let nightProgress = 0;
  let nightRaf = 0;
  let nightLoopRunning = false;
  let finaleTriggered = false;
  let ended = false;
  let doorsOpened = false;
  let presenceFelt = false;
  const finaleTimers = [];
  const NIGHT_SCARE_AT = 0.92;

  function setSceneOpacity(p) {
    if (!nightScene) return;
    const fade = p <= 0.03 ? lerp(0.08, 1, smoothstep(0, 0.03, p)) : 1;
    nightScene.style.opacity = fade.toFixed(3);
  }

  function updateNightScroll(p) {
    if (!nightDoorLeaf || !nightEntity || !nightDark) return;

    const openT = smoothstep(0.29, 0.38, p);
    const doorScale = lerp(1, 0.075, smoothstep(0, 1, openT));
    nightDoorLeaf.setAttribute(
      'transform',
      `translate(708 0) scale(${doorScale.toFixed(4)} 1) translate(-708 0)`
    );
    if (nightFloorSpill) nightFloorSpill.setAttribute('opacity', (openT * 0.9).toFixed(3));
    if (nightDoorPool) nightDoorPool.setAttribute('opacity', (openT * 0.72).toFixed(3));
    if (nightDoorRim) nightDoorRim.setAttribute('opacity', (openT * 0.55).toFixed(3));

    const entityOpacity = smoothstep(0.39, 0.47, p);
    let entityScale;
    let entityY;
    if (p < 0.6) {
      entityScale = 0.62 + 0.06 * smoothstep(0.45, 0.6, p);
      entityY = 650;
    } else if (p < 0.72) {
      entityScale = 0.68 + 0.18 * smoothstep(0.6, 0.72, p);
      entityY = lerp(650, 670, smoothstep(0.6, 0.72, p));
    } else if (p < 0.8) {
      entityScale = 0.86 + 0.44 * smoothstep(0.72, 0.8, p);
      entityY = lerp(670, 760, smoothstep(0.72, 0.8, p));
    } else {
      entityScale = 1.3 + 0.25 * smoothstep(0.8, 0.84, p);
      entityY = lerp(760, 820, smoothstep(0.8, 0.84, p));
    }
    const sway = Math.sin(p * 110) * 1.4;
    nightEntity.setAttribute(
      'transform',
      `translate(${(800 + sway).toFixed(2)} ${entityY.toFixed(2)}) scale(${entityScale.toFixed(4)})`
    );
    nightEntity.style.opacity = entityOpacity.toFixed(3);

    const dark = smoothstep(0.79, 0.835, p);
    nightDark.style.opacity = dark.toFixed(3);

    setSceneOpacity(p);

    nightCaptions.forEach((caption) => {
      const start = parseFloat(caption.dataset.start) || 0;
      const end = parseFloat(caption.dataset.end) || 1;
      const visible = !finaleTriggered && p >= start && p < end;
      caption.classList.toggle('is-visible', visible);
    });

    if (nightZone) {
      const zone = p < 0.29 ? '客厅' : '走廊';
      if (nightZone.textContent !== zone) nightZone.textContent = zone;
    }
    if (nightSection) nightSection.classList.toggle('is-past', p > 0.79);

    if (nightHud) {
      const hudOpacity = p > 0.79 ? 0 : 1;
      if (nightHud.style.opacity !== String(hudOpacity)) nightHud.style.opacity = String(hudOpacity);
    }

  }

  function lampFactor(now, p) {
    if (p < 0.17) return 1;
    if (p < 0.36) {
      if (reducedMotion) return lerp(1, 0.6, smoothstep(0.17, 0.36, p));
      const t = now * 0.001;
      const gate = Math.sin(t * 12.7) * Math.sin(t * 6.9 + 1.1) + 0.3 * Math.sin(t * 27.3);
      let next = 1;
      if (gate > 0.5) next = 0.14 + 0.18 * Math.abs(Math.sin(t * 46));
      else if (gate > 0.16) next = 0.52 + 0.22 * Math.abs(Math.sin(t * 29));
      else next = 1;
      return lerp(1, next, smoothstep(0.17, 0.22, p));
    }
    return lerp(0.32, 0.08, smoothstep(0.36, 0.62, p));
  }

  function applyNightTime(now) {
    const p = nightProgress;
    const factor = lampFactor(now, p);
    if (nightLampGlow) nightLampGlow.style.opacity = factor.toFixed(3);
    if (nightLamp) nightLamp.style.filter = `brightness(${(0.52 + factor * 0.48).toFixed(3)})`;

    if (nightEntityHead) {
      if (p > 0.44) {
        const swayAmount = smoothstep(0.44, 0.6, p);
        const angle = reducedMotion ? 0 : Math.sin(now * 0.0011) * 2.4 * swayAmount;
        nightEntityHead.setAttribute('transform', `rotate(${angle.toFixed(2)} 0 -400)`);
      } else {
        nightEntityHead.removeAttribute('transform');
      }
    }

    if (nightScene) {
      const zoom = 1 + 0.075 * smoothstep(0, 0.8, p);
      const tension = reducedMotion ? 0 : smoothstep(0.62, 0.8, p);
      const dx = Math.sin(now * 0.007) * 2.4 * tension;
      const dy = Math.sin(now * 0.011 + 1.7) * 1.8 * tension;
      nightScene.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${zoom.toFixed(4)})`;
    }
  }

  function nightLoop(now) {
    nightLoopRunning = false;
    nightRaf = 0;
    if (phase !== 'night' || finaleTriggered) return;
    applyNightTime(now);
    nightLoopRunning = true;
    nightRaf = window.requestAnimationFrame(nightLoop);
  }

  function startNightLoop() {
    if (nightRaf) return;
    nightLoopRunning = true;
    nightRaf = window.requestAnimationFrame(nightLoop);
  }

  function stopNightLoop() {
    if (nightRaf) {
      window.cancelAnimationFrame(nightRaf);
      nightRaf = 0;
    }
    nightLoopRunning = false;
  }

  /* ------------------------------------------------------------------------
     Sound
     ------------------------------------------------------------------------ */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.ambientGain = null;
      this.windGain = null;
      this.enabled = false;
      this.mood = 0;
      this.noiseBuffer = null;
      this.heartTimer = null;
      this.nextHeartbeat = 0;
      this.distortion = null;
    }

    init() {
      if (this.ctx) return true;
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return false;

      const ctx = new AudioContextCtor();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 22;
      compressor.ratio.value = 8;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.25;
      master.connect(compressor);
      compressor.connect(ctx.destination);
      this.master = master;

      this.noiseBuffer = this.makeNoise(3.2);
      this.distortion = this.makeDistortion(22);

      const ambient = ctx.createGain();
      ambient.gain.value = 0.0;
      ambient.connect(master);
      this.ambientGain = ambient;

      // Low, slowly beating drone
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 190;
      droneFilter.Q.value = 0.6;
      droneFilter.connect(ambient);

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.26;
      droneGain.connect(droneFilter);

      [43.7, 55.1, 87.4].forEach((freq, index) => {
        const osc = ctx.createOscillator();
        osc.type = index === 2 ? 'triangle' : 'sine';
        osc.frequency.value = freq;
        const gain = ctx.createGain();
        gain.gain.value = index === 2 ? 0.2 : 0.5;
        osc.connect(gain);
        gain.connect(droneGain);
        osc.start();
      });

      // A thin, cold harmonic that only becomes obvious late at night
      const airOsc = ctx.createOscillator();
      airOsc.type = 'sine';
      airOsc.frequency.value = 164.7;
      const airGain = ctx.createGain();
      airGain.gain.value = 0.035;
      airOsc.connect(airGain);
      airGain.connect(ambient);
      airOsc.start();

      // Wind / room air
      const windSource = ctx.createBufferSource();
      windSource.buffer = this.noiseBuffer;
      windSource.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 380;
      windFilter.Q.value = 0.55;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.15;
      windSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ambient);
      windSource.start();
      this.windGain = windGain;

      // Slow breath on the wind
      const windLfo = ctx.createOscillator();
      windLfo.type = 'sine';
      windLfo.frequency.value = 0.085;
      const windLfoGain = ctx.createGain();
      windLfoGain.gain.value = 0.07;
      windLfo.connect(windLfoGain);
      windLfoGain.connect(windGain.gain);
      windLfo.start();

      return true;
    }

    makeNoise(seconds) {
      const ctx = this.ctx;
      const length = Math.floor(ctx.sampleRate * seconds);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2 + white * 0.12;
      }
      return buffer;
    }

    makeDistortion(amount) {
      const samples = 1024;
      const curve = new Float32Array(samples);
      const deg = Math.PI / 180;
      for (let i = 0; i < samples; i += 1) {
        const x = (i * 2) / samples - 1;
        curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
      }
      return curve;
    }

    setMaster(value, duration = 0.5) {
      if (!this.ctx || !this.master) return;
      const now = this.ctx.currentTime;
      const gain = this.master.gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(Math.max(0.0001, gain.value), now);
      gain.linearRampToValueAtTime(value, now + duration);
    }

    async enable() {
      if (!this.init()) return false;
      if (this.ctx.state === 'suspended') {
        try { await this.ctx.resume(); } catch (error) { /* browser blocked audio */ }
      }
      this.enabled = true;
      this.setMaster(0.82, 0.8);
      this.setMood(this.mood);
      this.startHeartTimer();
      return true;
    }

    disable() {
      if (!this.ctx) {
        this.enabled = false;
        return;
      }
      this.enabled = false;
      this.stopHeartTimer();
      this.setMaster(0.0001, 0.45);
    }

    silenceFast() {
      if (!this.ctx) {
        this.enabled = false;
        return;
      }
      this.enabled = false;
      this.stopHeartTimer();
      this.setMaster(0.0001, 0.08);
    }

    startHeartTimer() {
      if (this.heartTimer) return;
      this.nextHeartbeat = this.ctx ? this.ctx.currentTime : 0;
      this.heartTimer = window.setInterval(() => this.heartTick(), 160);
    }

    stopHeartTimer() {
      if (this.heartTimer) {
        window.clearInterval(this.heartTimer);
        this.heartTimer = null;
      }
    }

    setMood(value) {
      this.mood = clamp(value);
      if (!this.ctx || !this.enabled || !this.ambientGain) return;
      const target = this.phaseIsNight ? 0.14 + this.mood * 0.2 : 0.085 + this.mood * 0.05;
      this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.6);
      if (this.mood < 0.46) this.nextHeartbeat = this.ctx.currentTime;
    }

    heartTick() {
      if (!this.enabled || !this.ctx || this.mood < 0.46) return;
      const now = this.ctx.currentTime;
      if (now < this.nextHeartbeat) return;
      const lifted = clamp((this.mood - 0.46) / 0.54);
      const interval = lerp(1.12, 0.6, lifted);
      this.nextHeartbeat = now + interval;
      this.thump(now + 0.02, 54, 0.2, 0.15);
      this.thump(now + 0.2, 47, 0.12, 0.17);
    }

    thump(time, frequency, amplitude, duration) {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, time);
      osc.frequency.exponentialRampToValueAtTime(frequency * 0.58, time + duration);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(amplitude, time + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(time);
      osc.stop(time + duration + 0.05);

      // A small harmonic, so the beat still reads on small speakers.
      const head = this.ctx.createOscillator();
      const headGain = this.ctx.createGain();
      head.type = 'triangle';
      head.frequency.setValueAtTime(frequency * 2.08, time);
      head.frequency.exponentialRampToValueAtTime(frequency * 1.35, time + duration * 0.75);
      headGain.gain.setValueAtTime(0.0001, time);
      headGain.gain.exponentialRampToValueAtTime(amplitude * 0.26, time + 0.012);
      headGain.gain.exponentialRampToValueAtTime(0.0001, time + duration * 0.7);
      head.connect(headGain);
      headGain.connect(this.master);
      head.start(time);
      head.stop(time + duration);
    }

    creak(intensity = 1) {
      if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
      const ctx = this.ctx;
      const time = ctx.currentTime + 0.01;
      const source = ctx.createBufferSource();
      source.buffer = this.noiseBuffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 12;
      filter.frequency.setValueAtTime(620, time);
      filter.frequency.exponentialRampToValueAtTime(260, time + 1.1);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.045 * intensity, time + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.2);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start(time);
      source.stop(time + 1.3);
    }

    scream() {
      if (!this.ctx || !this.enabled) return;
      const ctx = this.ctx;
      const time = ctx.currentTime + 0.015;
      if (this.ambientGain) {
        this.ambientGain.gain.cancelScheduledValues(ctx.currentTime);
        this.ambientGain.gain.setTargetAtTime(0.03, ctx.currentTime, 0.2);
      }

      // low impact
      const boom = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(76, time);
      boom.frequency.exponentialRampToValueAtTime(27, time + 1.25);
      boomGain.gain.setValueAtTime(0.0001, time);
      boomGain.gain.exponentialRampToValueAtTime(0.8, time + 0.03);
      boomGain.gain.exponentialRampToValueAtTime(0.0001, time + 1.45);
      boom.connect(boomGain);
      boomGain.connect(this.master);
      boom.start(time);
      boom.stop(time + 1.55);

      // distorted noise shriek
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      noise.loop = true;
      const shaper = ctx.createWaveShaper();
      shaper.curve = this.distortion;
      shaper.oversample = '2x';
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 0.9;
      filter.frequency.setValueAtTime(2100, time);
      filter.frequency.exponentialRampToValueAtTime(230, time + 1.25);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, time);
      noiseGain.gain.exponentialRampToValueAtTime(0.72, time + 0.035);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 1.35);
      noise.connect(shaper);
      shaper.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.master);
      noise.start(time);
      noise.stop(time + 1.5);

      // falling two-tone shriek
      const shriekGain = ctx.createGain();
      shriekGain.gain.setValueAtTime(0.0001, time);
      shriekGain.gain.exponentialRampToValueAtTime(0.15, time + 0.035);
      shriekGain.gain.exponentialRampToValueAtTime(0.0001, time + 1.12);
      shriekGain.connect(this.master);

      [1180, 1540].forEach((frequency, index) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(frequency, time);
        osc.frequency.exponentialRampToValueAtTime(frequency * 0.31, time + 1.05);
        const gain = ctx.createGain();
        gain.gain.value = index === 0 ? 0.6 : 0.35;
        osc.connect(gain);
        gain.connect(shriekGain);
        osc.start(time);
        osc.stop(time + 1.2);
      });

      // room resonance
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(38, time);
      subGain.gain.setValueAtTime(0.0001, time);
      subGain.gain.exponentialRampToValueAtTime(0.3, time + 0.08);
      subGain.gain.exponentialRampToValueAtTime(0.0001, time + 1.6);
      sub.connect(subGain);
      subGain.connect(this.master);
      sub.start(time);
      sub.stop(time + 1.7);
    }

    aftermath() {
      if (!this.ctx) {
        this.enabled = false;
        return;
      }
      this.enabled = false;
      this.stopHeartTimer();
      this.setMaster(0.0001, 2.4);
      if (this.ambientGain) {
        this.ambientGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.ambientGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 1.2);
      }
    }
  }

  const sound = new SoundEngine();
  const soundButtons = $$('[data-sound-toggle]');

  function paintSoundButtons() {
    soundButtons.forEach((button) => {
      const isOn = sound.enabled;
      button.classList.toggle('is-on', isOn);
      button.setAttribute('aria-pressed', String(isOn));
      button.setAttribute('aria-label', isOn ? '关闭声音' : '开启声音');
      if (button.dataset.labelOn) {
        const label = $('.sound-label', button);
        if (label) label.textContent = isOn ? button.dataset.labelOn : button.dataset.labelOff;
      }
    });
  }

  function currentMood() {
    if (phase === 'night') return nightProgress;
    if (phase === 'reserve') return sceneP('reserve') * 0.25;
    return 0;
  }

  function applySoundMood() {
    sound.phaseIsNight = phase === 'night';
    sound.setMood(currentMood());
  }

  soundButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      if (!sound.enabled) {
        applySoundMood();
        const ok = await sound.enable();
        if (!ok) {
          paintSoundButtons();
          return;
        }
      } else {
        sound.disable();
      }
      paintSoundButtons();
    });
  });

  /* ------------------------------------------------------------------------
     Booking dialog
     ------------------------------------------------------------------------ */
  const closeBooking = () => {
    if (bookingModal && bookingModal.open) bookingModal.close();
  };

  $$('[data-open-booking]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!bookingModal) return;
      const corrupted = sceneP('reserve') > 0.4;
      bookingModal.classList.remove('show-success');
      bookingModal.classList.toggle('is-corrupt', corrupted);
      if (bookingForm) bookingForm.reset();
      if (!bookingModal.open) bookingModal.showModal();
    });
  });

  if (bookingModal) {
    const closeButton = $('#bookingClose');
    if (closeButton) closeButton.addEventListener('click', closeBooking);
    bookingModal.addEventListener('click', (event) => {
      if (event.target === bookingModal) closeBooking();
    });
    if (bookingForm) {
      bookingForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!bookingForm.checkValidity()) {
          bookingForm.reportValidity();
          return;
        }
        bookingModal.classList.add('show-success');
      });
    }
  }

  /* ------------------------------------------------------------------------
     Mobile menu
     ------------------------------------------------------------------------ */
  function openMenu() {
    if (!mobileMenu || !mobileMq.matches) return;
    mobileMenu.classList.add('is-open');
    mobileMenu.setAttribute('aria-hidden', 'false');
    if (menuOpen) menuOpen.setAttribute('aria-expanded', 'true');
    docEl.classList.add('menu-open');
    if (menuClose) window.setTimeout(() => menuClose.focus({ preventScroll: true }), 80);
  }

  function closeMenu(restoreFocus = true) {
    if (!mobileMenu || !mobileMenu.classList.contains('is-open')) return;
    mobileMenu.classList.remove('is-open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    if (menuOpen) menuOpen.setAttribute('aria-expanded', 'false');
    docEl.classList.remove('menu-open');
    if (restoreFocus && menuOpen) menuOpen.focus({ preventScroll: true });
  }

  if (menuOpen) menuOpen.addEventListener('click', openMenu);
  if (menuClose) menuClose.addEventListener('click', () => closeMenu(true));
  $$('[data-menu-close]', mobileMenu || document).forEach((link) => {
    link.addEventListener('click', () => closeMenu(false));
  });

  /* ------------------------------------------------------------------------
     Finale + ending
     ------------------------------------------------------------------------ */
  function scheduleFinale(callback, delay) {
    const id = window.setTimeout(callback, delay);
    finaleTimers.push(id);
    return id;
  }

  function clearFinaleTimers() {
    finaleTimers.splice(0).forEach((id) => window.clearTimeout(id));
  }

  function setPageInert(inert) {
    const targets = [document.querySelector('main'), header, chapterLinks.length ? $('.chapter-rail') : null, mobileMenu].filter(Boolean);
    targets.forEach((target) => {
      if (inert) target.setAttribute('inert', '');
      else target.removeAttribute('inert');
    });
  }

  function showEndCard() {
    ended = true;
    if (nightEnd) {
      nightEnd.classList.add('is-visible');
      nightEnd.setAttribute('aria-hidden', 'false');
    }
    updateHeaderAndMeta(sceneP('features'), sceneP('moods'), sceneP('voices'), sceneP('reserve'));
    if (replayButton) window.setTimeout(() => replayButton.focus({ preventScroll: true }), 400);
  }

  function finishFinale() {
    if (finale) {
      finale.classList.remove('is-active');
      finale.setAttribute('aria-hidden', 'true');
    }
    if (sound.enabled) {
      scheduleFinale(() => {
        sound.aftermath();
        paintSoundButtons();
      }, reducedMotion ? 900 : 1250);
    }
  }

  function triggerFinale() {
    if (finaleTriggered) return;
    finaleTriggered = true;
    stopNightLoop();
    clearFinaleTimers();
    docEl.classList.add('is-locked');
    setPageInert(true);
    body.classList.add('is-finale');
    if (finale) {
      finale.classList.add('is-active');
      finale.setAttribute('aria-hidden', 'false');
    }
    updateHeaderAndMeta(sceneP('features'), sceneP('moods'), sceneP('voices'), sceneP('reserve'));

    if (sound.enabled) {
      sound.setMood(1);
      sound.scream();
    }

    if (reducedMotion) {
      scheduleFinale(showEndCard, 900);
      scheduleFinale(finishFinale, 1300);
    } else {
      scheduleFinale(showEndCard, 2250);
      scheduleFinale(finishFinale, 2520);
    }
  }

  function replay() {
    clearFinaleTimers();
    if (sound.enabled) {
      sound.silenceFast();
      paintSoundButtons();
    }
    sound.setMood(0);
    finaleTriggered = false;
    ended = false;
    if (finale) {
      finale.classList.remove('is-active');
      finale.setAttribute('aria-hidden', 'true');
    }
    if (nightEnd) {
      nightEnd.classList.remove('is-visible');
      nightEnd.setAttribute('aria-hidden', 'true');
    }
    body.classList.remove('is-finale');
    docEl.classList.remove('is-locked');
    setPageInert(false);
    if (nightSection) nightSection.classList.remove('is-past');
    nightCaptions.forEach((caption) => caption.classList.remove('is-visible'));
    ended = false;
    finaleTriggered = false;

    const previousBehavior = docEl.style.scrollBehavior;
    docEl.style.scrollBehavior = 'auto';
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    window.requestAnimationFrame(() => {
      docEl.style.scrollBehavior = previousBehavior;
      update();
    });
    update();
  }

  if (replayButton) replayButton.addEventListener('click', replay);

  /* ------------------------------------------------------------------------
     Core scroll update
     ------------------------------------------------------------------------ */
  function update() {
    // progress of every scene
    scenes.forEach((scene) => {
      scene.p = computeProgress(scene.el, scene.mode);
    });

    nightProgress = sceneP('night');
    const pFeatures = sceneP('features');
    const pMoods = sceneP('moods');
    const pVoices = sceneP('voices');
    const pReserve = sceneP('reserve');

    // phase at roughly the middle of the reader's view, header theme at the very top
    const phaseSection = sectionAtViewportY(window.innerHeight * 0.36);
    const headerSection = sectionAtViewportY(44);
    if (phaseSection) phase = phaseSection.dataset.section || 'hero';
    const headerTheme = headerSection ? headerSection.dataset.theme || 'light' : 'light';

    const isIntruder = phase === 'voices' && pVoices > 0.7;
    const darkTheme = headerTheme === 'dark' || phase === 'night' || isIntruder;
    body.dataset.phase = phase;
    body.dataset.headerTheme = headerTheme;
    docEl.classList.toggle('is-dark-theme', darkTheme);
    if (themeMeta) themeMeta.setAttribute('content', darkTheme ? '#050504' : '#e8e2d7');
    if (header) {
      header.classList.toggle('is-dark', headerTheme === 'dark');
      header.classList.toggle('is-solid', headerTheme === 'light' && window.scrollY > 24);
    }
    body.classList.toggle('is-night', phase === 'night');
    body.classList.toggle('is-blackout', pReserve > 0.63 && phase !== 'night');
    body.classList.toggle('is-intruder', isIntruder);

    // regular text and visibility transitions
    swapItems.forEach((item) => {
      const sceneName = item.scene ? item.scene.dataset.scene : '';
      applySwap(item, sceneP(sceneName) >= item.at);
    });
    showItems.forEach((item) => {
      const sceneName = item.scene ? item.scene.dataset.scene : '';
      applyShow(item, sceneP(sceneName) >= item.at);
    });

    updateFeatures(pFeatures);
    updateCarousels(pMoods, pVoices);
    updateLive(pVoices);
    updateHeaderAndMeta(pFeatures, pMoods, pVoices, pReserve);

    if (reserveBlackout) {
      const black = smoothstep(0.62, 0.86, pReserve);
      reserveBlackout.style.opacity = black.toFixed(3);
    }

    // night section
    if (phase === 'night') {
      updateNightScroll(nightProgress);
      if (!finaleTriggered) startNightLoop();
      if (!doorsOpened && nightProgress >= 0.29 && sound.enabled) {
        doorsOpened = true;
        sound.creak(0.8);
      }
      if (nightProgress < 0.2) doorsOpened = false;

      if (!presenceFelt && nightProgress >= 0.44 && sound.enabled) {
        presenceFelt = true;
        if (sound.ctx) sound.thump(sound.ctx.currentTime + 0.06, 39, 0.18, 1.1);
      }
      if (nightProgress < 0.36) presenceFelt = false;

      if (nightProgress >= NIGHT_SCARE_AT && !finaleTriggered) {
        triggerFinale();
      }
    } else {
      stopNightLoop();
    }

    applySoundMood();
  }

  let ticking = false;
  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      ticking = false;
      update();
    });
  }

  /* ------------------------------------------------------------------------
     Reveals
     ------------------------------------------------------------------------ */
  function setupReveals() {
    const revealEls = $$('.reveal');
    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     Events
     ------------------------------------------------------------------------ */
  function onResize() {
    measureCarousels();
    if (!mobileMq.matches) closeMenu(false);
    requestUpdate();
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('load', () => {
    measureCarousels();
    requestUpdate();
  });

  if (prefersReducedMotion.addEventListener) {
    prefersReducedMotion.addEventListener('change', (event) => {
      reducedMotion = event.matches;
      requestUpdate();
    });
  }

  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (bookingModal && bookingModal.open) return;
    if (mobileMenu && mobileMenu.classList.contains('is-open')) {
      closeMenu(true);
      return;
    }
    if (ended) replay();
  });

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  function init() {
    measureCarousels();
    setupReveals();
    paintSoundButtons();
    update();

    // Keep this independent of requestAnimationFrame: a tab opened in the
    // background should still reveal its content the moment it is looked at.
    window.setTimeout(() => body.classList.add('is-ready'), 100);

    // First paint can happen before fonts settle; measure once more shortly after.
    window.setTimeout(() => {
      measureCarousels();
      update();
    }, 500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

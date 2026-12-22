// Sound for the site: the game's own effects and the forest lullaby, through Web Audio so taps never lag.
// Browsers only allow sound after a first tap or click, so the page starts silent; the first press starts
// the music softly. The choice (on or off) is remembered.
(function () {
  'use strict';
  var KEY = 'tmi-sound';
  var MUSIC_VOLUME = 0.32, SOUND_VOLUME = 0.85;
  var Ctx = window.AudioContext || window.webkitAudioContext;
  var base = new URL('../audio/', document.currentScript.src).href;
  var probe = document.createElement('audio');
  var ext = probe.canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'm4a';
  var SOUNDS = ['ui_tap', 'popup_open', 'popup_close', 'blanket_step', 'blanket_shrink', 'blanket_blocked', 'animal_done',
    'life_lost', 'out_of_lives', 'hint', 'win_goodnight', 'reward', 'error'];

  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function store(v) { try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) { /* this visit only */ } }

  var enabled = stored() !== 'off';
  var ctx = null, musicGain, soundGain, music = null, musicBuffer = null, buffers = {}, loading = {}, wantMusic = false, lastAt = {};

  function context() {
    if (!Ctx) return null;
    if (!ctx) {
      ctx = new Ctx();
      musicGain = ctx.createGain(); musicGain.gain.value = 0; musicGain.connect(ctx.destination);
      soundGain = ctx.createGain(); soundGain.gain.value = SOUND_VOLUME; soundGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function fetchBuffer(name) {
    if (buffers[name]) return Promise.resolve(buffers[name]);
    if (loading[name]) return loading[name];
    var c = context(); if (!c) return Promise.reject();
    loading[name] = fetch(base + name + '.' + ext).then(function (r) { return r.arrayBuffer(); })
      .then(function (data) { return new Promise(function (ok, no) { c.decodeAudioData(data, ok, no); }); })
      .then(function (b) { buffers[name] = b; return b; });
    return loading[name];
  }
  // Opened straight from the folder (file://), browsers block fetch: plain audio elements still work there.
  var local = location.protocol === 'file:';
  if (local) {
    var el = {};
    var musicEl = null;
    fetchBuffer = function () { return Promise.reject(); };
    play = function (name, rate) {
      if (!enabled) return;
      var a = new Audio(base + name + '.' + ext); a.volume = SOUND_VOLUME;
      if (rate) { a.playbackRate = rate; a.preservesPitch = false; }
      a.play().catch(function () {});
    };
    startMusic = function () {
      wantMusic = true;
      if (!enabled) return;
      if (!musicEl) { musicEl = new Audio(base + 'music_game_forest.' + ext); musicEl.loop = true; musicEl.volume = MUSIC_VOLUME; }
      musicEl.play().catch(function () {});
    };
    stopMusic = function () { if (musicEl) musicEl.pause(); };
  }
  function play(name, rate) {
    if (local) return;
    if (!enabled) return;
    var now = performance.now();
    if (lastAt[name] && now - lastAt[name] < 40) return;
    lastAt[name] = now;
    var c = context(); if (!c) return;
    fetchBuffer(name).then(function (b) {
      var src = c.createBufferSource(); src.buffer = b;
      if (rate) src.playbackRate.value = rate;
      src.connect(soundGain); src.start();
    }).catch(function () {});
  }
  function startMusic() {
    wantMusic = true;
    if (!enabled || music) return;
    var c = context(); if (!c) return;
    fetchBuffer('music_game_forest').then(function (b) {
      if (music || !enabled) return;
      music = c.createBufferSource(); music.buffer = b; music.loop = true; music.connect(musicGain); music.start();
      musicGain.gain.cancelScheduledValues(c.currentTime);
      musicGain.gain.setValueAtTime(0, c.currentTime);
      musicGain.gain.linearRampToValueAtTime(MUSIC_VOLUME, c.currentTime + 2.5);
    }).catch(function () {});
  }
  function stopMusic() {
    if (!music || !ctx) return;
    var m = music; music = null;
    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setValueAtTime(musicGain.gain.value, ctx.currentTime);
    musicGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
    setTimeout(function () { try { m.stop(); } catch (e) { /* already stopped */ } }, 450);
  }
  function setEnabled(on) {
    enabled = on; store(on); render();
    if (on) { play('ui_tap'); startMusic(); } else stopMusic();
  }
  function render() {
    document.querySelectorAll('[data-sound-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      b.classList.toggle('is-off', !enabled);
      var i = b.querySelector('i');
      if (i) i.className = 'ph-bold ' + (enabled ? 'ph-speaker-high' : 'ph-speaker-slash');
    });
  }

  // The first press anywhere starts the lullaby; every button and link gives the game's tap.
  document.addEventListener('pointerdown', function first() {
    document.removeEventListener('pointerdown', first, true);
    context(); SOUNDS.forEach(function (n) { fetchBuffer(n).catch(function () {}); });
    startMusic();
  }, true);
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-sound-toggle]');
    if (t) { e.preventDefault(); setEnabled(!enabled); return; }
    var b = e.target.closest('a, button, .chip-option, summary');
    if (b && !b.closest('[data-game] .g-actions') && !b.hasAttribute('data-act')) play('ui_tap');
  });
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (enabled) ctx.resume();
  });
  render();
  window.TMIAudio = { play: play, startMusic: startMusic, enabled: function () { return enabled; } };
})();

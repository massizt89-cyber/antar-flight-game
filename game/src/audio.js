// ANTAR — audio synth kecil (WebAudio, tanpa file): dengung mesin, lonceng antar, bunyi radio.
// Semua dibungkus try/catch; di selftest dimatikan total.
var AUDIO = { ctx: null, engineOsc: null, engineGain: null };

function audioInit() {
  try {
    if (!AUDIO.ctx) AUDIO.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (AUDIO.ctx.state === 'suspended') AUDIO.ctx.resume();
  } catch (e) { /* audio hanya hiasan */ }
}

function audioTone(freq, dur, type, vol) {
  if (!AUDIO.ctx || GAME.selftest) return;
  try {
    var o = AUDIO.ctx.createOscillator(), g = AUDIO.ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, AUDIO.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, AUDIO.ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, AUDIO.ctx.currentTime + dur);
    o.connect(g); g.connect(AUDIO.ctx.destination);
    o.start(); o.stop(AUDIO.ctx.currentTime + dur + 0.05);
  } catch (e) { /* abaikan */ }
}

function audioChime(stars) {
  // Lonceng antar: nada naik mengikuti bintang
  var notes = [523.25, 659.25, 783.99];
  for (var i = 0; i < stars; i++) {
    (function (n, delay) {
      setTimeout(function () { audioTone(n, 0.45, 'sine', 0.22); }, delay);
    })(notes[i], i * 120);
  }
}

function audioRing() { audioTone(880, 0.25, 'triangle', 0.15); }
function audioDrop() { audioTone(392, 0.4, 'sine', 0.2); }
function audioCrash() { audioTone(110, 0.7, 'sawtooth', 0.25); }

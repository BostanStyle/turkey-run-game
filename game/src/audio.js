// All sound is synthesised live with WebAudio: no audio files, no network.
// A gobble is a burst of quick descending blips; the rest are small
// envelopes over a sine or triangle wave. Nothing plays before the first
// user gesture, and M toggles mute.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(frequency, startAt, duration, type, volume, slideTo) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const when = audio.currentTime + startAt;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, when);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, when + duration);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(volume, when + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(when);
    oscillator.stop(when + duration + 0.05);
  }

  return {
    /** Call from the first gesture so later sounds are allowed to play. */
    unlock() {
      const audio = ensure();
      if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    jump() {
      tone(280, 0, 0.16, 'sine', 0.16, 620);
    },
    pickup() {
      tone(660, 0, 0.09, 'triangle', 0.14);
      tone(990, 0.08, 0.12, 'triangle', 0.14);
    },
    feather() {
      tone(660, 0, 0.09, 'triangle', 0.14);
      tone(880, 0.07, 0.09, 'triangle', 0.14);
      tone(1320, 0.14, 0.16, 'triangle', 0.14);
    },
    hit() {
      tone(160, 0, 0.22, 'sawtooth', 0.2, 60);
      tone(90, 0.02, 0.25, 'square', 0.14, 45);
    },
    milestone() {
      tone(520, 0, 0.1, 'triangle', 0.12);
      tone(780, 0.09, 0.14, 'triangle', 0.12);
    },
    gobble() {
      // Gobble-gobble: five quick descending blips.
      const notes = [420, 380, 340, 300, 260];
      notes.forEach((frequency, index) => {
        tone(frequency, index * 0.07, 0.07, 'square', 0.09, frequency * 0.85);
      });
    },
    caught() {
      tone(392, 0, 0.2, 'triangle', 0.16);
      tone(311, 0.18, 0.2, 'triangle', 0.16);
      tone(233, 0.36, 0.4, 'triangle', 0.16);
    },
    escaped() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((frequency, index) => {
        tone(frequency, index * 0.11, 0.22, 'triangle', 0.15);
      });
    },
  };
}

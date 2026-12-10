/**
 * Web Speech API wrapper with intelligent throttling, deduplication,
 * and user speech queue management.
 */

class SpeechCoach {
  constructor() {
    this.synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
    this.isEnabled = false; // User controls audio guidance
    this.lastSpokenText = '';
    this.lastSpokenTime = 0;
    this.minIntervalMs = 4500; // Throttle to prevent talking over itself
    this.selectedVoice = null;
    this.rate = 1.0;
    this.pitch = 1.05;

    if (this.synth) {
      this.initVoice();
      if (typeof window !== 'undefined') {
        window.speechSynthesis.onvoiceschanged = () => this.initVoice();
      }
    }
  }

  initVoice() {
    if (!this.synth) return;
    const voices = this.synth.getVoices();
    // Prefer natural sounding English voices (Google, Samantha, Karen, Natural, etc.)
    const preferred = voices.find(v => 
      v.lang.startsWith('en') && 
      (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Zira') || v.name.includes('Ava'))
    ) || voices.find(v => v.lang.startsWith('en')) || voices[0];

    this.selectedVoice = preferred || null;
  }

  setEnabled(enabled) {
    this.isEnabled = enabled;
    if (!enabled && this.synth) {
      this.synth.cancel();
    }
  }

  speak(text, options = {}) {
    if (!this.synth || !this.isEnabled || !text) return;

    const now = Date.now();
    const isPriority = options.priority === true;

    // Avoid repeating same sentence within short window
    if (!isPriority) {
      if (text === this.lastSpokenText && now - this.lastSpokenTime < 8000) {
        return;
      }
      if (now - this.lastSpokenTime < this.minIntervalMs) {
        return;
      }
    }

    if (this.synth.speaking) {
      if (isPriority) {
        this.synth.cancel();
      } else {
        return;
      }
    }

    const utterance = new SpeechSynthesisUtterance(text);
    if (this.selectedVoice) {
      utterance.voice = this.selectedVoice;
    }
    utterance.rate = options.rate || this.rate;
    utterance.pitch = options.pitch || this.pitch;
    utterance.volume = 0.85;

    utterance.onend = () => {
      this.lastSpokenTime = Date.now();
    };

    utterance.onerror = (e) => {
      console.warn('SpeechSynthesis error:', e);
    };

    this.lastSpokenText = text;
    this.lastSpokenTime = now;
    this.synth.speak(utterance);
  }

  stop() {
    if (this.synth) {
      this.synth.cancel();
    }
  }
}

export const speechCoach = new SpeechCoach();

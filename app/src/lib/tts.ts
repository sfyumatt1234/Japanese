// Browser-based Japanese TTS using the Web Speech API.
// No network / API key required — uses the built-in system voices.

let cachedJpVoice: SpeechSynthesisVoice | null = null;

export function isTTSSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function pickJapaneseVoice(): SpeechSynthesisVoice | null {
  if (!isTTSSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  // Prefer an explicit ja-JP voice
  const jp = voices.find((v) => v.lang?.toLowerCase().startsWith('ja'));
  if (jp) return jp;
  return null;
}

export function getJapaneseVoice(): SpeechSynthesisVoice | null {
  if (cachedJpVoice) return cachedJpVoice;
  cachedJpVoice = pickJapaneseVoice();
  return cachedJpVoice;
}

// Some browsers load voices asynchronously; invalidate the cache when they update.
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.addEventListener?.('voiceschanged', () => {
    cachedJpVoice = pickJapaneseVoice();
  });
}

export interface SpeakOptions {
  rate?: number; // 0.1 – 10 (default ~0.9 for learners)
  pitch?: number;
  volume?: number;
}

export function speakJapanese(text: string, opts: SpeakOptions = {}): boolean {
  if (!isTTSSupported() || !text) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ja-JP';
    utter.rate = opts.rate ?? 0.9;
    utter.pitch = opts.pitch ?? 1;
    utter.volume = opts.volume ?? 1;
    const voice = getJapaneseVoice();
    if (voice) utter.voice = voice;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (isTTSSupported()) window.speechSynthesis.cancel();
}

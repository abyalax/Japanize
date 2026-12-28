import { useEffect, useState } from 'react';

const LANG = 'ja-JP';

function japaneseVoice(): SpeechSynthesisVoice | undefined {
  return window.speechSynthesis?.getVoices().find((voice) => voice.lang.replace('_', '-') === LANG);
}

/** null bila perangkat tidak punya suara ja-JP: tombol dengar disembunyikan. */
export function useJapaneseSpeech(): ((text: string) => void) | null {
  const [voice, setVoice] = useState(japaneseVoice);

  // daftar suara di sebagian browser baru terisi setelah event voiceschanged
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const update = () => setVoice(japaneseVoice());
    update();
    synth.addEventListener('voiceschanged', update);
    return () => {
      synth.removeEventListener('voiceschanged', update);
      synth.cancel();
    };
  }, []);

  if (!voice) return null;
  return (text) => {
    const utterance = new SpeechSynthesisUtterance(text.replace(/[～~]/g, ''));
    utterance.voice = voice;
    utterance.lang = LANG;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };
}

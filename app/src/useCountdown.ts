import { useEffect, useRef, useState } from "react";

const secondsLeft = (endsAt: number) => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** Counts to a fixed end time, so it stays right when the phone was locked. */
export function useCountdown(endsAt: number, onEnd: () => void) {
  const [left, setLeft] = useState(() => secondsLeft(endsAt));
  const end = useRef(onEnd);
  end.current = onEnd;

  useEffect(() => {
    let over = false;
    const tick = () => {
      const now = secondsLeft(endsAt);
      setLeft(now);
      if (now === 0 && !over) {
        over = true;
        signal();
        end.current();
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endsAt]);

  return left;
}

/** A short beep, and a buzz on a phone. */
function signal() {
  navigator.vibrate?.(400);
  const audio = new AudioContext();
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  volume.gain.value = 0.15;
  tone.frequency.value = 660;
  tone.connect(volume).connect(audio.destination);
  tone.onended = () => void audio.close();
  tone.start();
  tone.stop(audio.currentTime + 0.25);
}

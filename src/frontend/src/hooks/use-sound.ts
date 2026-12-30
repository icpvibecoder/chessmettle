/**
 * `useSound` — tiny WebAudio cue player for board events. Synthesizes short
 * percussive tones so no audio assets are needed, and stays silent until the
 * user has interacted with the page (browser autoplay policy).
 */

import { useCallback, useRef } from "react";

export type SoundCue = "move" | "capture" | "check" | "gameover" | "select";

const CUES: Record<
  SoundCue,
  { frequency: number; duration: number; type: OscillatorType }
> = {
  move: { frequency: 320, duration: 0.07, type: "triangle" },
  capture: { frequency: 180, duration: 0.11, type: "square" },
  check: { frequency: 520, duration: 0.14, type: "sawtooth" },
  gameover: { frequency: 140, duration: 0.32, type: "triangle" },
  select: { frequency: 660, duration: 0.04, type: "sine" },
};

export function useSound(enabled: boolean) {
  const contextRef = useRef<AudioContext | null>(null);

  const play = useCallback(
    (cue: SoundCue) => {
      if (!enabled || typeof window === "undefined") return;
      try {
        const AudioCtor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtor) return;
        if (!contextRef.current) contextRef.current = new AudioCtor();
        const context = contextRef.current;
        if (context.state === "suspended") void context.resume();

        const spec = CUES[cue];
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = spec.type;
        oscillator.frequency.value = spec.frequency;
        gain.gain.setValueAtTime(0.0001, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(
          0.09,
          context.currentTime + 0.01,
        );
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          context.currentTime + spec.duration,
        );
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + spec.duration);
      } catch {
        // Audio is decorative; never let it break gameplay.
      }
    },
    [enabled],
  );

  return { play };
}

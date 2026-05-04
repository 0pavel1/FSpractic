import { createContext, useContext } from "react";

interface AudioContextType {
  isPlayerVisible: boolean;

  showPlayer: () => void;

  hidePlayer: () => void;

  isPlaying: boolean;

  currentTime: number;

  duration: number;

  volume: number;

  isMuted: boolean;

  play: () => void;

  pause: () => void;

  seek: (time: number) => void;

  setVolume: (volume: number) => void;

  toggleMute: () => void;

  setAudioSrc: (src: string) => void;

  resetPlayer: () => void;
}

export const AudioContext = createContext<AudioContextType | null>(null);

export const useAudio = () => {
  const context = useContext(AudioContext);

  if (!context) {
    throw new Error("useAudio must be used within an AudioProvider");
  }

  return context;
};

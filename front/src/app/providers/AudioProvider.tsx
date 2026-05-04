import React, { useRef, useState, useEffect, useCallback } from "react";
import { AudioContext } from "./AudioContext";

export const AudioProvider = ({ children }: { children: React.ReactNode }) => {
  const audioRef = useRef<HTMLAudioElement>(null);

  const [audioSrc, setAudioSrc] = useState<string>("/mock-audio.mp3");

  const [isPlayerVisible, setIsPlayerVisible] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);

  const [currentTime, setCurrentTime] = useState(0);

  const [duration, setDuration] = useState(0);

  const [volume, setVolumeState] = useState(1);

  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    // When the src changes, we need to load the new media

    audio.load();

    const setAudioData = () => {
      setDuration(audio.duration);

      setCurrentTime(audio.currentTime);
    };

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);

    const handlePlay = () => setIsPlaying(true);

    const handlePause = () => setIsPlaying(false);

    const handleVolumeChange = () => {
      setVolumeState(audio.volume);

      setIsMuted(audio.muted);
    };

    audio.addEventListener("loadedmetadata", setAudioData);

    audio.addEventListener("timeupdate", handleTimeUpdate);

    audio.addEventListener("play", handlePlay);

    audio.addEventListener("pause", handlePause);

    audio.addEventListener("volumechange", handleVolumeChange);

    // cleanup

    return () => {
      audio.removeEventListener("loadedmetadata", setAudioData);

      audio.removeEventListener("timeupdate", handleTimeUpdate);

      audio.removeEventListener("play", handlePlay);

      audio.removeEventListener("pause", handlePause);

      audio.removeEventListener("volumechange", handleVolumeChange);
    };
  }, [audioSrc]);

  const play = useCallback(() => {
    audioRef.current?.play();
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const seek = useCallback((time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  }, []);

  const setVolume = useCallback((vol: number) => {
    if (audioRef.current) {
      audioRef.current.volume = vol;
    }
  }, []);

  const toggleMute = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.muted = !audioRef.current.muted;
    }
  }, []);

  const showPlayer = useCallback(() => setIsPlayerVisible(true), []);

  const hidePlayer = useCallback(() => setIsPlayerVisible(false), []);

  const resetPlayer = useCallback(() => {
    pause();

    seek(0);
  }, [pause, seek]);

  const value = {
    isPlayerVisible,

    showPlayer,

    hidePlayer,

    isPlaying,

    currentTime,

    duration,

    volume,

    isMuted,

    play,

    pause,

    seek,

    setVolume,

    toggleMute,

    setAudioSrc,

    resetPlayer,
  };

  return (
    <AudioContext.Provider value={value}>
      <audio ref={audioRef} src={audioSrc} />

      {children}
    </AudioContext.Provider>
  );
};

import {
  Play,
  Pause,
  Volume2,
  Volume1,
  VolumeX,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { Button } from "./Button";
import { useAudio } from "@/app/providers";
import React, { useState, useEffect } from "react";
import { Slider } from "./Slider";

const formatTime = (seconds: number) => {
  const floorSeconds = Math.floor(seconds);
  const min = Math.floor(floorSeconds / 60)
    .toString()
    .padStart(2, "0");
  const sec = (floorSeconds % 60).toString().padStart(2, "0");
  return `${min}:${sec}`;
};

const VolumeControl = () => {
  const { volume, isMuted, setVolume, toggleMute } = useAudio();

  const VolumeIcon =
    isMuted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className="group relative flex items-center">
      <Button variant="ghost" size="icon" onClick={toggleMute}>
        <VolumeIcon className="h-5 w-5" />
      </Button>
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="bg-white/95 backdrop-blur-sm border border-stone-200 rounded-md shadow-lg p-2">
          <Slider
            defaultValue={[1]}
            value={[isMuted ? 0 : volume]}
            onValueChange={(value) => setVolume(value[0])}
            max={1}
            step={0.05}
            className="w-24"
          />
        </div>
      </div>{" "}
    </div>
  );
};

import { useSidebar } from "@/app/providers";
import { cn } from "../lib/utils";

const FullscreenControl = () => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  return (
    <Button variant="ghost" size="icon" onClick={toggleFullscreen}>
      {isFullscreen ? (
        <Minimize2 className="h-5 w-5" />
      ) : (
        <Maximize2 className="h-5 w-5" />
      )}
    </Button>
  );
};

export const AudioPlayer = () => {
  const {
    isPlayerVisible,
    isPlaying,
    currentTime,
    duration,
    play,
    pause,
    seek,
  } = useAudio();
  const { isCollapsed } = useSidebar();
  const timelineRef = React.useRef<HTMLDivElement>(null);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handlePlayPause = () => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current || duration === 0) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const seekTime = (clickX / width) * duration;
    seek(seekTime);
  };

  if (!isPlayerVisible) {
    return null;
  }

  return (
    <div
      className={cn(
        "fixed bottom-0 right-0 h-20 bg-stone-50/95 backdrop-blur-sm border-t border-stone-200 flex items-center px-6 z-40 left-0",
        isCollapsed ? "md:left-20" : "md:left-72",
      )}
    >
      <div className="flex items-center gap-4 w-full">
        {/* Play/Pause Controls */}
        <Button variant="ghost" size="icon" onClick={handlePlayPause}>
          {isPlaying ? (
            <Pause className="h-6 w-6" />
          ) : (
            <Play className="h-6 w-6" />
          )}
        </Button>

        {/* Timeline */}
        <div className="flex-1 flex items-center gap-3">
          <span className="text-xs font-mono text-stone-500 w-12 text-center">
            {formatTime(currentTime)}
          </span>
          <div
            ref={timelineRef}
            className="w-full bg-stone-300 h-1.5 rounded-full cursor-pointer group"
            onClick={handleSeek}
          >
            <div
              className="bg-accent h-1.5 rounded-full relative"
              style={{ width: `${progress}%` }}
            >
              <div className="absolute right-0 top-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-white border-2 border-accent opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
          <span className="text-xs font-mono text-stone-500 w-12 text-center">
            {formatTime(duration)}
          </span>
        </div>

        {/* Volume & Fullscreen */}
        <div className="flex items-center gap-2">
          <VolumeControl />
          <FullscreenControl />
        </div>
      </div>
    </div>
  );
};

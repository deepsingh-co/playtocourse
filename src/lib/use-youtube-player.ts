"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type YTPlayer = {
  loadVideoById(options: { videoId: string; startSeconds?: number }): void;
  cueVideoById(options: { videoId: string; startSeconds?: number }): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  destroy(): void;
};

type YTPlayerOptions = {
  width?: string | number;
  height?: string | number;
  videoId?: string;
  host?: string;
  playerVars?: Record<string, string | number>;
  events?: {
    onReady?: () => void;
    onStateChange?: (event: { data: number; target: YTPlayer }) => void;
    onError?: (event: { data: number }) => void;
  };
};

type YTNamespace = {
  Player: new (element: HTMLElement, options: YTPlayerOptions) => YTPlayer;
};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<void> | null = null;

/** Loads the YouTube IFrame Player API once per page. */
function loadYouTubeApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("YouTube API requires a browser"));
  if (window.YT?.Player) return Promise.resolve();
  if (!apiPromise) {
    apiPromise = new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error("YouTube API timed out")), 12_000);
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        window.clearTimeout(timeout);
        try {
          previous?.();
        } catch {
          // Ignore a stale callback from another script.
        }
        resolve();
      };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error("YouTube API failed to load"));
      };
      document.head.appendChild(script);
    });
  }
  return apiPromise;
}

const PLAYER_STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2, CUED: 5 } as const;

export type YouTubePlayerControls = {
  containerRef: React.RefObject<HTMLDivElement | null>;
  ready: boolean;
  playing: boolean;
  lessonEnded: boolean;
  playerError: string | null;
  load: (videoId: string, startSeconds: number) => void;
  seekAndPlay: (seconds: number) => void;
  getCurrentTime: () => number;
  togglePlay: () => void;
};

export type UseYouTubePlayerOptions = {
  /** The YouTube video played by this player (constant for a course). */
  videoId: string;
  /** Where the first lesson begins. Only read once, on mount. */
  initialStartSeconds: number;
  /** Absolute second at which the current lesson ends. */
  lessonEndSeconds: number;
  /** Optional exact second to open at on first load (e.g. from a saved note). */
  initialSeekSeconds?: number | null;
};

/**
 * Wraps the YouTube IFrame API with privacy-enhanced embeds (youtube-nocookie.com).
 * The player is created once; switching lessons calls loadVideoById.
 */
export function useYouTubePlayer({
  videoId,
  initialStartSeconds,
  lessonEndSeconds,
  initialSeekSeconds,
}: UseYouTubePlayerOptions): YouTubePlayerControls {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const pendingRef = useRef<{ videoId: string; startSeconds: number }>({
    videoId,
    startSeconds: Math.max(0, Math.floor(initialSeekSeconds ?? initialStartSeconds)),
  });
  const lessonEndRef = useRef(lessonEndSeconds);

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [lessonEnded, setLessonEnded] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);

  // Keep the polling loop pointed at the active lesson's end. The `load` action
  // resets `lessonEnded` when switching lessons.
  useEffect(() => {
    lessonEndRef.current = lessonEndSeconds;
  }, [lessonEndSeconds, videoId]);

  // Create the player once.
  useEffect(() => {
    let cancelled = false;
    let created: YTPlayer | null = null;
    const container = containerRef.current;
    if (!container) return;

    loadYouTubeApi()
      .then(() => {
        if (cancelled || !window.YT?.Player) return;
        const mount = document.createElement("div");
        mount.className = "h-full w-full";
        container.appendChild(mount);

        const startAt = pendingRef.current.startSeconds;
        created = new window.YT.Player(mount, {
          width: "100%",
          height: "100%",
          videoId: pendingRef.current.videoId,
          host: "https://www.youtube-nocookie.com",
          playerVars: {
            start: startAt,
            rel: 0,
            playsinline: 1,
            iv_load_policy: 3,
            modestbranding: 1,
          },
          events: {
            onReady: () => {
              if (cancelled || !created) return;
              playerRef.current = created;
              setReady(true);
              const pending = pendingRef.current;
              try {
                created.cueVideoById({ videoId: pending.videoId, startSeconds: pending.startSeconds });
              } catch {
                // Cueing is best-effort; pressing play still works from the current position.
              }
            },
            onStateChange: (event) => {
              if (cancelled) return;
              if (event.data === PLAYER_STATE.PLAYING) setPlaying(true);
              else if (event.data === PLAYER_STATE.PAUSED || event.data === PLAYER_STATE.CUED) setPlaying(false);
              else if (event.data === PLAYER_STATE.ENDED) {
                setPlaying(false);
                setLessonEnded(true);
              }
            },
            onError: () => {
              if (cancelled) return;
              setPlaying(false);
              setPlayerError(
                "This video couldn’t be played here. It may be private, restricted or blocked in your region. You can still read the notes and open it on YouTube.",
              );
            },
          },
        });
      })
      .catch(() => {
        if (cancelled) return;
        setPlayerError(
          "The YouTube player didn’t load. Check your connection or any content blockers, then refresh — or open the video on YouTube.",
        );
      });

    return () => {
      cancelled = true;
      playerRef.current = null;
      if (created) {
        try {
          created.destroy();
        } catch {
          // The iframe may already be gone.
        }
      }
      container.innerHTML = "";
    };
  }, []);

  // Track when playback reaches the end of the current lesson's slice.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (!player || typeof player.getCurrentTime !== "function") return;
      let state = -1;
      let time = 0;
      try {
        state = player.getPlayerState();
        time = player.getCurrentTime();
      } catch {
        return;
      }
      if (state !== PLAYER_STATE.PLAYING) return;
      const reachedEnd = time >= lessonEndRef.current - 1.5;
      setLessonEnded((previous) => (previous === reachedEnd ? previous : reachedEnd));
    }, 500);
    return () => window.clearInterval(timer);
  }, []);

  const load = useCallback((nextVideoId: string, startSeconds: number) => {
    const start = Math.max(0, Math.floor(startSeconds));
    pendingRef.current = { videoId: nextVideoId, startSeconds: start };
    setLessonEnded(false);
    setPlayerError(null);
    const player = playerRef.current;
    if (!player) return;
    try {
      player.loadVideoById({ videoId: nextVideoId, startSeconds: start });
    } catch {
      // If the iframe was torn down by the browser, the fallback link still works.
    }
  }, []);

  const seekAndPlay = useCallback((seconds: number) => {
    const player = playerRef.current;
    if (!player) return;
    try {
      player.seekTo(Math.max(0, seconds), true);
      player.playVideo();
    } catch {
      // ignore
    }
  }, []);

  const getCurrentTime = useCallback((): number => {
    const player = playerRef.current;
    if (!player) return 0;
    try {
      const value = player.getCurrentTime();
      return Number.isFinite(value) ? value : 0;
    } catch {
      return 0;
    }
  }, []);

  const togglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      if (player.getPlayerState() === PLAYER_STATE.PLAYING) player.pauseVideo();
      else player.playVideo();
    } catch {
      // ignore
    }
  }, []);

  return {
    containerRef,
    ready,
    playing,
    lessonEnded,
    playerError,
    load,
    seekAndPlay,
    getCurrentTime,
    togglePlay,
  };
}

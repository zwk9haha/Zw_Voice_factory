import { useCallback, useEffect, useRef } from "react";

export async function readPlaybackAudio(source: string, signal?: AbortSignal): Promise<Response> {
  const response = await fetch("/api/audio/playback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source }),
    signal,
  });
  if (!response.ok) throw new Error(`音频读取失败（${response.status}）`);
  return response;
}

interface PlaybackSource {
  audio: HTMLAudioElement;
  controller: AbortController;
  url?: string;
}

export function usePlaybackSource() {
  const activeSource = useRef<PlaybackSource | null>(null);

  const clearSource = useCallback(() => {
    const current = activeSource.current;
    activeSource.current = null;
    if (!current) return;
    current.controller.abort();
    if (current.url) {
      current.audio.pause();
      current.audio.removeAttribute("src");
      current.audio.load();
      URL.revokeObjectURL(current.url);
    }
  }, []);

  useEffect(() => clearSource, [clearSource]);

  async function loadSource(audio: HTMLAudioElement, source: string): Promise<boolean> {
    clearSource();
    const controller = new AbortController();
    const current: PlaybackSource = { audio, controller };
    activeSource.current = current;
    try {
      const response = await readPlaybackAudio(source, controller.signal);
      const blob = await response.blob();
      if (controller.signal.aborted) return false;
      current.url = URL.createObjectURL(blob);
      audio.src = current.url;
      return true;
    } catch (error) {
      if (controller.signal.aborted) return false;
      clearSource();
      throw error;
    }
  }

  return { loadSource, clearSource };
}

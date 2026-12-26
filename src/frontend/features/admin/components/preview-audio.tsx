"use client";

import { useEffect, useRef, useState } from "react";
import { clockLabel } from "@/frontend/features/student/format";
import type { StudentSection, StudentTestVersion } from "@/frontend/features/student/types";
import { AdminIcon } from "./admin-icons";
import { themeTransition } from "./admin-styles";
import { muted, textButton } from "./workspace-ui";

type Playback = { time: number; plays: number; ended: boolean };
const initial: Playback = { time: 0, plays: 0, ended: false };
const range = "h-5 cursor-pointer accent-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50";

export function PreviewAudio({ section, version }: {
  section?: StudentSection;
  version?: StudentTestVersion;
}) {
  // Keep playback limits per section and mode, without using a student's attempt or storage.
  const [tracks, setTracks] = useState<Record<string, Playback>>({});
  const [volume, setVolume] = useState(1);
  if (!section || !version) return null;
  if (!section.audio?.url) {
    return (
      <p role="status" className="shrink-0 bg-[var(--warning-surface)] px-4 py-2 text-[13px] text-[color:var(--warning)] sm:px-6">
        Section {section.order_no} chưa có âm thanh khả dụng. Kiểm tra tệp trong trình soạn.
      </p>
    );
  }

  const id = version.mode + ":" + section.id;
  return (
    <AudioTrack
      key={id}
      url={section.audio.url}
      title={section.title || "Section " + section.order_no}
      policy={version.settings}
      progress={tracks[id] ?? initial}
      update={(patch) => setTracks((current) => ({
        ...current,
        [id]: { ...(current[id] ?? initial), ...patch },
      }))}
      volume={volume}
      onVolume={setVolume}
    />
  );
}

function AudioTrack({ url, title, policy, progress, update, volume, onVolume }: {
  url: string;
  title: string;
  policy: StudentTestVersion["settings"];
  progress: Playback;
  update: (patch: Partial<Playback>) => void;
  volume: number;
  onVolume: (value: number) => void;
}) {
  const player = useRef<HTMLAudioElement>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const { time, plays, ended } = progress;
  const atLimit = policy.max_plays !== null && plays >= policy.max_plays;
  const replayBlocked = ended && (!policy.allow_replay || atLimit);
  const status = error ? "Lỗi phát" : !ready ? "Đang tải…" : playing ? "Đang phát" :
    replayBlocked ? "Hết lượt nghe" : ended ? "Đã nghe xong" : time ? "Tạm dừng" : "Sẵn sàng";
  const action = playing ? "Tạm dừng" : ended ? "Phát lại" : "Phát";

  useEffect(() => {
    const audio = player.current;
    return () => audio?.pause();
  }, []);

  async function togglePlayback() {
    const audio = player.current;
    if (!audio || !ready || replayBlocked) return;
    if (playing) {
      if (policy.allow_pause) audio.pause();
      return;
    }
    if (ended) audio.currentTime = 0;
    try {
      await audio.play();
      if (player.current !== audio) return;
      if (!plays || ended) update({ plays: plays + 1, ended: false });
      setError(null);
    } catch {
      setError("Chưa thể phát âm thanh. Hãy thử lại.");
    }
  }

  return (
    <section
      className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b border-solid border-[color:var(--border)] bg-[var(--surface)] px-4 py-2 md:px-6 md:py-3"
      aria-label="Nghe thử"
    >
      <audio
        ref={player}
        src={url}
        preload="auto"
        onLoadedMetadata={({ currentTarget: audio }) => {
          const length = Number.isFinite(audio.duration) ? audio.duration : 0;
          setDuration(length);
          audio.volume = volume;
          if (!ended && time > 0 && time < length) audio.currentTime = time;
        }}
        onCanPlay={() => setReady(true)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={({ currentTarget: audio }) => {
          if (ready && !ended) update({ time: audio.currentTime });
        }}
        onEnded={({ currentTarget: audio }) => {
          setPlaying(false);
          update({ ended: true, time: audio.currentTime });
        }}
        onError={() => {
          setPlaying(false);
          setReady(false);
          setError("Không tải được âm thanh. Kiểm tra tệp hoặc kết nối.");
        }}
      />
      <button
        type="button"
        aria-label={action + " âm thanh"}
        title={playing && !policy.allow_pause ? "Chế độ này không cho tạm dừng" : action}
        className={`grid size-10 shrink-0 place-items-center rounded-full bg-[var(--primary)] text-[color:var(--on-primary)] enabled:hover:bg-[var(--primary-hover)] ${themeTransition}`}
        disabled={!ready || replayBlocked || (playing && !policy.allow_pause)}
        onClick={() => void togglePlayback()}
      >
        <AdminIcon name={playing ? "pause" : ended ? "replay" : "play"} width="22" height="22" />
      </button>
      <div className="min-w-0 flex-1 max-md:basis-[calc(100%_-_56px)]">
        <div className="flex items-center justify-between gap-2">
          <strong className="min-w-0 truncate text-[13px] font-medium" title={title}>{title}</strong>
          <span role="status" className={`${muted} shrink-0`}>
            {status} · {plays}{policy.max_plays !== null && "/" + policy.max_plays} lượt
          </span>
        </div>
        <input
          className={`${range} block w-full`}
          type="range"
          aria-label="Vị trí phát âm thanh"
          aria-valuetext={clockLabel(time)}
          title={policy.allow_seek ? "Vị trí phát" : "Chế độ này không cho tua"}
          disabled={!ready || !policy.allow_seek || ended}
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(time, duration || 1)}
          onChange={(event) => {
            if (!player.current || !policy.allow_seek) return;
            player.current.currentTime = event.target.valueAsNumber;
            update({ time: event.target.valueAsNumber });
          }}
        />
      </div>
      <span className={`${muted} whitespace-nowrap tabular-nums max-md:ml-14`}>
        {clockLabel(time)} / {clockLabel(duration)}
      </span>
      <label className="ml-auto flex items-center gap-2 text-[color:var(--text-muted)]">
        <AdminIcon name="volume" width="18" height="18" />
        <input
          type="range" aria-label="Âm lượng" className={`${range} w-20`}
          min={0} max={1} step={0.05} value={volume}
          onChange={(event) => {
            const value = event.target.valueAsNumber;
            onVolume(value);
            if (player.current) player.current.volume = value;
          }}
        />
      </label>
      {error && (
        <div role="alert" className="flex w-full items-center gap-3 text-xs text-[color:var(--danger)]">
          {error}
          <button
            type="button"
            className={`${textButton} shrink-0`}
            onClick={() => {
              setReady(false);
              setError(null);
              player.current?.load();
            }}
          >
            Tải lại
          </button>
        </div>
      )}
    </section>
  );
}

"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent
} from "react";
import { FoundationThemeToggle } from "@/frontend/features/foundation/foundation-theme";


type ReadingLayout = "auto" | "horizontal" | "vertical";
type ResolvedLayout = Exclude<ReadingLayout, "auto">;

type ReadingSpacing = "compact" | "standard" | "relaxed";

type DisplayPreferences = {
  passageSize: number;
  questionSize: number;
  ratio: number;
  verticalRatio: number;
  layout: ReadingLayout;
  spacing: ReadingSpacing;
};

const DEFAULT_DISPLAY: DisplayPreferences = {
  passageSize: 17,
  questionSize: 15,
  ratio: 50,
  verticalRatio: 50,
  layout: "auto",
  spacing: "standard"
};

const STORAGE_KEY = "ielts:reading:display:v1";

function clamp(
  value: unknown,
  min: number,
  max: number,
  fallback: number
) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
}

function normalize(
  value: Partial<DisplayPreferences>
): DisplayPreferences {
  return {
    passageSize: clamp(value.passageSize, 14, 24, 17),
    questionSize: clamp(value.questionSize, 12, 22, 15),
    ratio: clamp(value.ratio, 30, 70, 50),
    verticalRatio: clamp(value.verticalRatio, 30, 70, 50),
    layout:
      value.layout === "horizontal" || value.layout === "vertical"
        ? value.layout
        : "auto",
    spacing:
      value.spacing === "compact" || value.spacing === "relaxed"
        ? value.spacing
        : "standard"
  };
}

export function useWorkspaceDisplay(adaptive = false) {
  const [autoLayout, setAutoLayout] =
    useState<ResolvedLayout>("horizontal");

  useEffect(() => {
    if (!adaptive) return;

    const media = window.matchMedia("(max-width: 599px), (max-width: 899px) and (orientation: portrait)");

    function sync() {
      setAutoLayout(media.matches ? "vertical" : "horizontal");
    }

    const frame = requestAnimationFrame(sync);
    media.addEventListener("change", sync);

    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener("change", sync);
    };
  }, [adaptive]);
  const [preferences, setPreferences] =
    useState<DisplayPreferences>(DEFAULT_DISPLAY);

  const latest = useRef(DEFAULT_DISPLAY);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (latest.current !== DEFAULT_DISPLAY) return;

      try {
        const stored = localStorage.getItem(STORAGE_KEY);

        if (!stored) return;

        const restored = normalize(JSON.parse(stored) ?? {});

        latest.current = restored;
        setPreferences(restored);
      } catch {
        // Display preferences must never block an attempt.
      }
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  function update(patch: Partial<DisplayPreferences>) {
    const next = normalize({
      ...latest.current,
      ...patch
    });

    if (
      next.passageSize === latest.current.passageSize &&
      next.questionSize === latest.current.questionSize &&
      next.ratio === latest.current.ratio &&
      next.verticalRatio === latest.current.verticalRatio &&
      next.layout === latest.current.layout &&
      next.spacing === latest.current.spacing
    ) {
      return;
    }

    latest.current = next;
    setPreferences(next);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Keep the current in-memory preferences.
    }
  }

  const spacing = {
    compact: {
      passageLine: 1.65,
      questionLine: 1.5,
      paragraphGap: 14,
      questionGap: 9
    },
    standard: {
      passageLine: 1.8,
      questionLine: 1.6,
      paragraphGap: 20,
      questionGap: 12
    },
    relaxed: {
      passageLine: 2,
      questionLine: 1.75,
      paragraphGap: 28,
      questionGap: 18
    }
  }[preferences.spacing];

  const layout: ResolvedLayout = !adaptive
    ? "horizontal"
    : preferences.layout === "auto"
      ? autoLayout
      : preferences.layout;

  const ratio = layout === "vertical"
    ? preferences.verticalRatio
    : preferences.ratio;

  function updateRatio(value: number) {
    update(layout === "vertical"
      ? { verticalRatio: value }
      : { ratio: value });
  }

  const style = {
    "--reading-line-height": spacing.passageLine,
    "--reading-question-line-height": spacing.questionLine,
    "--reading-paragraph-gap": `${spacing.paragraphGap}px`,
    "--reading-question-gap": `${spacing.questionGap}px`,
    "--passage-font-size": `${preferences.passageSize}px`,
    "--question-font-size": `${preferences.questionSize}px`,
    "--passage-width": `${ratio}fr`,
    "--questions-width": `${100 - ratio}fr`
  } as CSSProperties;

  return { preferences, update, style, layout, ratio, updateRatio };
}

export function WorkspaceSettings({
  preferences,
  onChange,
  adaptive = false,
  layout = "horizontal",
  showPassage = true,
  audio
}: {
  preferences: DisplayPreferences;
  onChange: (patch: Partial<DisplayPreferences>) => void;
  adaptive?: boolean;
  layout?: ResolvedLayout;
  showPassage?: boolean;
  audio?: {
    volume: number;
    onChange: (volume: number) => void;
  };
}) {
  const details = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function outside(event: globalThis.PointerEvent) {
      const element = details.current;

      if (
        element?.open &&
        event.target instanceof Node &&
        !element.contains(event.target)
      ) {
        element.open = false;
      }
    }

    function escape(event: KeyboardEvent) {
      const element = details.current;

      if (event.key === "Escape" && element?.open) {
        element.open = false;
        element.querySelector("summary")?.focus();
      }
    }

    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);

    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  return (
    <details ref={details} className="group/settings relative shrink-0 [@media(max-width:767px)]:static">
      <summary
        className="grid size-9 cursor-pointer list-none place-items-center rounded-[5px] text-[color:var(--text)] [&::-webkit-details-marker]:hidden hover:bg-[var(--surface-hover)] group-open/settings:bg-[var(--surface-hover)] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--primary)]"
        aria-label="Cài đặt hiển thị"
        title="Cài đặt hiển thị"
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
          <path d="M8 3v6M16 9v6M10 15v6" />
        </svg>
      </summary>

      <div className="absolute top-[calc(100%_+_10px)] right-0 z-30 grid content-start max-h-[min(70dvh,460px,calc(100dvh_-_72px))] overflow-y-auto overscroll-contain w-[min(300px,calc(100vw_-_24px))] gap-5 rounded-lg border border-solid border-[color:var(--control-border)] bg-[var(--surface)] p-[18px] text-[color:var(--text)] [@media(max-width:767px)]:top-[calc(100%_+_6px)] [@media(max-width:767px)]:right-3">
        <h2 className="text-[17px] font-semibold leading-[1.4]">Cài đặt hiển thị</h2>

        <div className="flex items-center justify-between gap-3 border-b border-solid border-[color:var(--border)] pb-3">
          <div>
            <div className="text-[13px] font-medium">Giao diện</div>
            <div className="text-xs text-[color:var(--text-muted)]">Light / Dark</div>
          </div>
          <FoundationThemeToggle />
        </div>

        {showPassage && adaptive && (
          <div className="grid gap-3 border-b border-solid border-[color:var(--border)] pb-4">
            <span className="text-[13px] font-medium">
              Bố cục làm bài
            </span>

            <div role="group" aria-label="Bố cục làm bài" className="grid gap-1">
              {([
                ["auto", "Tự động"],
                ["horizontal", "Trái – phải"],
                ["vertical", "Trên – dưới"]
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={preferences.layout === value}
                  onClick={() => onChange({ layout: value })}
                  className={[
                    "min-h-10 rounded-md px-3 text-left text-[13px]",
                    preferences.layout === value
                      ? "bg-[var(--secondary)] font-semibold text-[color:var(--on-secondary)]"
                      : "text-[color:var(--text)] hover:bg-[var(--surface-hover)]"
                  ].join(" ")}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className="grid gap-2">
              <span className="flex justify-between gap-2 text-[13px]">
                Tỷ lệ bài đọc / câu hỏi
                <strong className="tabular-nums">
                  {layout === "vertical"
                    ? preferences.verticalRatio
                    : preferences.ratio}
                  {" / "}
                  {100 - (layout === "vertical"
                    ? preferences.verticalRatio
                    : preferences.ratio)}
                </strong>
              </span>

              <input
                type="range"
                min={30}
                max={70}
                step={1}
                className="m-0 w-full cursor-pointer accent-[var(--primary)]"
                value={layout === "vertical"
                  ? preferences.verticalRatio
                  : preferences.ratio}
                onChange={(event) => onChange(
                  layout === "vertical"
                    ? { verticalRatio: Number(event.target.value) }
                    : { ratio: Number(event.target.value) }
                )}
              />
            </label>
          </div>
        )}

        {showPassage && (
        <label className="grid gap-[10px]">
          <span className="flex justify-between gap-3 text-[13px]">
            Cỡ chữ bài đọc
            <strong className="font-semibold tabular-nums">{preferences.passageSize}px</strong>
          </span>

          <input
            type="range" className="m-0 w-full cursor-pointer accent-[var(--primary)]"
            min={14}
            max={24}
            step={1}
            value={preferences.passageSize}
            onChange={(event) =>
              onChange({
                passageSize: Number(event.target.value)
              })
            }
          />
        </label>
        )}

        <label className="grid gap-[10px]">
          <span className="flex justify-between gap-3 text-[13px]">
            Cỡ chữ câu hỏi
            <strong className="font-semibold tabular-nums">{preferences.questionSize}px</strong>
          </span>

          <input
            type="range" className="m-0 w-full cursor-pointer accent-[var(--primary)]"
            min={12}
            max={22}
            step={1}
            value={preferences.questionSize}
            onChange={(event) =>
              onChange({
                questionSize: Number(event.target.value)
              })
            }
          />
        </label>

        <div className="grid gap-[10px]">
          <span className="text-[13px] font-medium">
            Khoảng cách văn bản
          </span>

          <div
            role="group"
            aria-label="Khoảng cách văn bản"
            className="grid grid-cols-3 gap-1 rounded-lg border border-solid border-[color:var(--border)] bg-[var(--background)] p-1"
          >
            {([
              ["compact", "Gọn"],
              ["standard", "Chuẩn"],
              ["relaxed", "Thoáng"]
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={preferences.spacing === value}
                onClick={() => onChange({ spacing: value })}
                className={[
                  "min-h-9 rounded-md px-2 text-xs font-medium",
                  preferences.spacing === value
                    ? "bg-[var(--secondary)] text-[color:var(--on-secondary)]"
                    : "text-[color:var(--text-muted)] hover:bg-[var(--surface-hover)]"
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {audio && (
          <div className="grid gap-3 border-t border-solid border-[color:var(--border)] pt-4">
            <span className="text-[13px] font-semibold">
              Âm thanh
            </span>

            <label className="grid gap-[10px]">
              <span className="flex justify-between gap-3 text-[13px]">
                Âm lượng
                <strong className="font-semibold tabular-nums">
                  {Math.round(audio.volume * 100)}%
                </strong>
              </span>

              <input
                type="range"
                aria-label="Âm lượng"
                min={0}
                max={1}
                step={0.05}
                value={audio.volume}
                className="m-0 w-full cursor-pointer accent-[var(--primary)]"
                onChange={(event) =>
                  audio.onChange(Number(event.target.value))
                }
              />
            </label>
          </div>
        )}

        <button
          type="button"
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-solid border-[color:var(--control-border)] bg-[var(--surface)] px-4 py-[10px] text-sm font-semibold leading-[1.5] text-[color:var(--text)] enabled:hover:border-[color:var(--brand-accent)] enabled:hover:bg-[var(--surface-hover)]"
          onClick={() => {
            if (!showPassage) {
              onChange({
                questionSize: DEFAULT_DISPLAY.questionSize,
                spacing: DEFAULT_DISPLAY.spacing
              });
            } else {
              onChange(adaptive ? DEFAULT_DISPLAY : {
                passageSize: DEFAULT_DISPLAY.passageSize,
                questionSize: DEFAULT_DISPLAY.questionSize,
                ratio: DEFAULT_DISPLAY.ratio,
                spacing: DEFAULT_DISPLAY.spacing
              });
            }

            audio?.onChange(1);
          }}
        >
          Khôi phục mặc định
        </button>
      </div>
    </details>
  );
}

export function PanelDivider({
  ratio,
  onChange,
  adaptive = false,
  layout = "horizontal"
}: {
  ratio: number;
  onChange: (ratio: number) => void;
  adaptive?: boolean;
  layout?: ResolvedLayout;
}) {
  const stacked = adaptive && layout === "vertical";
  function resize(event: PointerEvent<HTMLDivElement>) {
    const handle = event.currentTarget;
    const parent = handle.parentElement;

    if (!parent) return;

    const bounds = parent.getBoundingClientRect();
    const handleBounds = handle.getBoundingClientRect();
    const handleSize = stacked ? handleBounds.height : handleBounds.width;
    const available = (stacked ? bounds.height : bounds.width) - handleSize;

    if (available <= 0) return;

    const position = stacked
      ? event.clientY - bounds.top - handleSize / 2
      : event.clientX - bounds.left - handleSize / 2;

    onChange((position / available) * 100);
  }

  return (
    <div
      data-adaptive-divider={adaptive ? layout : undefined}
      className={[
        "group/divider relative grid touch-none select-none place-items-center bg-[var(--background)] hover:bg-[var(--secondary)] active:bg-[var(--secondary)] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[color:var(--primary)]",
        stacked
          ? "h-full w-full cursor-row-resize before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-[var(--border)] before:content-['']"
          : "h-full w-full cursor-col-resize before:absolute before:inset-y-0 before:left-1/2 before:w-px before:bg-[var(--border)] before:content-['']",
        adaptive ? "" : "[@media(max-width:767px)]:hidden"
      ].join(" ")}
      role="separator"
      tabIndex={0}
      aria-label={stacked
        ? "Điều chỉnh chiều cao bài đọc và câu hỏi"
        : "Điều chỉnh chiều rộng bài đọc và câu hỏi"}
      aria-orientation={stacked ? "horizontal" : "vertical"}
      aria-valuemin={30}
      aria-valuemax={70}
      aria-valuenow={ratio}
      aria-valuetext={`${ratio}% bài đọc, ${100 - ratio}% câu hỏi`}
      title="Kéo để đổi tỷ lệ; nhấp đúp để đặt lại"
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;

        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (
          event.currentTarget.hasPointerCapture(event.pointerId)
        ) {
          resize(event);
        }
      }}
      onDoubleClick={() => onChange(50)}
      onKeyDown={(event) => {
        const targets: Record<string, number> = {
          [stacked ? "ArrowUp" : "ArrowLeft"]: ratio - 2,
          [stacked ? "ArrowDown" : "ArrowRight"]: ratio + 2,
          Home: 30,
          End: 70
        };

        if (!(event.key in targets)) return;

        event.preventDefault();
        onChange(targets[event.key]);
      }}
    >
      <span aria-hidden="true" className={[
        "relative rounded-full bg-[var(--text-muted)] group-hover/divider:bg-[var(--primary)] group-active/divider:bg-[var(--primary)] group-focus-visible/divider:bg-[var(--primary)]",
        stacked ? "h-1 w-12" : "h-12 w-1"
      ].join(" ")} />
    </div>
  );
}

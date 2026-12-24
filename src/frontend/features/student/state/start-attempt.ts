import { studentApi, jsonBody } from "../api";
import { isFinished } from "../format";
import type { AttemptPayload } from "../types";

function waitForAudio(
  data: AttemptPayload,
  signal: AbortSignal,
): Promise<void> {
  if (data.test_version.type === "READING") {
    return Promise.resolve();
  }

  const sources = data.preload?.audio ?? [];

  if (!sources.length) {
    return Promise.reject(
      new Error("Audio chưa khả dụng cho bài này."),
    );
  }

  return new Promise<void>((resolve, reject) => {
    const players: HTMLAudioElement[] = [];
    let loaded = 0;
    let settled = false;

    const abort = () => {
      finish(new DOMException("Aborted", "AbortError"));
    };

    function finish(error?: Error) {
      if (settled) return;
      settled = true;

      window.clearTimeout(timeout);

      signal.removeEventListener("abort", abort);

      for (const player of players) {
        player.oncanplay = null;
        player.onerror = null;

        try {
          player.removeAttribute("src");
          player.load();
        } catch {}
      }

      if (error) reject(error);
      else resolve();
    }

    const timeout = window.setTimeout(() => {
      finish(
        new Error(
          "Không thể tải audio trong thời gian cho phép. Kiểm tra kết nối và thử lại.",
        ),
      );
    }, 30000);

    if (signal.aborted) {
      abort();
      return;
    }

    signal.addEventListener("abort", abort, { once: true });

    try {
      for (const source of sources) {
        if (settled) break;

        const player = new Audio();
        players.push(player);

        player.preload = "auto";

        player.oncanplay = () => {
          if (settled) return;

          player.oncanplay = null;
          loaded += 1;

          if (loaded === sources.length) {
            finish();
          }
        };

        player.onerror = () => {
          finish(
            new Error(
              "Không thể tải audio. Kiểm tra kết nối và thử lại.",
            ),
          );
        };

        player.src = source.url;
        player.load();
      }
    } catch (err) {
      finish(
        err instanceof Error
          ? err
          : new Error("Không thể kiểm tra audio."),
      );
    }
  });
}

export async function startStudentAttempt(
  attemptId: string,
  signal: AbortSignal,
): Promise<string> {
  const id = encodeURIComponent(attemptId);
  const url = "/student/attempts/" + id;

  const data = await studentApi<AttemptPayload>(
    "/api/attempts/" + id,
    { signal },
  );

  signal.throwIfAborted();

  if (isFinished(data.attempt.status)) {
    return url + "/result";
  }

  if (data.attempt.status === "IN_PROGRESS") {
    return url;
  }

  if (data.attempt.status !== "CREATED") {
    throw new Error("Bài làm không ở trạng thái có thể bắt đầu.");
  }

  await waitForAudio(data, signal);

  signal.throwIfAborted();

  const begun = await studentApi<AttemptPayload>(
    "/api/attempts/" + id + "/begin",
    {
      method: "POST",
      body: jsonBody({}),
      signal,
    },
  );

  signal.throwIfAborted();

  if (isFinished(begun.attempt.status)) {
    return url + "/result";
  }

  if (begun.attempt.status !== "IN_PROGRESS") {
    throw new Error("Chưa thể bắt đầu bài làm.");
  }

  return url + (
    data.test_version.type === "LISTENING" ? "?start=1" : ""
  );
}
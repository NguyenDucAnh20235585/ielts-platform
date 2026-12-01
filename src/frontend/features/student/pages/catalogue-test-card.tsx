import Link from "next/link";
import FoundationIcon from "@/frontend/features/foundation/foundation-icons";
import { AppIcon } from "@/frontend/components/ui/icons";
import { durationLabel, modeLabel } from "../format";
import type { TestSummary } from "../types";
import s from "./catalogue.module.css";

export function TestCard({ test }: { test: TestSummary }) {
  const listening = test.type === "LISTENING";
  return (
    <article className={s.testCard} aria-labelledby={`test-title-${test.id}`}>
      <div className={s.cardHeading}>
        <span className={s.cardIcon}>
          <FoundationIcon
            name={listening ? "headphones" : "book"}
            width="29"
            height="29"
            strokeWidth="1.3"
          />
        </span>
        <div className={s.cardLabels}>
          <span className={s.skillName}>
            {listening ? "Listening" : "Reading"}
          </span>
          <div className={s.modeBadges}>
            {test.active_attempt_id ? (
              <span className={`${s.badge} ${s.activeBadge}`}>Đang làm dở</span>
            ) : (
              test.modes.map((mode) => (
                <span
                  key={mode.mode}
                  className={`${s.badge} ${mode.mode === "PRACTICE" ? s.practiceBadge : ""}`}
                >
                  {modeLabel(mode.mode)}
                </span>
              ))
            )}
          </div>
        </div>
      </div>
      <h3
        id={`test-title-${test.id}`}
        className={s.cardTitle}
        title={test.title}
      >
        {test.title}
      </h3>
      <p className={s.cardDescription}>
        {test.description || "Chọn chế độ phù hợp để bắt đầu luyện tập."}
      </p>
      <div className={s.cardFacts}>
        <p className={s.questionCount}>
          <AppIcon name="questions" width="16" height="16" />
          <strong>{test.question_count}</strong> câu hỏi
        </p>
        <div className={s.modeList}>
          {test.modes.map((mode) => (
            <div key={mode.mode} className={s.modeRow}>
              <span className={s.modeDuration}>
                <AppIcon name="clock" width="14" height="14" />
                <span>
                  {modeLabel(mode.mode)}: {durationLabel(mode.duration_seconds)}
                </span>
              </span>
              {mode.attempts_remaining !== null && (
                <strong
                  className={`${s.remaining} ${mode.attempts_remaining === 0 ? s.noAttempts : ""}`}
                >
                  {mode.attempts_remaining} lượt còn lại
                </strong>
              )}
            </div>
          ))}
        </div>
      </div>
      <Link
        className={s.primaryButton}
        href={
          test.active_attempt_id
            ? "/student/attempts/" + test.active_attempt_id
            : "/student/tests/" + test.id
        }
        aria-label={`${test.active_attempt_id ? "Tiếp tục làm bài" : "Xem đề"} ${test.title}`}
      >
        {test.active_attempt_id ? "Tiếp tục làm bài" : "Xem đề"}
        <AppIcon
          name={test.active_attempt_id ? "play" : "arrow"}
          width="17"
          height="17"
        />
      </Link>
    </article>
  );
}

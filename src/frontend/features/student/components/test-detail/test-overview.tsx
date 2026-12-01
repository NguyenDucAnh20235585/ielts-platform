import FoundationIcon from "@/frontend/features/foundation/foundation-icons";
import { AppIcon } from "@/frontend/components/ui/icons";
import { dateLabel, durationLabel } from "../../format";
import type { ModeOption, TestDetail } from "../../types";
import s from "../../pages/test-detail.module.css";

export function TestOverview({
  test,
  mode,
}: {
  test: TestDetail;
  mode: ModeOption | undefined;
}) {
  return (
    <section className={s.hero} aria-labelledby="test-heading">
      <div className={s.heroMain}>
        <div className={s.heroHeading}>
          <span className={s.skillIcon}><FoundationIcon name={test.type === "READING" ? "book" : "headphones"} width="30" height="30" strokeWidth="1.3" /></span>
          <div className={s.skillDetails}>
            <span className={s.skillName}>{test.type === "READING" ? "Reading" : "Listening"}</span>
            <div className={s.tags}>
              <span className={s.badge}>{test.section_count} {test.type === "READING" ? "Passages" : "Sections"}</span>
              <span className={s.badge}>Phiên bản {test.latest_version.version_number}</span>
            </div>
          </div>
        </div>
        <h1 id="test-heading" className={s.title}>{test.title}</h1>
        <p className={s.description}>{test.description || "Lựa chọn chế độ phù hợp với nhu cầu luyện tập của bạn."}</p>
        <dl className={s.facts}>
          <div><dt>Thời lượng</dt><dd>{mode ? durationLabel(mode.duration_seconds) : "—"}</dd></div>
          <div><dt>Số câu</dt><dd>{test.question_count} câu hỏi</dd></div>
          <div><dt>Số phần</dt><dd>{test.section_count} phần</dd></div>
          <div><dt>Lượt còn lại</dt><dd className={mode?.attempts_remaining === 0 ? s.exhausted : undefined}>{mode?.attempts_remaining === null ? "Không giới hạn" : mode?.attempts_remaining ?? "—"}</dd></div>
        </dl>
      </div>
      <aside className={s.infoPanel} aria-labelledby="test-info-heading">
        <h2 id="test-info-heading"><AppIcon name="shield" width="19" height="19" />Thông tin đề</h2>
        <p>Kết quả được chấm sau khi bạn nộp bài. Quyền xem đáp án và lời giải phụ thuộc vào chế độ đã chọn.</p>
        <div className={s.published}><AppIcon name="history" width="16" height="16" /><span>Xuất bản: {dateLabel(test.latest_version.published_at).split(" · ")[0]}</span></div>
      </aside>
    </section>
  );
}

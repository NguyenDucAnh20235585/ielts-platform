import FoundationIcon from "@/frontend/features/foundation/foundation-icons";
import { AppIcon } from "@/frontend/components/ui/icons";
import { dateLabel, durationLabel } from "../../format";
import type { ModeOption, TestDetail } from "../../types";

export function TestOverview({
  test,
  mode,
}: {
  test: TestDetail;
  mode: ModeOption | undefined;
}) {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)_270px] items-start gap-[22px] p-[22px] border border-solid border-[color:var(--border)] rounded-[12px] bg-[var(--surface)] [@media(max-width:1100px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:600px)]:rounded-[14px] [@media(max-width:380px)]:p-[18px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]" aria-labelledby="test-heading">
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-[14px]">
          <span className="grid size-[42px] shrink-0 place-items-center border border-solid border-[color:var(--border)] rounded-[8px] bg-[var(--secondary)] text-[color:var(--on-secondary)] [@media(max-width:600px)]:size-[38px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]"><FoundationIcon name={test.type === "READING" ? "book" : "headphones"} width="30" height="30" strokeWidth="1.3" /></span>
          <div className="flex min-w-0 flex-col gap-[8px]">
            <span className="text-[color:var(--text)] [font-family:inherit] text-[16px] font-[600] tracking-[0px] leading-[1.2] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">{test.type === "READING" ? "Reading" : "Listening"}</span>
            <div className="flex flex-wrap gap-[6px]">
              <span className="inline-flex items-center px-[8px] py-[3px] border border-solid border-[color:var(--border)] rounded-[6px] bg-[var(--background)] text-[color:var(--text-muted)] text-[10px] font-[500] leading-[1.7] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">{test.section_count} {test.type === "READING" ? "Passages" : "Sections"}</span>
              <span className="inline-flex items-center px-[8px] py-[3px] border border-solid border-[color:var(--border)] rounded-[6px] bg-[var(--background)] text-[color:var(--text-muted)] text-[10px] font-[500] leading-[1.7] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">Phiên bản {test.latest_version.version_number}</span>
            </div>
          </div>
        </div>
        <h1 id="test-heading" className="mt-[16px] mx-0 mb-[8px] text-[color:var(--text)] text-[clamp(24px,2.5vw,30px)] font-[700] tracking-[-0.7px] leading-[1.45] [overflow-wrap:anywhere] [@media(max-width:600px)_and_(width>380px)]:text-[25px] [@media(max-width:600px)]:tracking-[-0.5px] [@media(max-width:380px)]:text-[23px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">{test.title}</h1>
        <p className="m-0 text-[color:var(--text-muted)] text-[13px] leading-[1.9] [overflow-wrap:anywhere] whitespace-pre-line [@media(max-width:600px)]:text-[12px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">{test.description || "Lựa chọn chế độ phù hợp với nhu cầu luyện tập của bạn."}</p>
        <dl className="grid grid-cols-4 gap-[14px] mt-[18px] mx-0 mb-0 pt-[16px] border-t border-solid border-[color:var(--border)] [@media(max-width:600px)]:grid-cols-2 [@media(max-width:600px)]:gap-y-[18px] [@media(max-width:600px)]:gap-x-[14px] [&>div]:flex [&>div]:min-w-0 [&>div]:flex-col [&>div]:gap-[7px] [&_dt]:text-[color:var(--text-muted)] [&_dt]:text-[12px] [&_dt]:leading-[1.8] [&_dt]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
          <div><dt>Thời lượng</dt><dd className="m-0 text-[14px] font-[600] leading-[1.7] [overflow-wrap:anywhere] [@media(max-width:600px)]:text-[13px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] text-[color:var(--text)]">{mode ? durationLabel(mode.duration_seconds) : "—"}</dd></div>
          <div><dt>Số câu</dt><dd className="m-0 text-[14px] font-[600] leading-[1.7] [overflow-wrap:anywhere] [@media(max-width:600px)]:text-[13px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] text-[color:var(--text)]">{test.question_count} câu hỏi</dd></div>
          <div><dt>Số phần</dt><dd className="m-0 text-[14px] font-[600] leading-[1.7] [overflow-wrap:anywhere] [@media(max-width:600px)]:text-[13px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] text-[color:var(--text)]">{test.section_count} phần</dd></div>
          <div><dt>Lượt còn lại</dt><dd className={["m-0 text-[14px] font-[600] leading-[1.7] [overflow-wrap:anywhere] [@media(max-width:600px)]:text-[13px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]", mode?.attempts_remaining === 0 ? "text-[color:var(--danger)]" : "text-[color:var(--text)]"].join(" ")}>{mode?.attempts_remaining === null ? "Không giới hạn" : mode?.attempts_remaining ?? "—"}</dd></div>
        </dl>
      </div>
      <aside className="min-w-0 p-[20px] border border-solid border-[color:var(--border)] rounded-[12px] bg-[var(--background)] [@media(max-width:1100px)]:p-[18px] [&>h2]:flex [&>h2]:items-center [&>h2]:gap-[8px] [&>h2]:m-0 [&>h2]:text-[color:var(--text)] [&>h2]:text-[13px] [&>h2]:font-[600] [&>h2]:leading-[1.8] [&>h2]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] [&>h2_svg]:shrink-0 [&>h2_svg]:text-[color:var(--primary)] [&>h2_svg]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] [&>p]:mt-[12px] [&>p]:mx-0 [&>p]:mb-[18px] [&>p]:text-[color:var(--text-muted)] [&>p]:text-[12px] [&>p]:leading-[1.9] [&>p]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]" aria-labelledby="test-info-heading">
        <h2 id="test-info-heading"><AppIcon name="shield" width="19" height="19" />Thông tin đề</h2>
        <p>Kết quả được chấm sau khi bạn nộp bài. Quyền xem đáp án và lời giải phụ thuộc vào chế độ đã chọn.</p>
        <div className="flex items-start gap-[7px] pt-[14px] border-t border-solid border-[color:var(--border)] text-[color:var(--text-muted)] text-[10px] leading-[1.8] [&_svg]:shrink-0 [&_svg]:mt-[2px] [&_svg]:text-[color:var(--primary)] [&_svg]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]"><AppIcon name="history" width="16" height="16" /><span>Xuất bản: {dateLabel(test.latest_version.published_at).split(" · ")[0]}</span></div>
      </aside>
    </section>
  );
}

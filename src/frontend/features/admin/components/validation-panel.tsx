"use client";

import { numberLabel, type ValidationReport, type ValidationIssue, type VersionEditor } from "../client-types";
import { AdminIcon } from "./admin-icons";
import { secondaryButton } from "./admin-styles";
import { muted, textButton } from "./workspace-ui";

const titles: Record<string, string> = {
  NO_SECTIONS: "Chưa có section",
  EMPTY_SECTION: "Section chưa có nhóm câu hỏi",
  EMPTY_GROUP: "Nhóm chưa có câu hỏi",
  MISSING_PASSAGE: "Chưa nhập nội dung passage",
  MISSING_AUDIO: "Chưa gắn tệp âm thanh",
  MISSING_OPTIONS: "Thiếu lựa chọn trả lời",
  DUPLICATE_OPTION_KEY: "Trùng mã lựa chọn",
  MISSING_ANSWER_KEY: "Chưa có đáp án",
  INVALID_ANSWER_KEY: "Đáp án chưa hợp lệ",
  MISSING_WORD_LIMIT: "Chưa đặt giới hạn từ",
  ANSWER_EXCEEDS_WORD_LIMIT: "Đáp án vượt giới hạn từ",
  MISSING_SELECT_COUNT: "Chưa đặt số đáp án cần chọn",
  NUMBERING_GAP: "Thiếu số câu trong thứ tự đề",
  NUMBERING_DUPLICATE: "Trùng số câu",
  NO_MODE_ENABLED: "Chưa bật chế độ làm bài",
  BAND_NOT_AVAILABLE: "Không có band score",
  GAP_TOKEN_MISMATCH: "Placeholder không khớp số câu",
  AUDIO_NOT_VERIFIED: "Audio chưa được xác minh trong storage",
};
const descriptions: Record<string, string> = {
  NO_SECTIONS: "Thêm ít nhất một section trước khi xuất bản.",
  EMPTY_SECTION: "Thêm nhóm câu hỏi cho section này.",
  EMPTY_GROUP: "Thêm ít nhất một câu hỏi cho nhóm này.",
  MISSING_PASSAGE: "Bổ sung nội dung bài đọc cho passage này trước khi xuất bản.",
  MISSING_AUDIO: "Kiểm tra đường dẫn tệp âm thanh.",
  MISSING_OPTIONS: "Bổ sung lựa chọn cho câu hỏi hoặc nhóm tương ứng.",
  DUPLICATE_OPTION_KEY: "Mỗi lựa chọn trong cùng danh sách cần một mã riêng.",
  MISSING_ANSWER_KEY: "Nhập đáp án để hệ thống có thể chấm câu hỏi.",
  INVALID_ANSWER_KEY: "Kiểm tra đáp án có thuộc danh sách lựa chọn và đúng số đáp án cần chọn hay không.",
  MISSING_WORD_LIMIT: "Đặt giới hạn từ ở nhóm hoặc trong quy tắc của câu.",
  ANSWER_EXCEEDS_WORD_LIMIT: "Sửa biến thể đáp án hoặc giới hạn từ đang áp dụng.",
  MISSING_SELECT_COUNT: "Câu nhiều đáp án cần số đáp án phải chọn từ 2 đến 5.",
  NUMBERING_GAP: "Kiểm tra số hiển thị bắt đầu và dải số của các câu.",
  NUMBERING_DUPLICATE: "Sửa số hiển thị để các câu không dùng chung số.",
  NO_MODE_ENABLED: "Bật Luyện tập hoặc Thi thử.",
  BAND_NOT_AVAILABLE: "Đề khác 40 điểm chỉ tính điểm thô.",
  GAP_TOKEN_MISMATCH: "Kiểm tra các token {{gap:...}} và số câu trong nhóm.",
  AUDIO_NOT_VERIFIED: "Nghe thử tệp trong phần xem trước.",
};

const actions: Record<string, string> = {
  NO_SECTIONS: "Thêm phần",
  EMPTY_SECTION: "Thêm nhóm",
  EMPTY_GROUP: "Thêm câu hỏi",
  NO_MODE_ENABLED: "Mở cấu hình",
  MISSING_ANSWER_KEY: "Nhập đáp án",
  INVALID_ANSWER_KEY: "Sửa đáp án",
  ANSWER_EXCEEDS_WORD_LIMIT: "Sửa đáp án",
  MISSING_WORD_LIMIT: "Mở quy tắc",
};

export function ValidationPanel({ report, version, busy, readOnly, onValidate, onLocate }: {
  report: ValidationReport | null;
  version: VersionEditor;
  busy: boolean;
  readOnly: boolean;
  onValidate: () => void;
  onLocate: (issue: ValidationIssue) => void;
}) {
  return (
    <section className="mx-auto grid max-w-[1040px] grid-cols-1 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Kiểm tra đề</h2>
          <p role="status" className={`mt-1 ${muted}`}>
            {busy ? "Đang kiểm tra…" : report
              ? `${report.errors.length} lỗi chặn xuất bản · ${report.warnings.length} cảnh báo`
              : "Kiểm tra nội dung và cấu hình đã lưu."}
          </p>
        </div>
        <button className={secondaryButton} type="button" disabled={busy} onClick={onValidate}>
          <AdminIcon name="replay" width="16" height="16" />{report ? "Kiểm tra lại" : "Kiểm tra"}
        </button>
      </div>
      {report?.valid && (
        <p className="flex items-center gap-2 font-medium text-[color:var(--primary)]">
          <AdminIcon name="check" />
          {readOnly ? "Nội dung hợp lệ." : "Đề đủ điều kiện xuất bản."}
        </p>
      )}
      {report && [
        { label: "Cần sửa", issues: report.errors, color: "text-[color:var(--danger)]" },
        { label: "Cảnh báo", issues: report.warnings, color: "text-[color:var(--warning)]" },
      ].map(({ label, issues, color }) => issues.length > 0 && (
        <section key={label}>
          <h3 className={`mb-3 text-base font-semibold ${color}`}>{label}</h3>
          <ul role="list" className="divide-y divide-[color:var(--border)] border-y border-solid border-[color:var(--border)]">
            {issues.map((issue, index) => {
              const section = version.sections.find((item) => item.id === issue.section_id);
              const group = section?.question_groups.find((item) => item.id === issue.group_id);
              const location = [
                section && `${version.test.type === "READING" ? "Passage" : "Section"} ${section.order_no}`,
                group && `Nhóm ${group.order_no}`,
                issue.numbers?.length && `Câu ${numberLabel(issue.numbers)}`,
              ].filter(Boolean).join(" · ");
              const canLocate = issue.section_id || issue.group_id || issue.question_id ||
                issue.code === "NO_MODE_ENABLED" || issue.code === "NO_SECTIONS";
              return (
                <li key={issue.code + index} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 py-3">
                  <div className="min-w-0 flex-[1_1_320px] [overflow-wrap:anywhere]">
                    {location && <p className={muted}>{location}</p>}
                    <h4 className="font-semibold">{titles[issue.code] ?? issue.code}</h4>
                    <p className="mt-1 text-[13px] text-[color:var(--text-muted)]">{descriptions[issue.code] ?? issue.message}</p>
                    {issue.code === "GAP_TOKEN_MISMATCH" && (
                      <details className="mt-1">
                        <summary className="cursor-pointer text-[13px] text-[color:var(--primary)]">Chi tiết đánh số</summary>
                        <p className={muted}>{issue.message}</p>
                      </details>
                    )}
                  </div>
                  {canLocate && (
                    <button className={textButton} type="button" disabled={busy} onClick={() => onLocate(issue)}>
                      {readOnly ? "Xem" : actions[issue.code] ?? "Mở nội dung"}
                      <AdminIcon name="arrow" width="16" height="16" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </section>
  );
}

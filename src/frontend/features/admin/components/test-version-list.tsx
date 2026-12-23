import Link from "next/link";
import {
  dateLabel, previewUrl, testStatusLabels, versionModesLabel, versionUrl,
  type TestDetail, type VersionBrief,
} from "../client-types";
import { AdminIcon } from "./admin-icons";
import { listDividers, listRow, primaryButton, secondaryButton, sectionHeading, textAction } from "./admin-styles";

export function TestVersionList({ detail }: { detail: TestDetail }) {
  const { test, versions } = detail;

  return (
    <section aria-labelledby="versions-heading" className="min-w-0">
      <h2 id="versions-heading" className={sectionHeading}>Phiên bản ({versions.length})</h2>
      {versions.length === 0 ? (
        <p className="mt-3 text-[color:var(--text-muted)]">Chưa có phiên bản.</p>
      ) : (
        <ul role="list" className={`mt-3 ${listDividers}`}>
          {versions.map((version) => (
            <VersionRow
              key={version.id}
              version={version}
              current={version.id === test.current_version?.id}
              editable={version.status === "DRAFT" && test.visibility !== "ARCHIVED"}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function VersionRow({ version, current, editable }: {
  version: VersionBrief;
  current: boolean;
  editable: boolean;
}) {
  const name = `Phiên bản ${version.version_number}`;
  const action = editable ? "Soạn nháp" : "Xem nội dung";

  return (
    <li className={`${listRow} lg:grid-cols-[minmax(0,1fr)_minmax(225px,0.75fr)_auto]`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="text-base font-semibold">{name}</h3>
          <span className={`inline-flex items-center gap-1 text-[13px] font-medium ${current ? "text-[color:var(--primary)]" : "text-[color:var(--text-muted)]"}`}>
            {current && <AdminIcon name="check" width="16" height="16" />}
            {current ? "Hiện hành" : testStatusLabels[version.status]}
          </span>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] leading-relaxed text-[color:var(--text-muted)]">
          <span>{versionModesLabel(version.modes)}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{version.attempt_count.toLocaleString("vi-VN")} lượt làm</span>
        </p>
      </div>

      <div className="grid gap-1 text-xs leading-relaxed text-[color:var(--text-muted)] tabular-nums">
        <span>Tạo <time dateTime={version.created_at}>{dateLabel(version.created_at)}</time></span>
        {version.published_at && (
          <span>Xuất bản <time dateTime={version.published_at}>{dateLabel(version.published_at)}</time></span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:justify-end lg:col-start-3 lg:row-span-1">
        <Link
          href={previewUrl(version.id)}
          aria-label={`Xem trước phiên bản ${version.version_number}`}
          className={`${textAction} px-1`}
        >
          <AdminIcon name="eye" width="17" height="17" />
          Xem trước
        </Link>
        <Link
          href={versionUrl(version.id)}
          aria-label={`${action} phiên bản ${version.version_number}`}
          className={`${editable ? primaryButton : secondaryButton} sm:min-w-[152px]`}
        >
          <AdminIcon name={editable ? "edit" : "book"} width="17" height="17" />
          {action}
        </Link>
      </div>
    </li>
  );
}

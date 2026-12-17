import { Fragment, type ReactNode } from "react";
import defaultStyles from "../student.module.css";
import workspaceStyles from "./markdown.workspace.module.css";

type GapRenderer = (number: number) => ReactNode;

function renderMarkdownInline(
  text: string,
  renderGap?: GapRenderer,
): ReactNode[] {
  function plain(value: string): ReactNode {
    if (!renderGap) {
      return value;
    }

    return value
      .split(/(\{\{gap:[1-9]\d*\}\})/g)
      .map((part, index) => {
        const match = part.match(
          /^\{\{gap:([1-9]\d*)\}\}$/,
        );

        return (
          <Fragment key={index}>
            {match
              ? renderGap(Number(match[1]))
              : part}
          </Fragment>
        );
      });
  }

  const parts = text.split(
    /(\*\*[^*]+\*\*|\*[^*]+\*|\x60[^\x60]+\x60|\[[^\]]+\]\([^\s)]+\))/g,
  );

  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**"))
      return (
        <strong key={i}>
          {plain(part.slice(2, -2))}
        </strong>
      );

    if (part.startsWith("*") && part.endsWith("*"))
      return (
        <em key={i}>
          {plain(part.slice(1, -1))}
        </em>
      );

    if (part.startsWith("\x60") && part.endsWith("\x60"))
      return <code key={i}>{part.slice(1, -1)}</code>;

    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);

    if (link && /^https?:\/\//i.test(link[2]))
      return (
        <a
          key={i}
          href={link[2]}
          target="_blank"
          rel="noopener noreferrer"
        >
          {link[1]}
        </a>
      );

    return (
      <Fragment key={i}>
        {plain(part)}
      </Fragment>
    );
  });
}

export function Markdown({
  text,
  passage = false,
  classNames = defaultStyles,
  workspace = false,
  preserveLines = false,
  renderGap,
}: {
  text: string | null;
  passage?: boolean;
  classNames?: Record<string, string>;
  workspace?: boolean;
  preserveLines?: boolean;
  renderGap?: GapRenderer;
}) {
  if (!text) return null;
  const s: Record<string, string> = workspace
    ? {
        ...workspaceStyles,

        passageText:
          workspaceStyles.passageText +
          " " +
          "text-[color:var(--text)] text-[length:var(--passage-font-size)] leading-[1.8] [overflow-wrap:anywhere] font-[400] [&_p]:mt-0 [&_p]:mx-0 [&_p]:mb-[24px] [[data-workspace-mode=reading]_&]:text-[length:var(--passage-font-size,17px)] [[data-workspace-mode=reading]_&]:leading-[var(--reading-line-height,1.8)] [[data-workspace-mode=reading]_&]:[&_p]:mb-[var(--reading-paragraph-gap,20px)] [&_strong]:font-[600] [&_h3]:my-[10px] [&_h3]:mx-0 [&_h3]:text-[17px] [&_h3]:font-[600] [&_h3]:leading-[1.5] [&_ul]:my-[10px] [&_ul]:mx-0 [&_ul]:pl-[22px] [&_ul]:list-disc [&_li]:mb-[5px] [&_code]:px-[5px] [&_code]:py-[2px] [&_code]:border [&_code]:border-solid [&_code]:border-[color:var(--border)] [&_code]:rounded-[4px] [&_code]:bg-[var(--surface-hover)] [&_code]:text-[color:var(--text)] [&_code]:text-[0.9em]",

        markdown:
          workspaceStyles.markdown +
          " " +
          "[font-size:inherit] [overflow-wrap:anywhere] [&_p]:mt-0 [&_p]:mx-0 [&_p]:mb-[10px] [&_p:last-child]:mb-0 [&_p]:leading-[inherit] [&_h3]:my-[10px] [&_h3]:mx-0 [&_h3]:text-[17px] [&_h3]:font-[600] [&_h3]:leading-[1.5] [&_ul]:my-[10px] [&_ul]:mx-0 [&_ul]:pl-[22px] [&_ul]:list-disc [&_li]:mb-[5px] [&_code]:px-[5px] [&_code]:py-[2px] [&_code]:border [&_code]:border-solid [&_code]:border-[color:var(--border)] [&_code]:rounded-[4px] [&_code]:bg-[var(--surface-hover)] [&_code]:text-[color:var(--text)] [&_code]:text-[0.9em]",

        contentTable:
          "w-full border-collapse [font-size:inherit] leading-[1.6] font-[400] [&_td]:px-[12px] [&_td]:py-[10px] [&_td]:border [&_td]:border-solid [&_td]:border-[color:var(--control-border)] [&_td]:text-[color:var(--text)] [&_td]:text-left [&_td]:align-top [&_td]:bg-[var(--surface)] [&_th]:px-[12px] [&_th]:py-[10px] [&_th]:border [&_th]:border-solid [&_th]:border-[color:var(--control-border)] [&_th]:text-[color:var(--text)] [&_th]:text-left [&_th]:align-top [&_th]:bg-[var(--surface-hover)] [&_th]:font-[600]",

        passageParagraph:
          "flex items-start gap-[13px] [&>p]:min-w-0 [&>p]:flex-1",

        paragraphLetter:
          "grid w-[26px] h-[26px] shrink-0 place-items-center mt-[3px] rounded-[6px] bg-[var(--secondary)] text-[color:var(--on-secondary)] text-[13px] font-[600] leading-[1.5]",

        tableScroll: "w-full overflow-x-auto [margin-block:12px]",
      }
    : classNames;
  const inline = (value: string) =>
    renderMarkdownInline(value, renderGap);

  const blocks = text.replace(/\r\n/g, "\n").split(/\n\s*\n/);
  return (
    <div
      data-workspace-markdown={workspace ? "" : undefined}
      className={passage ? s.passageText : s.markdown}
    >
      {blocks.map((block, index) => {
        const lines = block.trim().split("\n");
        if (lines.length > 1 && /^\s*\|?\s*:?-{3,}/.test(lines[1])) {
          const rows = lines
            .filter((line, i) => i !== 1 && line.trim())
            .map((line) => line.replace(/^\s*\||\|\s*$/g, "").split("|"));
          return (
            <div className={s.tableScroll} key={index}>
              <table className={s.contentTable}>
                <thead>
                  <tr>
                    {rows[0].map((cell, i) => (
                      <th key={i}>{inline(cell.trim())}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(1).map((row, i) => (
                    <tr key={i}>
                      {row.map((cell, j) => (
                        <td key={j}>{inline(cell.trim())}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (lines.every((line) => /^\s*[-*]\s/.test(line)))
          return (
            <ul key={index}>
              {lines.map((line, i) => (
                <li key={i}>{inline(line.replace(/^\s*[-*]\s/, ""))}</li>
              ))}
            </ul>
          );
        if (/^#{1,4}\s/.test(block))
          return <h3 key={index}>{inline(block.replace(/^#{1,4}\s/, ""))}</h3>;
        const letter = passage && block.match(/^\*\*([A-Z])\*\*\s+([\s\S]*)$/);
        if (letter)
          return (
            <div key={index} className={s.passageParagraph}>
              <span className={s.paragraphLetter}>{letter[1]}</span>
              <p>{inline(letter[2].replace(/\n/g, " "))}</p>
            </div>
          );
        return (
          <p
            key={index}
            style={preserveLines ? { whiteSpace: "pre-line" } : undefined}
          >
            {inline(preserveLines ? block : block.replace(/\n/g, " "))}
          </p>
        );
      })}
    </div>
  );
}

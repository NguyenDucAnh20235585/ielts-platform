import type { ReactNode } from "react";
import { FoundationFooter } from "@/frontend/features/foundation/foundation-footer";
import { FoundationHeader } from "@/frontend/features/foundation/foundation-interactions";
import { FoundationTheme } from "@/frontend/features/foundation/foundation-theme";
import { foundationClasses } from "@/frontend/features/foundation/foundation-primitives";

export function AuthShell({ children, minimal = false }: { children: ReactNode; minimal?: boolean }) {
  return (
    <FoundationTheme>
      <a className={foundationClasses.skipLink} href="#noi-dung-tai-khoan">Chuyển đến nội dung chính</a>
      <FoundationHeader minimal={minimal} />
      <main
        id="noi-dung-tai-khoan"
        className={[
          "relative isolate grid flex-1 place-items-center overflow-clip px-[24px] py-[48px]",
          "[@media(max-width:600px)_and_(width>380px)]:[padding:32px_20px] [@media(max-width:380px)]:[padding:24px_16px]",
        ].join(" ")}
        tabIndex={-1}
      >
        <span className={`${foundationClasses.corner} ${foundationClasses.cornerTop}`} aria-hidden="true" />
        <span className={`${foundationClasses.corner} ${foundationClasses.cornerBottom}`} aria-hidden="true" />
        {children}
      </main>

      <FoundationFooter />
    </FoundationTheme>
  );
}

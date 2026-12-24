import { Be_Vietnam_Pro } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { accentLinkClassName } from "./auth-form";
import { AuthShell } from "./auth-shell";

const accountFont = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

type AuthScreenProps = {
  headingId: string;
  title: string;
  children: ReactNode;
  accountLink: { prompt?: string; href: string; label: string };
};

export function AuthScreen({ headingId, title, children, accountLink }: AuthScreenProps) {
  return (
    <AuthShell minimal>
      <section className={`${accountFont.className} w-full max-w-[400px]`} aria-labelledby={headingId}>
        <h1 id={headingId} className="m-0 text-center text-[clamp(28px,4vw,36px)] font-bold leading-tight">
          {title}
        </h1>
        <svg
          viewBox="0 0 240 16"
          className="mx-auto mt-1 mb-8 w-32 text-[color:var(--primary)] [@media(max-height:500px)]:mb-4"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M3 12C65 1 165 1 237 11" strokeWidth="2" />
          <path d="M22 14C84 5 162 5 215 12" strokeOpacity=".3" />
        </svg>
        {children}
        <p className="mt-6 mb-0 text-center text-sm leading-6 text-[color:var(--text-muted)]">
          {accountLink.prompt && `${accountLink.prompt} `}
          <Link href={accountLink.href} className={`${accentLinkClassName} inline-block py-1`}>
            {accountLink.label}
          </Link>
        </p>
      </section>
    </AuthShell>
  );
}

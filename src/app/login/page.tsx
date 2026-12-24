import { Be_Vietnam_Pro } from "next/font/google";
import Link from "next/link";
import { AuthShell } from "@/frontend/features/auth/components/auth-shell";
import { accentLinkClassName } from "@/frontend/features/auth/components/auth-form";
import { LoginForm } from "@/frontend/features/auth/components/login-form";

export const metadata = { title: "Đăng nhập | Ms Chau’s IELTS" };

const accountFont = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export default function Page() {
  return (
    <AuthShell minimal>
      <section className={`${accountFont.className} w-full max-w-[400px]`} aria-labelledby="login-heading">
        <h1 id="login-heading" className="m-0 text-center text-[clamp(28px,4vw,36px)] font-bold leading-tight">
          Đăng nhập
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
        <LoginForm />
        <p className="mt-6 mb-0 text-center text-sm leading-6 text-[color:var(--text-muted)]">
          Chưa có tài khoản?{" "}
          <Link href="/register" className={`${accentLinkClassName} inline-block py-1`}>Đăng ký</Link>
        </p>
      </section>
    </AuthShell>
  );
}

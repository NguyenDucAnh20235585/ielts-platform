import { AuthScreen } from "@/frontend/features/auth/components/auth-screen";
import { LoginForm } from "@/frontend/features/auth/components/login-form";

export const metadata = { title: "Đăng nhập | Ms Chau’s IELTS" };

export default function Page() {
  return (
    <AuthScreen
      headingId="login-heading"
      title="Đăng nhập"
      accountLink={{ prompt: "Chưa có tài khoản?", href: "/register", label: "Đăng ký" }}
    >
      <LoginForm />
    </AuthScreen>
  );
}

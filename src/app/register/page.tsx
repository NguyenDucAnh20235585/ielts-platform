import { AuthScreen } from "@/frontend/features/auth/components/auth-screen";
import { RegisterForm } from "@/frontend/features/auth/components/register-form";

export const metadata = { title: "Đăng ký | Ms Chau’s IELTS" };

export default function Page() {
  return (
    <AuthScreen
      headingId="register-heading"
      title="Đăng ký"
      accountLink={{ prompt: "Đã có tài khoản?", href: "/login", label: "Đăng nhập" }}
    >
      <RegisterForm />
    </AuthScreen>
  );
}

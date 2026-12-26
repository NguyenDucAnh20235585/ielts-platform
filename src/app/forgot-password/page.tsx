import { AuthScreen } from "@/frontend/features/auth/components/auth-screen";
import { ForgotPasswordForm } from "@/frontend/features/auth/components/forgot-password-form";

export const metadata = { title: "Khôi phục mật khẩu | Ms Chau’s IELTS" };

export default function Page() {
  return (
    <AuthScreen
      headingId="forgot-password-heading"
      title="Quên mật khẩu?"
      accountLink={{ href: "/login", label: "Quay lại đăng nhập" }}
    >
      <ForgotPasswordForm />
    </AuthScreen>
  );
}

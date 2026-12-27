import { AuthScreen } from "@/frontend/features/auth/components/auth-screen";
import { ResetPasswordForm } from "@/frontend/features/auth/components/reset-password-form";

export const metadata = { title: "Đặt mật khẩu mới | Ms Chau’s IELTS" };

export default function Page() {
  return (
    <AuthScreen headingId="reset-password-heading" title="Đặt mật khẩu mới">
      <ResetPasswordForm />
    </AuthScreen>
  );
}

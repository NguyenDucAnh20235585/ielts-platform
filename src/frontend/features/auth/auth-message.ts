const messages: Record<string, string> = {
  invalid_credentials: "Email hoặc mật khẩu chưa đúng.",
  email_not_confirmed: "Bạn cần xác nhận email trước khi đăng nhập.",
  user_already_exists: "Email này đã có tài khoản. Hãy đăng nhập.",
  same_password: "Mật khẩu mới phải khác mật khẩu hiện tại.",
  weak_password: "Mật khẩu chưa đủ mạnh. Hãy thử mật khẩu khác.",
  over_email_send_rate_limit: "Vui lòng chờ một chút trước khi yêu cầu gửi email lại.",
  otp_expired: "Liên kết đã hết hạn. Hãy yêu cầu một liên kết mới.",
};

export function authMessage(code: string | undefined) {
  return messages[code ?? ""] ?? "Chưa thể xử lý yêu cầu. Kiểm tra thông tin và thử lại.";
}

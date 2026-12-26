import { ReviewPage } from "@/frontend/features/student/pages/review-page";

export const metadata = {
  title: "Xem lại bài làm | Ms Chau’s IELTS"
};

export default async function Page({
  params
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  return <ReviewPage key={attemptId} attemptId={attemptId} />;
}

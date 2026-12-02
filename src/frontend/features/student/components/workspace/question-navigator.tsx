import { AppIcon } from "@/frontend/components/ui/icons";
import { answeredSlots } from "../../format";
import type { Answers, StudentSection, StudentQuestion } from "../../types";
import type { useAttempt } from "../../state/use-attempt";

type AttemptState = ReturnType<typeof useAttempt>;
import s from "../../pages/workspace.module.css";

export function QuestionNavigator({
  answered, data, sectionQuestions, attempt,
  activeQuestion, goTo, section, sections,
  listening, setNavigatorOpen
}: {
  answered: number;
  data: Pick<NonNullable<AttemptState["payload"]>, "test_version">;
  sectionQuestions: StudentQuestion[];
  attempt: Pick<AttemptState, "answers" | "flags">;
  activeQuestion: string | null;
  goTo: (target: StudentSection, question?: StudentQuestion) => void;
  section: StudentSection;
  sections: StudentSection[];
  listening: boolean;
  setNavigatorOpen: (open: boolean) => void;
}) {
  const NavigatorContainer = listening ? "footer" : "div";
  return <>
    <NavigatorContainer className={s.questionNavigator}>
      <div className={s.navigatorSummary}><strong>{answered}<span> / {data.test_version.question_count}</span></strong><span>Đã trả lời</span></div>
      <div className={s.navigatorCenter}>
        <div className={s.navigatorLegend}><span><i className={s.answeredDot} />Đã trả lời</span><span><i className={s.unansweredDot} />Chưa trả lời</span><span><AppIcon name="flag" width="12" height="12" />Xem lại</span><span><i className={s.currentDot} />Câu hiện tại</span></div>
        <nav className={`${s.navigatorNumbers} flex min-w-0 items-center overflow-x-auto`} aria-label="Điều hướng câu hỏi"><QuestionButtons questions={sectionQuestions} answers={attempt.answers} flags={attempt.flags}
        current={activeQuestion ?? sectionQuestions[0]?.id ?? null} onGo={(question) => goTo(section, question)} /></nav>
      </div>
      <button type="button" className={s.mobileNavigatorButton} onClick={() => setNavigatorOpen(true)}><AppIcon name="questions" width="18" height="18" />Bảng câu hỏi</button>
      <button type="button" className={s.nextSection} disabled={sections.indexOf(section) >= sections.length - 1} onClick={() => goTo(sections[sections.indexOf(section) + 1])}>{listening ? "Section" : "Passage"} kế tiếp<AppIcon name="arrow" width="16" height="16" /></button>
    </NavigatorContainer>
  </>;
}

export function QuestionButtons({ questions, answers, flags, current, onGo }: { questions: StudentQuestion[]; answers: Answers; flags: Record<string, boolean>; current: string | null; onGo: (question: StudentQuestion) => void }) {
  return <>{questions.flatMap((question) => question.numbers.map((number, index) => <button key={number} type="button" title={"Câu " + number + (flags[question.id] ? " — đánh dấu xem lại" : "")}
    aria-label={"Đến câu " + number + (index < answeredSlots(question, answers[question.id]) ? ", đã trả lời" : ", chưa trả lời") + (flags[question.id] ? ", đã đánh dấu" : "")} aria-current={current === question.id ? "step" : undefined}
    className={[s.numberButton, index < answeredSlots(question, answers[question.id]) ? s.numberAnswered : "", current === question.id ? s.numberCurrent : "", flags[question.id] ? s.numberFlagged : ""].join(" ")}
    onClick={() => onGo(question)}>{number}{flags[question.id] && <span className={s.flagIndicator}><AppIcon name="flag" width="10" height="10" /></span>}</button>))}</>;
}

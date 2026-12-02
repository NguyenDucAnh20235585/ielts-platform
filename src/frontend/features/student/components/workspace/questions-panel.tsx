import Image from "next/image";
import type { RefObject } from "react";
import { Markdown } from "../markdown";
import { QuestionCard } from "../question-card";
import type { StudentSection, StudentQuestion } from "../../types";
import type { useAttempt } from "../../state/use-attempt";

type AttemptState = ReturnType<typeof useAttempt>;
import s from "../../pages/workspace.module.css";

export function QuestionsPanel({
  questionsPane, section, listening, mobilePane,
  sectionMarks, sectionQuestions, activeQuestion,
  setActiveQuestion, attempt, disabled
}: {
  questionsPane: RefObject<HTMLDivElement | null>;
  section: StudentSection;
  listening: boolean;
  mobilePane: "passage" | "questions";
  sectionMarks: number;
  sectionQuestions: StudentQuestion[];
  activeQuestion: string | null;
  setActiveQuestion: (id: string) => void;
  attempt: Pick<AttemptState, "answers" | "flags" | "changeAnswer" | "toggleFlag">;
  disabled: boolean;
}) {
  return <>
    <div ref={questionsPane} className={[s.questionsPane, !listening && mobilePane !== "questions" ? s.hideMobilePane : ""].join(" ")} aria-label="Câu hỏi" role="region" tabIndex={0}>
        <div className={s.questionsHeading}><div><span className={s.eyebrow}>{listening ? "Section" : "Passage"} {section.order_no}</span><h2>Câu hỏi</h2></div><span className={s.questionCount}>{sectionMarks} câu</span></div>
        {listening && section.instruction && <div className={s.groupInstruction}><Markdown text={section.instruction} classNames={s} /></div>}
        {listening && section.content && <Markdown text={section.content} classNames={s} />}
        {section.question_groups.map((group) => <section className={listening ? "mb-[26px]" : "mb-5"} key={group.id} aria-label={"Nhóm câu " + group.questions.flatMap((q) => q.numbers).join(", ")}>
          <div className={s.groupInstruction}><Markdown text={group.instruction} classNames={s} />{group.content && <Markdown text={group.content} classNames={s} />}
            {group.options && group.questions.some((q) => q.type.startsWith("MATCHING_")) && <ul className={s.optionBank}>{group.options.map((option) => <li key={option.key}><strong>{option.key}</strong>{option.text}</li>)}</ul>}
          </div>
          {group.image && <Image className={s.questionImage} src={group.image.url} alt="Hình minh họa của nhóm câu hỏi"
            width={0} height={0} unoptimized loading="eager" style={{ width: "auto", height: "auto" }} />}
          {group.questions.map((question) => <QuestionCard key={question.id} question={question} value={attempt.answers[question.id]} classNames={s}
            flagged={Boolean(attempt.flags[question.id])} current={(activeQuestion ?? sectionQuestions[0]?.id) === question.id} disabled={disabled}
            onChange={(value) => attempt.changeAnswer(question.id, value)} onFlag={() => attempt.toggleFlag(question.id)} onFocus={() => setActiveQuestion(question.id)} />)}
        </section>)}
      </div>
  </>;
}

"""Unit tests for the pure helpers (no PDF needed)."""

from ielts_importer.audio import Pause, propose_cuts
from ielts_importer.extract import fit_word_limit
from ielts_importer.ielts_parse import detect_type, fix_ocr_digits
from ielts_importer.keys import KeyEntry, correct_answer, expand_optional, text_variants
from ielts_importer.plan import detect_markers, squash


def test_squash_keeps_letters_and_digits():
    assert squash("Part 1  Questions 1–10") == "PART1QUESTIONS110"


def test_markers_find_test_start_and_parts():
    m = detect_markers("Test 1\nLISTENING\nPART 1 Questions 1–10\nComplete the notes below.")
    assert (m.test_no, m.skill, m.part) == (1, "listening", 1)


def test_markers_find_reading_passage():
    m = detect_markers("READING\nREADING PASSAGE 2\nYou should spend about 20 minutes on Questions 14–26")
    assert m.passage_start and m.passage_no == 2


def test_ocr_digit_fixes_only_touch_headers():
    assert fix_ocr_digits("Questions l–5") == "Questions 1–5"
    assert fix_ocr_digits("Il was late") == "Il was late"


def test_detect_type_from_instructions():
    assert detect_type("Do the following statements agree with the information given? TRUE FALSE NOT GIVEN")[0] == "TRUE_FALSE_NOT_GIVEN"
    assert detect_type("Choose the correct letter, A, B or C.")[0] == "MCQ_SINGLE"
    assert detect_type("Choose TWO letters, A–E.")[0] == "MCQ_MULTI"
    assert detect_type("Complete the notes below. Write ONE WORD ONLY for each answer.")[0] == "NOTE_COMPLETION"


def test_key_variants():
    assert expand_optional("(the) harbour") == ["the harbour", "harbour"]
    assert text_variants("35 / thirty five") == ["35", "thirty five"]


def test_correct_answer_shapes():
    assert correct_answer(KeyEntry((3,), "NOT GIVEN", [], 1), "CHOICE") == {"choice": "NOT_GIVEN"}
    assert correct_answer(KeyEntry((21, 22), "IN EITHER ORDER", ["E", "A"], 1), "MULTI_CHOICE") == {"choices": ["A", "E"]}
    assert correct_answer(KeyEntry((4,), "shed", [], 1), "TEXT") == {"accepted": ["shed"]}


def test_word_limit_drops_long_variants():
    key, dropped = fit_word_limit(["35", "thirty five"], {"max_words": 1, "allow_number": True})
    assert key == {"accepted": ["35"]} and dropped == ["thirty five"]


def test_audio_cuts_prefer_paired_pauses():
    # Each part ends with a long pause followed shortly by the next part's reading-time pause.
    found = [Pause(200, 230, 30), Pause(400, 430, 30), Pause(445, 475, 30), Pause(640, 670, 30),
             Pause(830, 860, 30), Pause(875, 905, 30), Pause(1270, 1300, 30), Pause(1315, 1365, 50)]
    result = propose_cuts(1750, found)
    assert result["cuts"] == [429.0, 859.0, 1299.0] and result["confident"]


def test_key_page_skill_ignores_words_inside_answers():
    text = "Listening and Reading answer keys\nLISTENING\nSection 1\n" + "\n".join(f"{n} reading room" for n in range(1, 11))
    m = detect_markers(text)
    assert m.keys_heading and m.key_skills == ["listening"] and m.key_lines == 10


def test_key_alternatives_inside_brackets():
    assert text_variants("(ship's) anchor/(an/the) anchor") == ["ship's anchor", "anchor", "an anchor", "the anchor"]
    assert text_variants("= tooth") == ["tooth"]  # OCR junk before the key


def test_picture_types_survive_missing_spaces():
    assert detect_type("Label themapbelow. Writethecorrectletter,A-J,nexttoQuestions15-20.")[:2] == ("MAP_PLAN_LABELLING", "CHOICE")
    assert detect_type("Label the diagram below. Write ONE WORD ONLY for each answer.")[0] == "DIAGRAM_LABEL_COMPLETION"
    assert detect_type("Which meaning do they give to each picture? ChooseSIXanswersfromthebox and write the correct letter")[0] == "MATCHING_FEATURES"

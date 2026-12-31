"""End to end on the original sample book: plan → extract → recheck."""

import copy

from ielts_importer.extract import recheck


def questions(doc):
    return [q for s in doc["sections"] for g in s["groups"] for q in g["questions"]]


def test_plan_finds_the_test_pages(sample):
    test = sample["plan"]["tests"][0]
    assert test["test_no"] == 1
    assert test["listening"]["parts"] == {"1": [2], "2": [3], "3": [4], "4": [5]}
    assert test["reading"]["passages"] == {"1": [6, 7]}
    assert test["listening"]["key_pages"] == [9] and test["reading"]["key_pages"] == [10]


def test_listening_structure_and_keys(sample):
    doc = sample["docs"]["listening"]
    assert len(doc["sections"]) == 4
    qs = questions(doc)
    assert [q["number"] for q in qs][:3] == [1, 2, 3]
    types = {q["number"]: q["type"] for q in qs}
    assert types[1] == "NOTE_COMPLETION" and types[11] == "MCQ_SINGLE" and types[15] == "MATCHING_FEATURES"
    assert types[21] == "MCQ_MULTI" and types[25] == "SENTENCE_COMPLETION" and types[31] == "NOTE_COMPLETION"
    keys = {q["number"]: q["answer_key"]["correct_answer"] for q in qs if q["answer_key"]}
    assert keys[2] == {"accepted": ["35"]}, "a number answer next to its entry number"
    assert keys[21] == {"choices": ["A", "E"]}
    assert keys[28] == {"accepted": ["ten", "10"]}
    assert len(keys) == len(qs)
    assert not [f for f in doc["flags"] if f["severity"] == "block"]


def test_reading_structure_and_keys(sample):
    doc = sample["docs"]["reading"]
    qs = questions(doc)
    assert [q["number"] for q in qs] == list(range(1, 14))
    assert qs[0]["type"] == "TRUE_FALSE_NOT_GIVEN" and qs[0]["answer_key"]["correct_answer"] == {"choice": "FALSE"}
    assert qs[4]["answer_key"]["correct_answer"] == {"choice": "NOT_GIVEN"}
    content = doc["sections"][0]["content"]
    assert content.startswith("## The lighthouse keepers") and content.count("\n\n") >= 3
    # The sample has one passage only, so the 40-question and 3-section checks must block it.
    assert {f["kind"] for f in doc["flags"] if f["severity"] == "block"} == {"numbering", "sections"}


def test_recheck_tracks_edits(sample):
    doc = copy.deepcopy(sample["docs"]["listening"])
    target = questions(doc)[3]
    target["answer_key"] = None
    blocked = recheck(doc)
    assert any(f["where"] == f"q{target['number']}.answer_key" and f["severity"] == "block" for f in blocked["flags"])
    target["answer_key"] = {"correct_answer": {"accepted": ["shed"]}, "grading_config": None, "explanation": None}
    assert not [f for f in recheck(blocked)["flags"] if f["severity"] == "block"]

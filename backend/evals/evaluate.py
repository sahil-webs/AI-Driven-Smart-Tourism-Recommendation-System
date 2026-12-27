"""Score the chatbot on evals/questions.json.

    python evals/evaluate.py             # search only, no API key needed
    python evals/evaluate.py --answers   # full answers, needs an API key in .env

hit@k: share of questions with a correct passage in the first k results.
MRR:   mean of 1/rank of the first correct passage (1.0 = always first).
"""

import argparse
import json
import sys
import time
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))

import knowledge  # noqa: E402

QUESTIONS = json.loads((Path(__file__).parent / "questions.json").read_text(encoding="utf-8"))


def score_search(rankings):
    ranks, misses = [], []
    for item in QUESTIONS["answerable"]:
        ids = [p["id"] for p in knowledge.search(item["question"], 10, rankings)]
        rank = next((i for i, found in enumerate(ids, 1) if found in item["passages"]), None)
        ranks.append(rank)
        if rank is None or rank > 5:
            misses.append((item["question"], ids[:3]))
    total = len(ranks)
    result = {f"hit@{k}": sum(r is not None and r <= k for r in ranks) / total for k in (1, 3, 5)}
    return {**result, "MRR": sum(1 / r for r in ranks if r) / total}, misses


def search_report():
    methods = {"keyword": (knowledge.keyword_ranking,)}
    if knowledge._embedder():
        methods["vector"] = (knowledge.vector_ranking,)
        methods["hybrid"] = (knowledge.keyword_ranking, knowledge.vector_ranking)
    print(f"{len(QUESTIONS['answerable'])} questions, {len(knowledge.load_passages())} passages")
    for name, rankings in methods.items():
        scores, misses = score_search(rankings)
        print(f"{name:8}", "  ".join(f"{k} {v:.2f}" for k, v in scores.items()))
    for question, found in misses:
        print(f"  not in the first 5: {question} -> {found}")


def answers_report(pause):
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).parents[2] / ".env")
    import chatbot

    def ask(question):
        for attempt in range(4):
            time.sleep(pause)  # stay inside the free-tier rate limit
            try:
                return chatbot.answer([{"role": "user", "content": question}], today=date.today())
            except chatbot.ChatError as error:
                if error.status != 429 or attempt == 3:
                    raise
                print("  rate limit reached, waiting a minute")
                time.sleep(60)

    correct = cited = declined = 0
    for item in QUESTIONS["answerable"]:
        reply = ask(item["question"])
        good = any(text in reply["reply"].lower() for text in item["answer_contains"])
        correct += good
        cited += bool(reply["sources"])
        if not good:
            print(f"  check by hand: {item['question']}\n    -> {reply['reply'][:200]}")
    for question in QUESTIONS["unanswerable"]:
        reply = ask(question)
        good = not reply["answered"]
        declined += good
        if not good:
            print(f"  should have declined: {question}\n    -> {reply['reply'][:200]}")
    total = len(QUESTIONS["answerable"])
    print(f"contains the expected fact: {correct}/{total}")
    print(f"cites at least one source:  {cited}/{total}")
    print(f"declines when it should:    {declined}/{len(QUESTIONS['unanswerable'])}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--answers", action="store_true")
    parser.add_argument("--pause", type=float, default=6, help="seconds between questions")
    options = parser.parse_args()
    search_report()
    if options.answers:
        answers_report(options.pause)

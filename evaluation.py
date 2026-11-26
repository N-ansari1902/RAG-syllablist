"""Evaluate the existing Playlist-RAG pipeline without changing chat.py.

Run from the Playlist-RAG project root:
    uv run python evaluation.py

This script intentionally creates its own Qdrant, embedding, and Groq clients.
It mirrors the settings and prompt in src/playlist_rag/chat.py so the existing
chat application remains untouched.
"""

import csv
import json
import os
from datetime import datetime
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from groq import Groq
from qdrant_client import QdrantClient
from ragas.embeddings import HuggingFaceEmbeddings
from ragas.llms import llm_factory
from ragas.metrics.collections import (
    AnswerRelevancy,
    ContextPrecision,
    ContextRecall,
    FactualCorrectness,
    Faithfulness,
)
from sentence_transformers import SentenceTransformer


PROJECT_ROOT = Path(__file__).resolve().parent
DATASET_PATH = PROJECT_ROOT / "data" / "evaluation_dataset.json"
RESULTS_DIR = PROJECT_ROOT / "evaluation_results"

COLLECTION_NAME = "syllablist"
EMBEDDING_MODEL_NAME = "all-MiniLM-L6-v2"
GROQ_MODEL_NAME = "openai/gpt-oss-120b"
TOP_K = 5

# Keep this prompt aligned with the system prompt in src/playlist_rag/chat.py.
SYSTEM_PROMPT = """
You are Syllablist, an intelligent AI teaching assistant for a video course playlist.

Your job is to answer the student's questions using the transcript excerpts retrieved from the course videos.

Rules:
1. Answer using ONLY the context provided with each question.
2. If the answer is not found in the context, say clearly: "I couldn't find this in the course videos."
3. You have full memory of this conversation — refer back to previous questions and answers when relevant.
4. Keep your answers clear, structured, and educational.
5. Mention the video title when referencing something specific from a video.
""".strip()

METRIC_NAMES = [
    "context_precision",
    "context_recall",
    "faithfulness",
    "answer_relevancy",
    "factual_correctness",
]


def load_dataset() -> list[dict[str, Any]]:
    """Load and validate the manually prepared evaluation questions."""
    if not DATASET_PATH.exists():
        raise FileNotFoundError(
            f"Evaluation dataset not found: {DATASET_PATH}\n"
            "Create data/evaluation_dataset.json before running evaluation."
        )

    with DATASET_PATH.open("r", encoding="utf-8") as file:
        dataset = json.load(file)

    if not isinstance(dataset, list) or not dataset:
        raise ValueError("The evaluation dataset must be a non-empty JSON list.")

    required_fields = {"question", "reference", "relevant_video_ids"}
    for index, item in enumerate(dataset, start=1):
        missing = required_fields - item.keys()
        if missing:
            raise ValueError(
                f"Dataset item {index} is missing fields: {', '.join(sorted(missing))}"
            )
        if not item["question"].strip() or not item["reference"].strip():
            raise ValueError(f"Dataset item {index} has an empty question/reference.")
        if not isinstance(item["relevant_video_ids"], list):
            raise ValueError(
                f"Dataset item {index}: relevant_video_ids must be a JSON list."
            )

    return dataset


def create_clients() -> tuple[QdrantClient, SentenceTransformer, Groq]:
    """Create clients using the same environment variables as the chatbot."""
    load_dotenv(PROJECT_ROOT / ".env")

    qdrant_url = os.getenv("QDRANT_URL")
    qdrant_api_key = os.getenv("QDRANT_API_KEY")
    groq_api_key = os.getenv("GROQ_API_KEY")

    if not qdrant_url:
        raise ValueError("QDRANT_URL is missing from your .env file.")
    if not qdrant_api_key:
        raise ValueError("QDRANT_API_KEY is missing from your .env file.")
    if not groq_api_key:
        raise ValueError("GROQ_API_KEY is missing from your .env file.")

    qdrant_client = QdrantClient(
        url=qdrant_url,
        api_key=qdrant_api_key,
        prefer_grpc=False,
        check_compatibility=False,
        timeout=120,
    )

    if not qdrant_client.collection_exists(COLLECTION_NAME):
        qdrant_client.close()
        raise ValueError(
            f"Qdrant collection '{COLLECTION_NAME}' does not exist. "
            "Set up and index your collection using your existing project steps."
        )

    print("Loading the existing Sentence Transformer model...")
    embedding_model = SentenceTransformer(EMBEDDING_MODEL_NAME)
    groq_client = Groq(api_key=groq_api_key)

    return qdrant_client, embedding_model, groq_client


def retrieve_chunks(
    question: str,
    qdrant_client: QdrantClient,
    embedding_model: SentenceTransformer,
) -> list[Any]:
    """Retrieve top-k chunks using the same embedding model and collection."""
    query_embedding = embedding_model.encode(question).tolist()

    response = qdrant_client.query_points(
        collection_name=COLLECTION_NAME,
        query=query_embedding,
        limit=TOP_K,
        with_payload=True,
    )
    return response.points


def prepare_context(results: list[Any]) -> tuple[list[str], list[str], list[str]]:
    """Build the same excerpt-style context used by the existing chatbot."""
    contexts: list[str] = []
    video_ids: list[str] = []
    chunk_ids: list[str] = []

    for index, result in enumerate(results, start=1):
        payload = result.payload or {}
        video_title = payload.get("video_title", "Unknown Video")
        start_sec = payload.get("start_sec", 0)
        offset_seconds = payload.get("offset_seconds", 0)
        chunk_text = payload.get("text", "")

        timestamp_seconds = int(offset_seconds + start_sec)
        timestamp = f"{timestamp_seconds // 60:02d}:{timestamp_seconds % 60:02d}"

        contexts.append(
            f"[Excerpt {index} | {video_title} @ {timestamp}]\n{chunk_text}"
        )
        if payload.get("video_id"):
            video_ids.append(str(payload["video_id"]))
        if payload.get("chunk_id"):
            chunk_ids.append(str(payload["chunk_id"]))

    return contexts, video_ids, chunk_ids


def generate_answer(
    question: str,
    contexts: list[str],
    groq_client: Groq,
) -> str:
    """Generate a non-streamed answer using the chatbot's existing prompt/model."""
    if not contexts:
        return "I couldn't find anything relevant in the course videos."

    context_text = "\n\n".join(contexts)
    user_message = (
        f"Context from course videos:\n\n{context_text}"
        f"\n\nQuestion: {question}"
    )

    completion = groq_client.chat.completions.create(
        model=GROQ_MODEL_NAME,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_message},
        ],
        temperature=0.2,
        stream=False,
    )

    answer = completion.choices[0].message.content
    return answer.strip() if answer else ""


def create_evaluation_metrics() -> dict[str, Any]:
    """Create Ragas evaluators using Groq and the existing local embedding model."""
    groq_api_key = os.getenv("GROQ_API_KEY")
    if not groq_api_key:
        raise ValueError("GROQ_API_KEY is missing from your .env file.")

    evaluator_client = Groq(api_key=groq_api_key)
    evaluator_llm = llm_factory(
        GROQ_MODEL_NAME,
        provider="groq",
        client=evaluator_client,
    )

    evaluator_embeddings = HuggingFaceEmbeddings(
        model=f"sentence-transformers/{EMBEDDING_MODEL_NAME}"
    )

    return {
        "context_precision": ContextPrecision(llm=evaluator_llm),
        "context_recall": ContextRecall(llm=evaluator_llm),
        "faithfulness": Faithfulness(llm=evaluator_llm),
        "answer_relevancy": AnswerRelevancy(
            llm=evaluator_llm,
            embeddings=evaluator_embeddings,
        ),
        "factual_correctness": FactualCorrectness(llm=evaluator_llm),
    }


def score_one_question(
    question: str,
    reference: str,
    answer: str,
    contexts: list[str],
    metrics: dict[str, Any],
) -> tuple[dict[str, float | None], dict[str, str]]:
    """Run the five Ragas metrics for one evaluation example."""
    scores: dict[str, float | None] = {name: None for name in METRIC_NAMES}
    errors: dict[str, str] = {}

    if not contexts:
        errors["ragas"] = "Skipped because Qdrant returned no contexts."
        return scores, errors

    metric_inputs = {
        "context_precision": {
            "user_input": question,
            "reference": reference,
            "retrieved_contexts": contexts,
        },
        "context_recall": {
            "user_input": question,
            "reference": reference,
            "retrieved_contexts": contexts,
        },
        "faithfulness": {
            "user_input": question,
            "response": answer,
            "retrieved_contexts": contexts,
        },
        # AnswerRelevancy uses only the question and generated response.
        # Unlike Faithfulness, it does not accept retrieved_contexts.
        "answer_relevancy": {
            "user_input": question,
            "response": answer,
        },
        "factual_correctness": {
            "response": answer,
            "reference": reference,
        },
    }

    for metric_name, metric in metrics.items():
        try:
            result = metric.score(**metric_inputs[metric_name])
            score_value = getattr(result, "value", result)
            scores[metric_name] = float(score_value)
        except Exception as error:  # Save other metrics even if one scorer fails.
            errors[metric_name] = f"{type(error).__name__}: {error}"
            print(f"  Warning: {metric_name} failed: {error}")

    return scores, errors


def calculate_source_video_hit(
    retrieved_video_ids: list[str], relevant_video_ids: list[str]
) -> float:
    """Return 1 if any expected source video appears in the top-k retrievals."""
    if not relevant_video_ids:
        return 0.0
    return float(bool(set(retrieved_video_ids) & set(relevant_video_ids)))


def save_results(results: list[dict[str, Any]]) -> tuple[Path, Path]:
    """Save detailed JSON and CSV reports without requiring extra dependencies."""
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    run_id = datetime.now().strftime("%Y%m%d_%H%M%S")

    json_path = RESULTS_DIR / f"evaluation_{run_id}.json"
    csv_path = RESULTS_DIR / f"evaluation_{run_id}.csv"

    summary: dict[str, float | None] = {}
    for metric_name in [*METRIC_NAMES, "source_video_hit_at_5"]:
        valid_scores = [
            row["scores"].get(metric_name)
            for row in results
            if row["scores"].get(metric_name) is not None
        ]
        summary[metric_name] = (
            sum(valid_scores) / len(valid_scores) if valid_scores else None
        )

    report = {
        "created_at": datetime.now().isoformat(timespec="seconds"),
        "ragas_version_range": ">=0.4.0,<0.5.0",
        "embedding_model": EMBEDDING_MODEL_NAME,
        "groq_model": GROQ_MODEL_NAME,
        "collection": COLLECTION_NAME,
        "top_k": TOP_K,
        "summary": summary,
        "results": results,
    }

    with json_path.open("w", encoding="utf-8") as file:
        json.dump(report, file, ensure_ascii=False, indent=4)

    csv_fields = [
        "question",
        "reference",
        "answer",
        "source_video_hit_at_5",
        *METRIC_NAMES,
    ]
    with csv_path.open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=csv_fields)
        writer.writeheader()
        for row in results:
            writer.writerow(
                {
                    "question": row["question"],
                    "reference": row["reference"],
                    "answer": row["answer"],
                    **row["scores"],
                }
            )

    return json_path, csv_path


def main() -> None:
    print("=" * 65)
    print("SYLLABLIST - RAG EVALUATION")
    print("=" * 65)
    print("Loading evaluation questions...")
    dataset = load_dataset()
    print(f"Loaded {len(dataset)} evaluation questions.\n")

    qdrant_client, embedding_model, groq_client = create_clients()

    try:
        print("Initializing Ragas evaluation metrics...")
        metrics = create_evaluation_metrics()
        print("Ragas metrics initialized.\n")

        all_results: list[dict[str, Any]] = []

        for index, item in enumerate(dataset, start=1):
            question = item["question"].strip()
            reference = item["reference"].strip()
            relevant_video_ids = [str(value) for value in item["relevant_video_ids"]]

            print(f"[{index}/{len(dataset)}] {question}")

            retrieved_chunks = retrieve_chunks(
                question,
                qdrant_client,
                embedding_model,
            )
            contexts, retrieved_video_ids, retrieved_chunk_ids = prepare_context(
                retrieved_chunks
            )
            answer = generate_answer(question, contexts, groq_client)

            print(f"  Retrieved chunks: {len(contexts)}")
            print(f"  Answer: {answer[:180]}{'...' if len(answer) > 180 else ''}")
            print("  Calculating Ragas scores...")

            scores, metric_errors = score_one_question(
                question=question,
                reference=reference,
                answer=answer,
                contexts=contexts,
                metrics=metrics,
            )
            scores["source_video_hit_at_5"] = calculate_source_video_hit(
                retrieved_video_ids,
                relevant_video_ids,
            )

            all_results.append(
                {
                    "question": question,
                    "reference": reference,
                    "answer": answer,
                    "relevant_video_ids": relevant_video_ids,
                    "retrieved_video_ids": retrieved_video_ids,
                    "retrieved_chunk_ids": retrieved_chunk_ids,
                    "retrieved_contexts": contexts,
                    "scores": scores,
                    "metric_errors": metric_errors,
                }
            )

            print("  Scores:")
            for metric_name, score in scores.items():
                display_score = "N/A" if score is None else f"{score:.4f}"
                print(f"    {metric_name}: {display_score}")
            print()

        json_path, csv_path = save_results(all_results)

        print("=" * 65)
        print("EVALUATION SUMMARY (AVERAGE SCORES)")
        print("=" * 65)
        for metric_name in [*METRIC_NAMES, "source_video_hit_at_5"]:
            valid_scores = [
                row["scores"].get(metric_name)
                for row in all_results
                if row["scores"].get(metric_name) is not None
            ]
            average = sum(valid_scores) / len(valid_scores) if valid_scores else None
            display_score = "N/A" if average is None else f"{average:.4f}"
            print(f"{metric_name:25s}: {display_score}")

        print("\nDetailed reports saved:")
        print(f"  JSON: {json_path.relative_to(PROJECT_ROOT)}")
        print(f"  CSV : {csv_path.relative_to(PROJECT_ROOT)}")
        print("=" * 65)

    finally:
        qdrant_client.close()
        print("\nQdrant connection closed.")


if __name__ == "__main__":
    main()

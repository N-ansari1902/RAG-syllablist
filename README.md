# Syllablist — Playlist RAG

Syllablist is a command-line, retrieval-augmented generation (RAG) teaching assistant for a video-based AI Engineering course playlist. It turns the playlist's spoken content into timestamped transcript chunks, indexes those chunks in Qdrant, and lets learners either search the transcripts semantically or ask questions in a conversational interface powered by Groq.

The repository includes the playlist manifest, English transcripts, and a pre-generated chunk index file. You can therefore build the vector index and start using the assistant without running transcription again, provided you configure Qdrant and Groq.

## Table of Contents

- [What it does](#what-it-does)
- [How it works](#how-it-works)
- [Technology stack](#technology-stack)
- [Repository structure](#repository-structure)
- [Requirements](#requirements)
- [Setup](#setup)
- [Quick start with the included data](#quick-start-with-the-included-data)
- [Rebuild the data pipeline](#rebuild-the-data-pipeline)
- [How retrieval and chat work](#how-retrieval-and-chat-work)
- [Configuration reference](#configuration-reference)
- [Important implementation notes](#important-implementation-notes)
- [Troubleshooting](#troubleshooting)

## What it does

### 1. Playlist-aware transcript dataset

- Uses a JSON manifest to associate each playlist video with its audio filename, YouTube video ID, title, playlist name, playlist position, URL, and timeline offset.
- Stores English transcripts as JSON, including timestamped speech segments.
- Includes 36 transcript files and a manifest containing 36 video entries.
- Includes 1,802 pre-generated transcript chunks in data/chunks/chunks.json.

### 2. Audio transcription

- Uses Faster-Whisper with the large-v3 model.
- Runs batched inference through BatchedInferencePipeline.
- Requests English transcription, uses beam size 5, batch size 8, and enables voice-activity detection filtering.
- Saves each transcript as a reusable JSON file under data/transcripts.
- Reuses an existing transcript rather than transcribing the same audio again.
- Processes the playlist manifest, skips videos whose transcript already exists, continues after individual failures, and prints a completion/failure summary.
- Provides a separate model-loading script to download/cache and initialize Whisper large-v3 on an NVIDIA CUDA device.

### 3. Transcript chunking

- Combines timestamped transcript segments into approximately 75-second chunks.
- Uses a 15-second overlap between consecutive chunks to preserve context across chunk boundaries.
- Drops chunks with fewer than 15 words.
- Filters out chunks dominated by repeated sentences (60% repetition threshold).
- Preserves source metadata in every chunk: video ID, title, playlist, playlist position, video URL, offset, start/end time, and chunk ID.
- Prefixes each chunk's text with its video title and writes the result to data/chunks/chunks.json.

### 4. Vector embeddings and indexing

- Generates embeddings with Sentence Transformers using all-MiniLM-L6-v2.
- Uses the model's 384-dimensional vectors and cosine similarity.
- Stores vectors and their transcript metadata payloads in a Qdrant Cloud collection named syllablist.
- Uploads chunks in batches of 100, with embedding batches of 32.
- Retries Qdrant uploads up to five times for response-handling and HTTP timeout errors, using increasing wait intervals.
- Prints indexing progress and verifies the final point count against the number of chunks processed.

### 5. Semantic-search CLI

- Accepts natural-language questions or search phrases.
- Embeds each query with the same Sentence Transformer model used during indexing.
- Retrieves the five most relevant transcript chunks from Qdrant by default.
- Displays each result's video title, playlist position, relevance score, timestamp, transcript excerpt, and YouTube link.
- Adds the chunk's start time and the video's configured offset to create a timestamped YouTube URL.
- Supports repeated searches in one terminal session; enter exit to quit.

### 6. Conversational RAG assistant

- Provides the Syllablist AI Course Assistant terminal chat.
- Retrieves the top five transcript chunks for each question and passes those excerpts as context to the language model.
- Uses the Groq API with the configured model openai/gpt-oss-120b.
- Streams generated answer text to the terminal as it arrives (rather than waiting for the complete response).
- Maintains conversation history in memory for the duration of the running process by appending user messages and completed assistant answers.
- Uses a system prompt that instructs the assistant to answer only from retrieved course context, clearly say when the course videos do not contain the answer, keep explanations educational, and identify video titles when referring to course material.
- Prints source video titles, timestamps, and timestamped YouTube links after each answer.
- Handles empty input, an exit command, and retrievals that return no relevant results.

## How it works

~~~mermaid
flowchart TD
    A[Playlist manifest] --> B[Audio files]
    B --> C[Faster-Whisper large-v3]
    C --> D[Timestamped transcript JSON]
    A --> E[Video metadata]
    D --> F[Transcript chunking]
    E --> F
    F --> G[Overlapping chunks JSON]
    G --> H[all-MiniLM-L6-v2 embeddings]
    H --> I[Qdrant Cloud: syllablist]
    J[User question] --> K[Query embedding]
    K --> I
    I --> L[Top 5 transcript chunks]
    L --> M[Semantic search results]
    L --> N[Groq chat completion]
    N --> O[Streaming grounded answer]
    O --> P[Source titles and YouTube timestamps]
~~~

There are two ways to use the indexed data:

1. **Semantic search:** the query goes to Qdrant and the matching transcript chunks are displayed directly.
2. **Conversational RAG:** the matching chunks are assembled into context and supplied to the Groq chat model, which generates a streamed answer and displays the supporting video sources.

## Technology stack

| Component | Technology | Role |
|---|---|---|
| Language | Python 3.11+ | Project runtime |
| Dependency and project management | uv | Environment and dependency installation |
| Speech-to-text | Faster-Whisper, large-v3 | Audio transcription |
| Transcription inference | CTranslate2 / CUDA through Faster-Whisper | GPU-backed model execution |
| Embeddings | Sentence Transformers, all-MiniLM-L6-v2 | 384-dimensional text embeddings |
| Vector database | Qdrant Cloud | Similarity search and payload storage |
| LLM API | Groq | Conversational answer generation |
| Config/secrets | python-dotenv | Loads environment variables from .env |

## Repository structure

~~~text
Playlist-RAG/
├── data/
│   ├── chunks/
│   │   └── chunks.json                 # 1,802 pre-generated transcript chunks
│   ├── transcripts/
│   │   └── *_en.json                   # English Whisper transcript files
│   └── video_manifest.json             # Playlist/video/audio metadata
├── src/
│   └── playlist_rag/
│       ├── __init__.py
│       ├── chat.py                     # Conversational RAG CLI
│       ├── chunking.py                 # Timestamp-aware transcript chunking
│       └── transcription.py             # Faster-Whisper transcription pipeline
├── download_model.py                   # Loads/caches Whisper large-v3 on CUDA
├── embedding_index.py                  # Creates embeddings and indexes chunks
├── qdrant_setup.py                     # Creates the Qdrant collection
├── search.py                           # Standalone semantic-search CLI
├── pyproject.toml                      # Project metadata and dependencies
├── uv.lock                             # Locked dependency versions
└── README.md
~~~

The transcription script expects an additional audio/ directory at the project root. The original audio files are not included in this project directory; add them locally using the exact filenames listed in data/video_manifest.json before running transcription.

## Requirements

- Python 3.11 or newer.
- uv for dependency and virtual-environment management.
- A Qdrant Cloud cluster and its URL/API key for indexing, search, and chat.
- A Groq API key for conversational chat. The standalone search CLI does not call Groq.
- An NVIDIA GPU with a working CUDA environment for the supplied Whisper transcription and model-download scripts. The current code explicitly selects device=cuda and does not implement a CPU fallback.
- The original playlist audio files only if you intend to regenerate transcripts. They are not required to use the already-committed transcripts and chunks.

## Setup

### 1. Clone the repository and enter the project directory

~~~bash
git clone https://github.com/N-ansari1902/AI_Engineering.git
cd AI_Engineering/week3/week3_mini_project/Playlist-RAG
~~~

### 2. Install uv and project dependencies

If uv is not installed:

~~~bash
python -m pip install uv
~~~

Create the virtual environment and install the dependencies declared in pyproject.toml / uv.lock:

~~~bash
uv sync
~~~

### 3. Configure environment variables

Create a file named .env in the Playlist-RAG project root:

~~~env
QDRANT_URL=https://YOUR-CLUSTER-URL
QDRANT_API_KEY=YOUR_QDRANT_API_KEY
GROQ_API_KEY=YOUR_GROQ_API_KEY
~~~

Replace the placeholder values with credentials from your own Qdrant Cloud and Groq accounts. Keep .env private and do not commit API keys to Git.

- QDRANT_URL and QDRANT_API_KEY are required by Qdrant setup, indexing, semantic search, and chat.
- GROQ_API_KEY is required by the conversational chat assistant only.

## Quick start with the included data

The repository already contains transcript JSON files and data/chunks/chunks.json. To use this dataset, you can skip audio transcription and chunk generation.

### 1. Create the Qdrant collection

~~~bash
uv run python qdrant_setup.py
~~~

This creates the syllablist collection with 384-dimensional cosine-distance vectors.

**Important:** qdrant_setup.py deletes an existing syllablist collection before recreating it. It also deletes the legacy recallist_chunks collection if it exists. Running this script against an existing collection is destructive and removes its existing indexed data. Run it only when you intend to initialize/reset those collections.

### 2. Generate embeddings and upload the chunks

~~~bash
uv run python embedding_index.py
~~~

The script reads data/chunks/chunks.json, embeds the text field from every chunk, and upserts each vector with the complete chunk metadata as its Qdrant payload. It reports progress and a final point-count check.

### 3. Start conversational chat

~~~bash
uv run python src/playlist_rag/chat.py
~~~

Ask questions about topics covered in the course. The assistant retrieves relevant chunks, streams an answer, and prints its sources. Enter exit to end the session.

### 4. Or run semantic search without an LLM

~~~bash
uv run python search.py
~~~

This mode returns matching transcript excerpts and metadata directly from Qdrant. It does not require a Groq API key. Enter exit to quit.

## Rebuild the data pipeline

Use these steps only when you want to regenerate the transcript/chunk dataset from source audio.

### 1. Add the playlist audio

Create an audio directory in the project root and put the MP3 files there. Each filename must exactly match the corresponding audio_file entry in data/video_manifest.json.

~~~bash
mkdir audio
~~~

The manifest is the source of truth for the expected filenames and video metadata.

### 2. (Optional) Download/cache and initialize the Whisper model

~~~bash
uv run python download_model.py
~~~

This loads Faster-Whisper large-v3 with device=cuda and compute_type=int8_float16. It is a model initialization/cache step; it does not download the playlist's MP3 audio files.

### 3. Generate transcripts

~~~bash
uv run python src/playlist_rag/transcription.py
~~~

The script reads the manifest and processes each corresponding audio file. Existing *_en.json transcript files are skipped. New transcripts are written to data/transcripts using the audio filename stem plus the _en.json suffix.

The transcription configuration in the code is:

| Setting | Value |
|---|---|
| Model | large-v3 |
| Requested language | en |
| Task | transcribe |
| Device | cuda |
| Compute type | int8_float16 |
| Beam size | 5 |
| Batch size | 8 |
| Voice activity detection | Enabled |

Each transcript contains the audio filename, model, requested and detected language, duration, and a segments array. Each segment stores start time, end time, and recognized text.

### 4. Regenerate transcript chunks

~~~bash
uv run python src/playlist_rag/chunking.py
~~~

The chunking script reads the manifest and matching English transcript files, then overwrites data/chunks/chunks.json with the newly generated chunks.

Chunking parameters are defined near the top of src/playlist_rag/chunking.py:

| Setting | Value |
|---|---:|
| Target chunk duration | 75 seconds |
| Chunk overlap | 15 seconds |
| Minimum words per chunk | 15 |
| Repetition threshold | 0.6 |

Missing transcript files are reported and skipped. Repeated-sentence filtering is applied before a chunk is added to the output.

### 5. Rebuild the Qdrant index

If you are replacing the indexed dataset, reset/recreate the collection intentionally and then run:

~~~bash
uv run python qdrant_setup.py
uv run python embedding_index.py
~~~

Remember that the setup script deletes the existing syllablist collection. Do not run it if you need to preserve the current collection contents.

## How retrieval and chat work

### Embedding and retrieval

1. The text of each chunk is encoded with all-MiniLM-L6-v2.
2. Its 384-dimensional vector is stored in the syllablist Qdrant collection.
3. A user's question is encoded using the same model.
4. Qdrant performs vector similarity search using the collection's cosine distance configuration.
5. The five highest-ranked points are returned with their payloads.

The indexed payload includes the chunk ID, video ID/title, playlist name and position, video URL, timeline offset, chunk start/end times, and transcript text.

### Timestamped sources

For a retrieved chunk, the code calculates the source time as:

~~~text
timestamp = offset_seconds + start_sec
~~~

It formats the result as minutes and seconds and appends the time in seconds to the YouTube URL. This lets a learner open the original video near the relevant transcript excerpt.

### Grounded, streaming answers

The chat assistant builds context from the retrieved excerpts and sends that context together with the question and conversation history to the Groq chat completion API. The system prompt directs the model to use only the supplied course context and to state when the answer cannot be found in the course videos. The response is streamed token by token to the terminal.

Conversation history is held in the messages list while the current chat process is running. It is not saved to disk or shared between separate runs.

## Configuration reference

| Setting | Current value | Defined in |
|---|---|---|
| Qdrant collection | syllablist | qdrant_setup.py, embedding_index.py, search.py, chat.py |
| Vector dimension | 384 | qdrant_setup.py |
| Distance metric | Cosine | qdrant_setup.py |
| Embedding model | all-MiniLM-L6-v2 | embedding_index.py, search.py, chat.py |
| Default retrieval count | 5 | search.py, chat.py |
| Chat model | openai/gpt-oss-120b | src/playlist_rag/chat.py |
| Chat temperature | 0.2 | src/playlist_rag/chat.py |
| Chunk duration / overlap | 75 s / 15 s | src/playlist_rag/chunking.py |
| Transcription model | large-v3 | src/playlist_rag/transcription.py, download_model.py |

## Important implementation notes

- **Command-line project:** The implemented interfaces are terminal-based. There is no web UI or HTTP API in the current source.
- **Pre-generated data is available:** The checked-in English transcripts and chunks allow indexing without the source MP3 files.
- **Audio is external:** The transcription script expects audio/<audio_file> paths from the manifest. The audio files themselves are not included in this project directory.
- **GPU transcription:** Both Whisper scripts explicitly use CUDA. CPU-only execution is not implemented in the current code.
- **Qdrant reset is destructive:** qdrant_setup.py deletes and recreates syllablist and removes the old recallist_chunks collection if present.
- **Session-only chat memory:** Conversation history lasts only until the chat process exits.
- **Fixed top-five retrieval:** Both the standalone search and chat flows currently request five results; this is not exposed as a command-line option.
- **Console-script entry point:** pyproject.toml declares playlist-rag = playlist_rag:main, but src/playlist_rag/__init__.py is empty and no package-level main() function is currently defined. Use the explicit uv run python commands in this README unless that entry point is implemented.

## Troubleshooting

| Problem | What to check |
|---|---|
| Qdrant URL/API key error | Confirm QDRANT_URL and QDRANT_API_KEY are set in the project-root .env file. |
| Groq API key error | Set GROQ_API_KEY in .env before starting chat.py. |
| Collection does not exist | Run qdrant_setup.py once, then run embedding_index.py. Be aware that setup resets the collection. |
| Chunks JSON not found | Run the chunking script, or restore the supplied data/chunks/chunks.json file. |
| Audio file not found | Confirm the MP3 is in the project-root audio/ directory and its filename exactly matches the manifest. |
| CUDA/model initialization failure | Check NVIDIA driver/CUDA compatibility and that the environment supports Faster-Whisper's CUDA execution. |
| No relevant search results | Confirm the correct Qdrant cluster and collection are configured, and that the chunks have been indexed. |
| Chat cannot answer a question | The assistant is intentionally restricted to retrieved course excerpts; try a more specific question related to the playlist content. |

---

Built as a playlist-focused RAG mini-project using transcript retrieval and grounded LLM responses.


## RAG Evaluation

Syllablist includes a separate evaluation workflow for measuring the quality of its retrieval and answer-generation stages. The evaluation code runs independently from the interactive chatbot. It uses the existing Qdrant collection, embedding model, Groq credentials, and course transcript data; it does not require changes to the existing `chat.py`, `search.py`, `embedding_index.py`, or `qdrant_setup.py` files.

### Evaluation dataset

The evaluation dataset was prepared from the playlist's pre-generated `data/chunks/chunks.json` transcript chunks.

Two datasets are maintained:

- `data/evaluation_dataset.json` — **81 answerable questions** covering all **36 course videos**.
- `data/unanswerable_dataset.json` — **10 questions** whose answers are intentionally outside the supplied course material. These are reserved for a separate abstention test.

The answerable questions cover factual, conceptual, procedural, comparison, and multi-video question types. Each record includes a question, a reference answer, relevant video IDs, relevant chunk IDs, source video titles, difficulty/type labels, and supporting transcript evidence. The extra source annotations make it possible to audit the references and add more precise retrieval metrics later.

Example answerable record structure:

```json
{
  "id": "RAG-001",
  "question": "According to the speaker, what does an AI Engineer in a company primarily do?",
  "reference": "The speaker describes an AI Engineer as someone who uses existing AI models, agents, LLMs, RAG and vector databases to build and deploy products for a company, rather than developing a new foundational model.",
  "relevant_video_ids": ["ahaLgJr3HcU"],
  "relevant_chunk_ids": ["ahaLgJr3HcU:93"]
}
```

The unanswerable dataset is kept separate because the initial evaluation runner is designed for questions that have reference answers. It does not yet calculate abstention accuracy or measure whether the assistant correctly refuses to answer unsupported questions.

### Evaluation metrics

The evaluation workflow is designed to calculate the following Ragas metrics:

| Metric | What it measures | What a higher score indicates |
|---|---|---|
| Context Precision | Whether relevant retrieved chunks are ranked ahead of irrelevant chunks | More relevant information appears near the top of retrieval results |
| Context Recall | Whether the retrieved context contains the information needed to support the reference answer | Fewer necessary facts are missed during retrieval |
| Faithfulness | Whether claims in the generated answer are supported by the retrieved context | The answer is better grounded in the supplied course excerpts |
| Answer Relevancy | Whether the generated answer addresses the user's question | The answer is more directly relevant to the question |
| Factual Correctness | Whether the generated answer agrees with the reference answer | The answer contains fewer factual disagreements with the expected answer |

In addition, the starter runner calculates **Source Video Hit@5**, a simple project-specific check that returns 1 when at least one expected video ID appears among the five retrieved chunks, and 0 otherwise. This is only a coarse source-video check; it is not a substitute for chunk-level retrieval metrics such as Hit@K, Recall@K, Mean Reciprocal Rank (MRR), or normalized Discounted Cumulative Gain (nDCG).

### Evaluation setup

The evaluator is a standalone script placed in the project root:

```text
Playlist-RAG/
├── data/
│   ├── chunks/
│   │   └── chunks.json
│   ├── evaluation_dataset.json
│   └── unanswerable_dataset.json
├── evaluation.py
├── search.py
├── embedding_index.py
└── ...
```

Install the pinned evaluation dependency from the project root:

```bash
uv add "ragas==0.4.3"
```

This updates `pyproject.toml` and `uv.lock`; commit both dependency files along with the new evaluation files. The evaluator uses the existing `.env` variables:

- `QDRANT_URL`
- `QDRANT_API_KEY`
- `GROQ_API_KEY`

The `syllablist` Qdrant collection must already exist and contain the indexed chunks. The evaluator queries this collection; it does not need to recreate or reset it. **Do not run `qdrant_setup.py` just to perform evaluation**, because that script deletes and recreates the collection.

After the evaluation script has been checked against the installed Ragas API, run it from the project root:

```bash
uv run python evaluation.py
```

The intended runner processes each answerable question by retrieving the top five chunks, generating an answer with the configured Groq model, and scoring the question, reference answer, generated answer, and retrieved contexts. It writes timestamped JSON and CSV reports into a new `evaluation_results/` directory.

### Evaluation implementation notes and limitations

- The evaluator is separate from the interactive chatbot. Evaluation dependencies or evaluation-script errors therefore do not require changes to the existing chatbot source files.
- The evaluator reuses the project's `all-MiniLM-L6-v2` embedding model, Qdrant collection `syllablist`, top-five retrieval setting, and Groq model `openai/gpt-oss-120b`.
- The same Groq model is used for answer generation and as the LLM judge in the starter setup. This is convenient for a learning project, but an independent evaluator model or human review would provide a stronger assessment.
- Evaluation sends additional requests to Groq and therefore consumes API usage. The first run may also download/cache the evaluator's Hugging Face embedding model.
- The starter runner reads `data/evaluation_dataset.json`. It does not yet consume `data/unanswerable_dataset.json` or calculate abstention accuracy.
- The starter `Source Video Hit@5` check uses `relevant_video_ids`. Although `relevant_chunk_ids` are included in the dataset, the starter runner does not yet use them to calculate chunk-level Hit@K, Recall@K, MRR, or nDCG.
- The evaluation examples are generated from automatic speech-recognition transcripts. Review the question references and evidence against the source transcripts (and, where possible, the original videos) before treating the results as a formal benchmark.
- The dataset is a useful initial benchmark for a course/portfolio project, but 81 questions do not cover every chunk, phrasing, or retrieval edge case. For a stronger benchmark, expand toward 120–180 answerable questions, add paraphrased and multi-hop questions, and have a human verify every reference and evidence annotation.
- The Ragas 0.4 collections API uses asynchronous metric scoring with `await metric.ascore(...)`. `AnswerRelevancy` requires `user_input` and `response`; retrieved contexts are not an input to that metric. Ensure the standalone evaluator follows the API for the pinned Ragas version before running a full evaluation. See the [Ragas v0.4 migration guide](https://docs.ragas.io/en/v0.4.3/howtos/migrations/migrate_from_v03_to_v04/) for the scoring interface and metric input requirements.

### Recommended next evaluation improvements

1. Add a separate abstention evaluation for the 10 unanswerable questions, measuring whether the assistant correctly declines to answer unsupported questions.
2. Use `relevant_chunk_ids` to calculate chunk-level Hit@K, Recall@K, MRR, and nDCG.
3. Compare retrieval settings such as top-3, top-5, and top-8 while keeping the evaluation questions unchanged.
4. Review per-question scores and retrieved chunks, not just the overall averages, to identify whether errors come from retrieval or answer generation.
5. Keep the evaluation dataset fixed while changing one pipeline component at a time so that score comparisons remain meaningful.

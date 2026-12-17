# 🧠 AI Investor Intelligence

An AI-powered financial analytics platform that ingests company annual reports (10-K PDFs), extracts key financial metrics using LLMs, and enables natural language querying for investment research — processing 100+ page documents in **~5 seconds**.

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![Azure](https://img.shields.io/badge/Azure_PostgreSQL-0078D4?logo=microsoftazure&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-1C3C3C?logo=langchain&logoColor=white)

---

## 📋 Table of Contents

- [High-Level Architecture](#high-level-architecture)
- [RAG Architecture](#rag-architecture)
- [LLM Gateway](#llm-gateway)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Setup & Installation](#setup--installation)
- [Environment Variables](#environment-variables)
- [Usage](#usage)

---

## High-Level Architecture

```mermaid
graph TB
    subgraph Client["🖥️ Frontend (React + Vite)"]
        UI[Dashboard UI]
        Chat[AI Chatbot]
        Upload[Report Upload]
    end

    subgraph API["⚡ FastAPI Backend"]
        Ingest["/ingest"]
        List["/list_all_companies_with_year"]
        Details["/get_details_of_company_and_year"]
        Ask["/ask"]
    end

    subgraph Ingestion["📄 Ingestion Pipeline"]
        PDF[PDF Upload]
        MD[OpenDataLoader<br/>PDF → Markdown]
        Chunk[Semantic Chunker<br/>all-MiniLM-L6-v2]
    end

    subgraph Storage["🗄️ Storage Layer"]
        PG[(Azure PostgreSQL<br/>Financial Metrics)]
        VS[(Azure PGVector<br/>384-dim Embeddings)]
    end

    subgraph RAG["🔍 RAG Pipeline"]
        QR[Query Rewriter<br/>Llama 3.1 8B]
        HR[Hybrid Retriever<br/>Semantic + BM25]
        RR[Cross-Encoder Reranker<br/>ms-marco-MiniLM-L-12-v2]
    end

    subgraph LLM["🤖 LLM Gateway"]
        LB[Round-Robin<br/>Load Balancer]
        P1[Groq<br/>Llama 3.3 70B]
        P2[Mistral<br/>Large]
        P3[Google<br/>Gemini Flash]
        FB[12-Model<br/>Fallback Chain]
    end

    Upload --> Ingest
    Chat --> Ask
    UI --> List
    UI --> Details

    Ingest --> PDF --> MD --> Chunk
    Chunk --> VS
    Chunk -->|LLM Extraction| LB
    LB --> P1 & P2 & P3
    P1 & P2 & P3 -.->|on failure| FB
    LB -->|Structured Output| PG

    List --> PG
    Details --> PG

    Ask --> QR --> HR
    HR --> VS
    HR --> RR --> LB
    LB -->|Response| Chat

    style Client fill:#0f172a,stroke:#06b6d4,color:#f8fafc
    style API fill:#0f172a,stroke:#3b82f6,color:#f8fafc
    style Ingestion fill:#0f172a,stroke:#8b5cf6,color:#f8fafc
    style Storage fill:#0f172a,stroke:#10b981,color:#f8fafc
    style RAG fill:#0f172a,stroke:#f59e0b,color:#f8fafc
    style LLM fill:#0f172a,stroke:#ef4444,color:#f8fafc
```

---

## RAG Architecture

The Retrieval-Augmented Generation pipeline uses a multi-stage approach to maximize answer quality:

```mermaid
graph LR
    Q[User Query] --> QR[Query Rewriter<br/>Llama 3.1 8B]
    QR -->|4 sub-queries| MQ[Multi-Query<br/>Expansion]

    MQ --> S1[Sub-Query 1]
    MQ --> S2[Sub-Query 2]
    MQ --> S3[Sub-Query 3]
    MQ --> S4[Sub-Query 4]

    S1 & S2 & S3 & S4 --> HR[Hybrid Retriever]

    subgraph Hybrid["Hybrid Retrieval (per query)"]
        SEM[Semantic Search<br/>PGVector<br/>weight: 0.4]
        BM25[BM25 Keyword<br/>Search<br/>weight: 0.6]
    end

    HR --> SEM & BM25
    SEM & BM25 --> ENS[Ensemble<br/>Retriever]

    ENS --> DEDUP[Deduplication]
    DEDUP --> RR[Cross-Encoder<br/>Reranker<br/>Top 6]
    RR --> CTX[Context<br/>Assembly]
    CTX --> LLM[LLM Gateway<br/>Generate Answer]
    LLM --> A[Response]

    style Hybrid fill:#1e293b,stroke:#f59e0b,color:#f8fafc
```

### Pipeline Stages

| Stage | Component | Model / Method | Purpose |
|-------|-----------|---------------|---------|
| **1. Query Rewriting** | `query_rewrite.py` | Llama 3.1 8B (Groq) | Expands user query into 4 financially-focused sub-queries for better recall |
| **2. Hybrid Retrieval** | `VectorStore.py` | PGVector (semantic, 0.4) + BM25 (keyword, 0.6) | Combines embedding similarity with keyword matching via EnsembleRetriever |
| **3. Multi-Query Fusion** | `VectorStore.py` | Deduplication by content | Runs hybrid retrieval per sub-query, merges and deduplicates results |
| **4. Reranking** | `reranker.py` | FlashRank (ms-marco-MiniLM-L-12-v2) | Cross-encoder reranking to surface the most relevant chunks (top 6) |
| **5. Generation** | `rag_model.py` | LLM Gateway (multi-provider) | Generates answer from reranked context with financial analyst system prompt |

---

## LLM Gateway

A production-grade multi-provider gateway with automatic failover and load balancing:

```mermaid
graph TD
    REQ[Incoming Request] --> LB[Thread-Safe<br/>Round-Robin<br/>Load Balancer]

    LB -->|Index 0| M1[Groq: Llama 3.3 70B]
    LB -->|Index 1| M2[Mistral Large - Key 1]
    LB -->|Index 2| M3[Mistral Large - Key 2]
    LB -->|Index 3| M4[Gemini Flash - Key 1]
    LB -->|Index 4| M5[Gemini Flash - Key 2]

    M1 & M2 & M3 & M4 & M5 -.->|on failure| FB[Fallback Chain]

    subgraph Fallbacks["7-Model Fallback Chain"]
        F1[DeepSeek R1 32B]
        F2[GPT-OSS 120B]
        F3[Mixtral 8x7B]
        F4[Gemini 2.5 Flash Lite x2]
        F5[Mistral Medium x2]
    end

    FB --> F1 --> F2 --> F3 --> F4 --> F5

    style Fallbacks fill:#1e293b,stroke:#ef4444,color:#f8fafc
```

**Key Design Decisions:**
- **Round-Robin with Lock** — Thread-safe `itertools.cycle` with `threading.Lock` ensures even distribution under concurrency
- **Multi-Key Rotation** — Multiple API keys per provider to avoid rate limits on free tiers
- **Cascading Fallbacks** — If the primary model fails, it cascades through remaining primaries, then through 7 secondary models
- **Zero-Cost Inference** — All providers use free-tier APIs

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React, Vite, Tailwind CSS v4, Framer Motion | Glassmorphism dashboard UI |
| **Backend** | FastAPI, Uvicorn | REST API server |
| **LLM Orchestration** | LangChain, LangGraph | RAG pipeline, structured output |
| **LLM Providers** | Groq, Mistral AI, Google Gemini | Multi-provider gateway |
| **Document Processing** | OpenDataLoader PDF, Markdown extraction | PDF → Markdown with table preservation |
| **Chunking** | LangChain SemanticChunker | Embedding-based semantic splitting |
| **Embeddings** | all-MiniLM-L6-v2 (HuggingFace) | 384-dimensional dense embeddings |
| **Vector Store** | Azure PostgreSQL + PGVector | Semantic similarity search |
| **Keyword Search** | BM25Retriever | Sparse keyword retrieval |
| **Reranker** | FlashRank (ms-marco-MiniLM-L-12-v2) | Cross-encoder reranking |
| **Database** | Azure Database for PostgreSQL | Financial metrics storage |
| **Query Rewriting** | Llama 3.1 8B (Groq) | Multi-query expansion |
| **Containerization** | Docker Compose | Local PostgreSQL + Adminer |

---

## Project Structure

```
AI_Investor_Intelligence/
├── app.py                          # FastAPI application & endpoints
├── docker-compose.yml              # Local PostgreSQL + Adminer
├── .env                            # API keys & database credentials
│
├── ingestion/                      # Document processing pipeline
│   ├── pdf_to_markdown.py          # OpenDataLoader: PDF → Markdown
│   ├── semantic_chunker.py         # Semantic chunking with all-MiniLM-L6-v2
│   └── VectorStore.py              # Azure PGVector store + hybrid retrieval
│
├── rag/                            # RAG pipeline
│   ├── rag_model.py                # Core orchestrator: ingest + query
│   ├── query_rewrite.py            # LLM-powered query expansion (4 sub-queries)
│   └── reranker.py                 # FlashRank cross-encoder reranking
│
├── llm/                            # LLM gateway
│   └── llms.py                     # Multi-provider load balancer + fallbacks
│
├── database/                       # Data layer
│   └── database.py                 # PostgreSQL schema + CRUD operations
│
├── data/                           # Uploaded PDF files
├── markdown/                       # Converted Markdown files
├── vector_db/                      # ChromaDB local store (legacy)
│
└── frontend/                       # React dashboard
    ├── src/
    │   ├── App.jsx                 # Main app with data orchestration
    │   ├── services/api.js         # Axios API service layer
    │   └── components/
    │       ├── IngestBox.jsx       # PDF upload with drag-and-drop
    │       ├── ChatBot.jsx         # AI chatbot with locked/active states
    │       ├── FinancialMetrics.jsx # 6 comparative metric cards
    │       └── RiskAndGrowth.jsx   # Risk factors & growth driver pills
    └── vite.config.js              # Vite + Tailwind CSS v4 config
```

---

## API Endpoints

| Method | Endpoint | Description | Input |
|--------|----------|-------------|-------|
| `POST` | `/ingest` | Upload & process a 10-K PDF | `multipart/form-data`: company, year, file |
| `POST` | `/list_all_companies_with_year` | List all ingested companies | None |
| `POST` | `/get_details_of_company_and_year` | Get financial metrics | JSON: `{ company, year }` |
| `POST` | `/ask` | Ask a question about a report | JSON: `{ query, company, year }` |
| `GET`  | `/health` | Health check | None |

---

## Setup & Installation

### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL (Azure or local via Docker)

### 1. Clone the repository
```bash
git clone https://github.com/dark-devil9/ai-investor-intelligence.git
cd ai-investor-intelligence
```

### 2. Install backend dependencies
```bash
pip install -r requirements.txt
```

### 3. Install frontend dependencies
```bash
cd frontend
npm install
```

### 4. Set up environment variables
Create a `.env` file in the project root (see [Environment Variables](#environment-variables)).

### 5. Start the database (if using Docker locally)
```bash
docker-compose up -d
```

### 6. Run the application
```bash
# Terminal 1 — Backend
python app.py

# Terminal 2 — Frontend
cd frontend
npm run dev
```

- Backend: `http://127.0.0.1:8000`
- Frontend: `http://localhost:5173`

---

## Environment Variables

Create a `.env` file in the project root:

```env
# Azure PostgreSQL
AZURE_DB_HOST=your-host.postgres.database.azure.com
AZURE_DB_PORT=5432
AZURE_DB_NAME=your-db-name
AZURE_DB_USER=your-username
AZURE_DB_PASSWORD=your-password
AZURE_DB_SSLMODE=require

# Groq
GROQ_API_KEY_1=your-groq-key

# Mistral AI
MISTRAL_API_KEY_1=your-mistral-key-1
MISTRAL_API_KEY_2=your-mistral-key-2

# Google Gemini
GEMINI_API_KEY_1=your-gemini-key-1
GEMINI_API_KEY_2=your-gemini-key-2
```

---

## Usage

1. **Upload a Report** — Drag & drop a 10-K annual report PDF, specify the company name and year, and click "Process Report."
2. **View Financial Metrics** — The dashboard automatically displays comparative visualizations of Revenue, Net Income, Operating Income, Cash Flow, Total Assets, and Total Liabilities across all ingested companies.
3. **Explore Risk & Growth** — Select a company and year from the dropdown to view Risk Factors and Growth Drivers as color-coded chips.
4. **Ask Questions** — Use the AI chatbot to ask natural language questions about the uploaded financial reports (e.g., *"What were Apple's main revenue drivers in 2024?"*).

---

## License

This project is for educational and portfolio purposes.

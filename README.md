# 🧠 DocIntel AI - Document Intelligence Platform

A full-stack AI-powered system that ingests documents (PDF/images), extracts text using OCR, classifies document types, and extracts structured entities — all visualized through an interactive dashboard.

## ✨ Features

- **📄 Document Upload** — Drag & drop PDF/image upload with progress tracking
- **🔍 OCR Engine** — Text extraction via Tesseract.js (images) and pdf-parse (PDFs)
- **🏷️ AI Classification** — Zero-shot document classification using HuggingFace BART
- **🧩 Entity Extraction** — Named Entity Recognition using HuggingFace BERT + regex patterns
- **📊 Interactive Dashboard** — Real-time charts with Chart.js (doughnut, bar, line)
- **📋 Document Management** — Browse, search, filter, delete, and reprocess documents
- **📈 Analytics** — Classification distribution, entity breakdown, processing timeline

## 🛠️ Tech Stack

| Layer | Technology |
|-----------|-----------|
| Frontend | React 18, Vite, Chart.js, React Router, React Dropzone |
| Backend | Node.js, Express, Multer |
| AI/ML | Tesseract.js (OCR), HuggingFace Inference API (BART + BERT NER) |
| Database | PostgreSQL |
| Styling | Vanilla CSS (premium dark theme with glassmorphism) |

## 🚀 Setup Instructions

### Prerequisites
- Node.js 18+
- PostgreSQL installed and running
- A HuggingFace API key (free at [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens))

### Step 1: Create the Database

1. Open **pgAdmin** (or psql CLI)
2. Create a new database called `ai_detector`
3. Open the Query Tool and paste the contents of `db_query.sql`
4. Execute the query to create all tables, views, and indexes

### Step 2: Configure Environment

Edit the `.env` file in the project root:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ai_detector
DB_USER=postgres
DB_PASSWORD=YOUR_PASSWORD_HERE

HUGGINGFACE_API_KEY=YOUR_HUGGINGFACE_API_KEY_HERE
```

### Step 3: Install Dependencies

```bash
npm run install:all
```

Or manually:

```bash
npm install
cd client && npm install
```

### Step 4: Run the Application

```bash
npm run dev
```

This starts both servers concurrently:
- **Backend** → http://localhost:5000
- **Frontend** → http://localhost:5173

## 📁 Project Structure

```
AI_detector/
├── db_query.sql                # PostgreSQL schema (paste in pgAdmin)
├── .env                        # Environment config (fill in your values)
├── package.json                # Root package with server dependencies
│
├── server/
│   ├── server.js               # Express entry point
│   ├── config/database.js      # PostgreSQL connection pool
│   ├── controllers/
│   │   ├── documentController.js   # Upload, CRUD, reprocess
│   │   └── analyticsController.js  # Dashboard data endpoints
│   ├── middleware/upload.js     # Multer file upload config
│   ├── models/
│   │   ├── documentModel.js        # Document CRUD queries
│   │   ├── classificationModel.js  # Classification queries
│   │   ├── entityModel.js          # Entity queries (batch insert)
│   │   └── processingLogModel.js   # Pipeline step logging
│   ├── routes/
│   │   ├── documentRoutes.js       # /api/documents/*
│   │   └── analyticsRoutes.js      # /api/analytics/*
│   ├── services/
│   │   ├── ocrService.js           # Tesseract.js + pdf-parse
│   │   ├── aiService.js            # HuggingFace NER + classification
│   │   └── processingPipeline.js   # Orchestrates OCR → Classify → Extract
│   └── uploads/                # Uploaded files stored here
│
└── client/
    ├── index.html
    └── src/
        ├── App.jsx              # Router + layout
        ├── index.css            # Full design system (dark theme)
        ├── components/
        │   └── Sidebar.jsx      # Navigation sidebar
        ├── pages/
        │   ├── Dashboard.jsx    # Stats + charts + recent docs
        │   ├── Upload.jsx       # Drag & drop upload zone
        │   ├── Documents.jsx    # Filterable document table
        │   ├── DocumentDetail.jsx  # Entity viewer + raw text + timeline
        │   └── Analytics.jsx    # Deep analytics charts
        └── services/
            └── api.js           # Axios API client
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/documents/upload` | Upload a document (multipart/form-data) |
| GET | `/api/documents` | List all documents |
| GET | `/api/documents/:id` | Get document with entities & logs |
| DELETE | `/api/documents/:id` | Delete a document |
| POST | `/api/documents/:id/reprocess` | Reprocess through AI pipeline |
| GET | `/api/analytics/overview` | Dashboard stats |
| GET | `/api/analytics/timeline` | 30-day processing timeline |
| GET | `/api/analytics/recent-entities` | Recent entity extractions |
| GET | `/api/health` | Health check |

## 🤖 AI Pipeline

When a document is uploaded, it goes through 3 stages:

1. **OCR / Text Extraction** — Tesseract.js for images, pdf-parse for PDFs
2. **Classification** — HuggingFace `facebook/bart-large-mnli` (zero-shot) classifies into: invoice, resume, medical report, salary slip, contract, receipt, letter, report
3. **Entity Extraction** — HuggingFace `dslim/bert-base-NER` extracts person names, organizations, locations + regex patterns extract dates, amounts, emails, phones

Falls back to rule-based classification and regex-only extraction when HuggingFace API is unavailable.

## Output
<img width="1919" height="921" alt="image" src="https://github.com/user-attachments/assets/4d728776-1ef2-4433-9350-1f4f9e79a323" />

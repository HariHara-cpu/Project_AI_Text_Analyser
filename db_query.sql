-- =============================================
-- AI Document Intelligence Platform
-- PostgreSQL Database Schema
-- =============================================
-- Run this file in pgAdmin to create all tables

-- Create extension for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- 1. Documents Table
-- Stores metadata about uploaded documents
-- =============================================
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    original_filename VARCHAR(500) NOT NULL,
    stored_filename VARCHAR(500) NOT NULL,
    file_type VARCHAR(50) NOT NULL,           -- 'pdf', 'image/png', 'image/jpeg', etc.
    file_size BIGINT NOT NULL,                 -- size in bytes
    upload_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status VARCHAR(50) DEFAULT 'pending',      -- 'pending', 'processing', 'completed', 'failed'
    raw_text TEXT,                              -- extracted raw text from OCR/parsing
    page_count INTEGER DEFAULT 1,
    processing_time_ms INTEGER,                -- how long AI processing took
    error_message TEXT,                         -- error details if processing failed
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- 2. Classifications Table
-- Stores AI classification results for documents
-- =============================================
CREATE TABLE IF NOT EXISTS classifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    doc_type VARCHAR(100) NOT NULL,            -- 'invoice', 'resume', 'medical_report', 'salary_slip', 'other'
    confidence DECIMAL(5,4) NOT NULL,          -- confidence score 0.0000 to 1.0000
    model_used VARCHAR(200),                    -- which AI model was used
    classified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT fk_classification_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);

-- =============================================
-- 3. Extracted Entities Table
-- Stores structured data extracted by AI
-- =============================================
CREATE TABLE IF NOT EXISTS extracted_entities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    entity_type VARCHAR(100) NOT NULL,         -- 'person_name', 'date', 'amount', 'email', 'phone', 'organization', 'address', etc.
    entity_value TEXT NOT NULL,                 -- the extracted value
    confidence DECIMAL(5,4),                    -- confidence score
    position_start INTEGER,                     -- character position in raw text
    position_end INTEGER,
    metadata JSONB,                             -- additional metadata as JSON
    extracted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT fk_entity_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);

-- =============================================
-- 4. Processing Logs Table
-- Tracks each step of the processing pipeline
-- =============================================
CREATE TABLE IF NOT EXISTS processing_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    step_name VARCHAR(100) NOT NULL,           -- 'ocr', 'classification', 'entity_extraction'
    status VARCHAR(50) NOT NULL,               -- 'started', 'completed', 'failed'
    duration_ms INTEGER,
    details JSONB,                              -- step-specific details
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT fk_log_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);

-- =============================================
-- 5. Dashboard Analytics View
-- Materialized view for fast dashboard queries
-- =============================================
CREATE OR REPLACE VIEW dashboard_analytics AS
SELECT
    d.id AS document_id,
    d.original_filename,
    d.file_type,
    d.file_size,
    d.upload_date,
    d.status,
    d.processing_time_ms,
    c.doc_type AS classification,
    c.confidence AS classification_confidence,
    COUNT(e.id) AS entity_count
FROM documents d
LEFT JOIN classifications c ON d.id = c.document_id
LEFT JOIN extracted_entities e ON d.id = e.document_id
GROUP BY d.id, d.original_filename, d.file_type, d.file_size, d.upload_date,
         d.status, d.processing_time_ms, c.doc_type, c.confidence;

-- =============================================
-- Indexes for performance
-- =============================================
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_upload_date ON documents(upload_date DESC);
CREATE INDEX IF NOT EXISTS idx_classifications_document ON classifications(document_id);
CREATE INDEX IF NOT EXISTS idx_classifications_doc_type ON classifications(doc_type);
CREATE INDEX IF NOT EXISTS idx_entities_document ON extracted_entities(document_id);
CREATE INDEX IF NOT EXISTS idx_entities_type ON extracted_entities(entity_type);
CREATE INDEX IF NOT EXISTS idx_processing_logs_document ON processing_logs(document_id);

-- =============================================
-- Sample data for testing (optional)
-- =============================================
-- You can uncomment these to insert test data:
--
-- INSERT INTO documents (original_filename, stored_filename, file_type, file_size, status, raw_text)
-- VALUES ('test_invoice.pdf', 'test_invoice_1234.pdf', 'application/pdf', 102400, 'completed', 'Invoice #001...');

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router-dom';
import { FiUploadCloud, FiFile, FiImage, FiCheckCircle, FiAlertCircle, FiLoader } from 'react-icons/fi';
import { uploadDocument } from '../services/api';

function Upload() {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  const onDrop = useCallback((acceptedFiles) => {
    const newFiles = acceptedFiles.map(file => ({
      file,
      id: Math.random().toString(36).substring(7),
      progress: 0,
      status: 'pending', // pending, uploading, completed, failed
      result: null,
      error: null,
    }));
    setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/tiff': ['.tiff', '.tif'],
      'image/bmp': ['.bmp'],
      'image/webp': ['.webp'],
    },
    maxSize: 10 * 1024 * 1024,
    multiple: true,
  });

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (type) => {
    if (type === 'application/pdf') return <FiFile />;
    if (type.startsWith('image/')) return <FiImage />;
    return <FiFile />;
  };

  const uploadAll = async () => {
    setUploading(true);

    for (let i = 0; i < files.length; i++) {
      if (files[i].status !== 'pending') continue;

      setFiles(prev => prev.map((f, idx) =>
        idx === i ? { ...f, status: 'uploading' } : f
      ));

      try {
        const result = await uploadDocument(files[i].file, (progress) => {
          setFiles(prev => prev.map((f, idx) =>
            idx === i ? { ...f, progress } : f
          ));
        });

        setFiles(prev => prev.map((f, idx) =>
          idx === i ? { ...f, status: 'completed', progress: 100, result } : f
        ));
      } catch (error) {
        setFiles(prev => prev.map((f, idx) =>
          idx === i ? { ...f, status: 'failed', error: error.response?.data?.error || error.message } : f
        ));
      }
    }

    setUploading(false);
  };

  const removeFile = (id) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const clearCompleted = () => {
    setFiles(prev => prev.filter(f => f.status !== 'completed'));
  };

  const pendingFiles = files.filter(f => f.status === 'pending');
  const completedFiles = files.filter(f => f.status === 'completed');

  return (
    <div className="fade-in">
      <div className="page-header">
        <h2>Upload Documents</h2>
        <p>Drag & drop your documents for AI-powered analysis</p>
      </div>

      {/* Dropzone */}
      <div {...getRootProps()} className={`upload-zone ${isDragActive ? 'drag-active' : ''}`} id="upload-dropzone">
        <input {...getInputProps()} />
        <div className="upload-icon">
          <FiUploadCloud />
        </div>
        <h3>{isDragActive ? 'Drop files here...' : 'Drag & drop files here'}</h3>
        <p>or click to browse your computer</p>
        <div className="file-types">
          <span className="file-type-badge">PDF</span>
          <span className="file-type-badge">JPEG</span>
          <span className="file-type-badge">PNG</span>
          <span className="file-type-badge">TIFF</span>
          <span className="file-type-badge">BMP</span>
          <span className="file-type-badge">WEBP</span>
        </div>
        <p style={{ marginTop: 12, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Maximum file size: 10MB
        </p>
      </div>

      {/* File Queue */}
      {files.length > 0 && (
        <div className="upload-queue">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              Upload Queue ({files.length} file{files.length !== 1 ? 's' : ''})
            </h3>
            <div style={{ display: 'flex', gap: 10 }}>
              {completedFiles.length > 0 && (
                <button className="btn btn-ghost btn-sm" onClick={clearCompleted}>
                  Clear completed
                </button>
              )}
              {pendingFiles.length > 0 && (
                <button className="btn btn-primary btn-sm" onClick={uploadAll} disabled={uploading}>
                  {uploading ? (
                    <>
                      <FiLoader style={{ animation: 'spin 1s linear infinite' }} />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <FiUploadCloud />
                      Upload All ({pendingFiles.length})
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {files.map((item) => (
            <div key={item.id} className="upload-item">
              <div className="file-icon">
                {item.status === 'completed' ? (
                  <FiCheckCircle style={{ color: 'var(--accent-success)' }} />
                ) : item.status === 'failed' ? (
                  <FiAlertCircle style={{ color: 'var(--accent-danger)' }} />
                ) : item.status === 'uploading' ? (
                  <FiLoader style={{ animation: 'spin 1s linear infinite', color: 'var(--accent-primary-light)' }} />
                ) : (
                  getFileIcon(item.file.type)
                )}
              </div>

              <div className="file-info" style={{ flex: 1 }}>
                <div className="file-name">{item.file.name}</div>
                <div className="file-meta">
                  {formatSize(item.file.size)} • {item.file.type.split('/')[1]?.toUpperCase()}
                  {item.error && <span style={{ color: 'var(--accent-danger)', marginLeft: 8 }}>{item.error}</span>}
                  {item.result && (
                    <span style={{ color: 'var(--accent-success)', marginLeft: 8 }}>
                      Processing started
                    </span>
                  )}
                </div>
                {item.status === 'uploading' && (
                  <div className="progress-bar-container" style={{ marginTop: 8 }}>
                    <div className="progress-bar" style={{ width: `${item.progress}%` }}></div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                {item.status === 'completed' && item.result && (
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => navigate(`/documents/${item.result.document.id}`)}
                  >
                    View →
                  </button>
                )}
                {(item.status === 'pending' || item.status === 'failed') && (
                  <button className="btn-icon" onClick={() => removeFile(item.id)} title="Remove">
                    ✕
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tips */}
      <div className="card" style={{ marginTop: 32 }}>
        <h3 style={{ marginBottom: 16 }}>💡 How it works</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-primary-light)', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0
            }}>1</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Upload</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>Upload your PDF or image document</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(139, 92, 246, 0.15)', color: '#a78bfa', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0
            }}>2</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>OCR & Parse</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>AI extracts text using Tesseract OCR</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(6, 182, 212, 0.15)', color: '#22d3ee', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0
            }}>3</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Classify & Extract</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>AI classifies & extracts entities</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0
            }}>4</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Visualize</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>View structured data in dashboards</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Upload;

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSearch, FiTrash2, FiRefreshCw, FiEye } from 'react-icons/fi';
import { getDocuments, deleteDocument, reprocessDocument } from '../services/api';

function Documents() {
  const [documents, setDocuments] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const data = await getDocuments(100, 0);
      setDocuments(data.documents || []);
      setPagination(data.pagination || {});
    } catch (error) {
      console.error('Load documents error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await deleteDocument(id);
      setDocuments(prev => prev.filter(d => d.id !== id));
    } catch (error) {
      console.error('Delete error:', error);
      alert('Failed to delete document');
    }
  };

  const handleReprocess = async (id, e) => {
    e.stopPropagation();
    try {
      await reprocessDocument(id);
      loadDocuments();
    } catch (error) {
      console.error('Reprocess error:', error);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const filteredDocs = documents.filter(doc => {
    const matchesSearch = doc.original_filename.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || doc.classification === filterType;
    const matchesStatus = filterStatus === 'all' || doc.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const classificationTypes = [...new Set(documents.map(d => d.classification).filter(Boolean))];

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p className="loading-text">Loading documents...</p>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h2>Documents</h2>
        <p>Browse and manage your processed documents</p>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
            <FiSearch style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search documents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px 10px 40px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text-primary)',
                fontSize: '0.9rem',
                fontFamily: 'inherit',
                outline: 'none',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => e.target.style.borderColor = 'var(--accent-primary)'}
              onBlur={(e) => e.target.style.borderColor = 'var(--border-color)'}
              id="search-documents"
            />
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            style={{
              padding: '10px 14px',
              background: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-primary)',
              fontSize: '0.9rem',
              fontFamily: 'inherit',
              cursor: 'pointer',
              outline: 'none',
            }}
            id="filter-type"
          >
            <option value="all">All Types</option>
            {classificationTypes.map(type => (
              <option key={type} value={type}>{type.replace('_', ' ')}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={{
              padding: '10px 14px',
              background: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-primary)',
              fontSize: '0.9rem',
              fontFamily: 'inherit',
              cursor: 'pointer',
              outline: 'none',
            }}
            id="filter-status"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
          </select>
          <button className="btn btn-ghost btn-sm" onClick={loadDocuments}>
            <FiRefreshCw /> Refresh
          </button>
        </div>
      </div>

      {/* Table */}
      {filteredDocs.length > 0 ? (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Document</th>
                <th>File Type</th>
                <th>Size</th>
                <th>Classification</th>
                <th>Confidence</th>
                <th>Entities</th>
                <th>Status</th>
                <th>Uploaded</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDocs.map((doc) => (
                <tr key={doc.id} onClick={() => navigate(`/documents/${doc.id}`)} style={{ cursor: 'pointer' }}>
                  <td style={{ fontWeight: 500, color: 'var(--text-primary)', maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {doc.original_filename}
                  </td>
                  <td>
                    <span className="file-type-badge">{doc.file_type.split('/')[1]?.toUpperCase()}</span>
                  </td>
                  <td>{formatSize(doc.file_size)}</td>
                  <td style={{ textTransform: 'capitalize' }}>
                    {doc.classification?.replace('_', ' ') || '—'}
                  </td>
                  <td>
                    {doc.classification_confidence
                      ? `${(parseFloat(doc.classification_confidence) * 100).toFixed(1)}%`
                      : '—'}
                  </td>
                  <td>{doc.entity_count || 0}</td>
                  <td>
                    <span className={`badge ${doc.status}`}>
                      <span className="badge-dot"></span>
                      {doc.status}
                    </span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{formatDate(doc.upload_date)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn-icon" title="View Details" onClick={(e) => { e.stopPropagation(); navigate(`/documents/${doc.id}`); }}>
                        <FiEye />
                      </button>
                      {doc.status === 'failed' && (
                        <button className="btn-icon" title="Reprocess" onClick={(e) => handleReprocess(doc.id, e)}>
                          <FiRefreshCw />
                        </button>
                      )}
                      <button className="btn-icon" title="Delete" onClick={(e) => handleDelete(doc.id, e)} style={{ color: 'var(--accent-danger)' }}>
                        <FiTrash2 />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">📁</div>
            <h3>No documents found</h3>
            <p>{searchTerm ? 'Try adjusting your search filters' : 'Upload your first document to get started'}</p>
            {!searchTerm && (
              <button className="btn btn-primary" onClick={() => navigate('/upload')} style={{ marginTop: 20 }}>
                Upload Document
              </button>
            )}
          </div>
        </div>
      )}

      <div style={{ marginTop: 16, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        Showing {filteredDocs.length} of {documents.length} documents
      </div>
    </div>
  );
}

export default Documents;

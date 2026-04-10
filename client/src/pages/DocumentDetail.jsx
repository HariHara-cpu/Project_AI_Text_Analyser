import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiRefreshCw, FiTrash2 } from 'react-icons/fi';
import { getDocument, deleteDocument, reprocessDocument } from '../services/api';

function DocumentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('entities');

  useEffect(() => {
    loadDoc();
    const interval = setInterval(() => {
      if (doc?.status === 'processing' || doc?.status === 'pending') loadDoc();
    }, 3000);
    return () => clearInterval(interval);
  }, [id]);

  const loadDoc = async () => {
    try { setDoc(await getDocument(id)); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this document?')) return;
    await deleteDocument(id); navigate('/documents');
  };

  const handleReprocess = async () => {
    await reprocessDocument(id); setTimeout(loadDoc, 1000);
  };

  const fmtSize = (b) => { if (!b) return '0 B'; const k=1024, s=['B','KB','MB']; const i=Math.floor(Math.log(b)/Math.log(k)); return `${(b/Math.pow(k,i)).toFixed(1)} ${s[i]}`; };
  const fmtTime = (ms) => { if (!ms) return '—'; return ms < 1000 ? `${ms}ms` : `${(ms/1000).toFixed(1)}s`; };

  if (loading) return <div className="loading-container"><div className="spinner"></div><p className="loading-text">Loading...</p></div>;
  if (!doc) return <div className="card"><div className="empty-state"><h3>Document not found</h3><button className="btn btn-primary" onClick={() => navigate('/documents')} style={{marginTop:20}}>Back</button></div></div>;

  const entities = doc.entities || [];
  const cls = doc.classification;
  const logs = doc.processingLogs || [];
  const groups = entities.reduce((a, e) => { (a[e.entity_type] = a[e.entity_type] || []).push(e); return a; }, {});

  return (
    <div className="fade-in">
      <div style={{display:'flex',alignItems:'center',gap:16,marginBottom:32}}>
        <button className="btn-icon" onClick={() => navigate('/documents')}><FiArrowLeft /></button>
        <div style={{flex:1}}>
          <h2 style={{fontSize:'1.5rem',fontWeight:700,background:'var(--gradient-hero)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>{doc.original_filename}</h2>
          <p style={{color:'var(--text-secondary)',fontSize:'0.9rem'}}>ID: {doc.id.substring(0,8)}...</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={handleReprocess}><FiRefreshCw /> Reprocess</button>
        <button className="btn btn-danger btn-sm" onClick={handleDelete}><FiTrash2 /> Delete</button>
      </div>

      <div className="stats-grid" style={{gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))'}}>
        <div className="stat-card primary"><div className="stat-label">Status</div><div style={{marginTop:8}}><span className={`badge ${doc.status}`}><span className="badge-dot"></span>{doc.status}</span></div></div>
        <div className="stat-card success"><div className="stat-label">Classification</div><div className="stat-value" style={{fontSize:'1.2rem',textTransform:'capitalize'}}>{cls?.doc_type?.replace('_',' ') || '—'}</div>{cls && <div className="stat-label" style={{marginTop:4}}>{(parseFloat(cls.confidence)*100).toFixed(1)}%</div>}</div>
        <div className="stat-card warning"><div className="stat-label">Entities</div><div className="stat-value" style={{fontSize:'1.5rem'}}>{entities.length}</div></div>
        <div className="stat-card info"><div className="stat-label">Time</div><div className="stat-value" style={{fontSize:'1.2rem'}}>{fmtTime(doc.processing_time_ms)}</div></div>
      </div>

      <div className="card" style={{marginBottom:24}}>
        <h3 style={{marginBottom:16}}>Document Info</h3>
        <div className="detail-grid">
          <div className="detail-item"><span className="detail-label">Type</span><span className="detail-value"><span className="file-type-badge">{doc.file_type}</span></span></div>
          <div className="detail-item"><span className="detail-label">Size</span><span className="detail-value">{fmtSize(doc.file_size)}</span></div>
          <div className="detail-item"><span className="detail-label">Uploaded</span><span className="detail-value">{new Date(doc.upload_date).toLocaleString()}</span></div>
          <div className="detail-item"><span className="detail-label">Model</span><span className="detail-value">{cls?.model_used || '—'}</span></div>
        </div>
      </div>

      <div style={{display:'flex',gap:4,marginBottom:24,borderBottom:'1px solid var(--border-color)'}}>
        {['entities','raw_text','processing_log'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{padding:'12px 24px',background:'transparent',border:'none',borderBottom:activeTab===tab?'2px solid var(--accent-primary)':'2px solid transparent',color:activeTab===tab?'var(--accent-primary-light)':'var(--text-muted)',fontSize:'0.9rem',fontWeight:600,fontFamily:'inherit',cursor:'pointer',textTransform:'capitalize'}}>{tab.replace(/_/g,' ')}</button>
        ))}
      </div>

      {activeTab === 'entities' && (
        <div className="card">
          {entities.length > 0 ? Object.entries(groups).map(([type, items]) => (
            <div key={type} style={{marginBottom:24}}>
              <h4 style={{fontSize:'0.85rem',fontWeight:600,textTransform:'capitalize',color:'var(--text-secondary)',marginBottom:10}}>{type.replace(/_/g,' ')} ({items.length})</h4>
              <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                {items.map((e,i) => <span key={i} className={`entity-tag ${e.entity_type}`}><span className="entity-type-label">{e.entity_type.replace(/_/g,' ')}</span>{e.entity_value}</span>)}
              </div>
            </div>
          )) : <div className="empty-state" style={{padding:'40px'}}><h3>No entities</h3></div>}
        </div>
      )}

      {activeTab === 'raw_text' && (
        <div className="card">
          <h3 style={{marginBottom:16}}>Extracted Text</h3>
          {doc.raw_text ? <div className="raw-text-block">{doc.raw_text}</div> : <p style={{color:'var(--text-muted)'}}>No text extracted.</p>}
        </div>
      )}

      {activeTab === 'processing_log' && (
        <div className="card">
          <h3 style={{marginBottom:20}}>Processing Timeline</h3>
          {logs.length > 0 ? (
            <div className="processing-timeline">
              {logs.map((log,i) => (
                <div key={i} className={`timeline-step ${log.status}`}>
                  <div className="step-name">{log.step_name.replace(/_/g,' ')} <span className={`badge ${log.status}`} style={{marginLeft:8}}>{log.status}</span></div>
                  <div className="step-meta">{log.duration_ms && `${log.duration_ms}ms`} {new Date(log.created_at).toLocaleTimeString()}</div>
                </div>
              ))}
            </div>
          ) : <p style={{color:'var(--text-muted)'}}>No logs.</p>}
        </div>
      )}

      {doc.error_message && (
        <div className="card" style={{marginTop:24,borderColor:'rgba(239,68,68,0.3)'}}>
          <h3 style={{color:'var(--accent-danger)',marginBottom:8}}>⚠️ Error</h3>
          <p style={{color:'var(--text-secondary)'}}>{doc.error_message}</p>
        </div>
      )}
    </div>
  );
}

export default DocumentDetail;

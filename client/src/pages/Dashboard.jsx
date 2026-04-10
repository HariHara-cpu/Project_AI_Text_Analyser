import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
} from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';
import { FiFileText, FiCheckCircle, FiClock, FiZap, FiTrendingUp, FiActivity, FiBarChart2 } from 'react-icons/fi';
import { getAnalyticsOverview, getTimeline, getDocuments } from '../services/api';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler);

function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [recentDocs, setRecentDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const results = await Promise.allSettled([
        getAnalyticsOverview(),
        getTimeline(),
        getDocuments(5, 0),
      ]);
      if (results[0].status === 'fulfilled') setOverview(results[0].value);
      if (results[1].status === 'fulfilled') setTimeline(results[1].value);
      if (results[2].status === 'fulfilled') setRecentDocs(results[2].value.documents || []);
    } catch (error) {
      console.error('Dashboard load error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p className="loading-text">Loading dashboard...</p>
      </div>
    );
  }

  const statusData = overview?.statusDistribution || [];
  const classificationData = overview?.classificationDistribution || [];
  const entityData = overview?.entityTypeDistribution || [];

  const completedCount = statusData.find(s => s.status === 'completed')?.count || 0;
  const processingCount = statusData.find(s => s.status === 'processing')?.count || 0;
  const failedCount = statusData.find(s => s.status === 'failed')?.count || 0;

  // Classification chart
  const classChartData = {
    labels: classificationData.map(c => c.doc_type.replace('_', ' ')),
    datasets: [{
      data: classificationData.map(c => parseInt(c.count)),
      backgroundColor: [
        'rgba(99, 102, 241, 0.8)',
        'rgba(139, 92, 246, 0.8)',
        'rgba(6, 182, 212, 0.8)',
        'rgba(16, 185, 129, 0.8)',
        'rgba(245, 158, 11, 0.8)',
        'rgba(236, 72, 153, 0.8)',
        'rgba(239, 68, 68, 0.8)',
        'rgba(100, 116, 139, 0.8)',
      ],
      borderWidth: 0,
      hoverOffset: 8,
    }],
  };

  // Entity distribution chart
  const entityChartData = {
    labels: entityData.map(e => e.entity_type.replace('_', ' ')),
    datasets: [{
      label: 'Extracted Entities',
      data: entityData.map(e => parseInt(e.count)),
      backgroundColor: 'rgba(99, 102, 241, 0.6)',
      borderColor: 'rgba(99, 102, 241, 1)',
      borderWidth: 1,
      borderRadius: 6,
      barPercentage: 0.6,
    }],
  };

  // Timeline chart
  const timelineChartData = {
    labels: timeline.map(t => new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
    datasets: [
      {
        label: 'Processed',
        data: timeline.map(t => parseInt(t.completed)),
        borderColor: 'rgba(16, 185, 129, 1)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
      {
        label: 'Failed',
        data: timeline.map(t => parseInt(t.failed)),
        borderColor: 'rgba(239, 68, 68, 1)',
        backgroundColor: 'rgba(239, 68, 68, 0.05)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: '#94a3b8',
          font: { family: 'Inter', size: 12 },
          padding: 16,
        },
      },
      tooltip: {
        backgroundColor: '#1a1f35',
        titleColor: '#f1f5f9',
        bodyColor: '#94a3b8',
        borderColor: 'rgba(99, 102, 241, 0.2)',
        borderWidth: 1,
        padding: 12,
        bodyFont: { family: 'Inter' },
        titleFont: { family: 'Inter', weight: 600 },
      },
    },
    scales: {
      x: {
        ticks: { color: '#64748b', font: { family: 'Inter', size: 11 } },
        grid: { color: 'rgba(99, 102, 241, 0.05)' },
      },
      y: {
        ticks: { color: '#64748b', font: { family: 'Inter', size: 11 } },
        grid: { color: 'rgba(99, 102, 241, 0.05)' },
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#94a3b8',
          font: { family: 'Inter', size: 12 },
          padding: 16,
          usePointStyle: true,
          pointStyleWidth: 10,
        },
      },
      tooltip: {
        backgroundColor: '#1a1f35',
        titleColor: '#f1f5f9',
        bodyColor: '#94a3b8',
        borderColor: 'rgba(99, 102, 241, 0.2)',
        borderWidth: 1,
        padding: 12,
      },
    },
    cutout: '65%',
  };

  const formatTime = (ms) => {
    if (!ms) return '0s';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <h2>Dashboard</h2>
        <p>Overview of your document intelligence pipeline</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-icon"><FiFileText /></div>
          <div className="stat-value">{overview?.totalDocuments || 0}</div>
          <div className="stat-label">Total Documents</div>
        </div>

        <div className="stat-card success">
          <div className="stat-icon"><FiCheckCircle /></div>
          <div className="stat-value">{completedCount}</div>
          <div className="stat-label">Successfully Processed</div>
        </div>

        <div className="stat-card warning">
          <div className="stat-icon"><FiClock /></div>
          <div className="stat-value">{formatTime(overview?.averageProcessingTime)}</div>
          <div className="stat-label">Avg Processing Time</div>
        </div>

        <div className="stat-card info">
          <div className="stat-icon"><FiZap /></div>
          <div className="stat-value">{entityData.reduce((sum, e) => sum + parseInt(e.count), 0)}</div>
          <div className="stat-label">Entities Extracted</div>
        </div>
      </div>

      {/* Charts */}
      <div className="charts-grid">
        <div className="chart-card">
          <h3><FiActivity style={{ marginRight: 8, verticalAlign: 'middle' }} />Document Classification</h3>
          <div className="chart-container">
            {classificationData.length > 0 ? (
              <Doughnut data={classChartData} options={doughnutOptions} />
            ) : (
              <div className="empty-state" style={{ padding: '40px 20px' }}>
                <p style={{ color: 'var(--text-muted)' }}>No classifications yet. Upload documents to get started.</p>
              </div>
            )}
          </div>
        </div>

        <div className="chart-card">
          <h3><FiBarChart2 style={{ marginRight: 8, verticalAlign: 'middle' }} />Entity Distribution</h3>
          <div className="chart-container">
            {entityData.length > 0 ? (
              <Bar data={entityChartData} options={chartOptions} />
            ) : (
              <div className="empty-state" style={{ padding: '40px 20px' }}>
                <p style={{ color: 'var(--text-muted)' }}>No entities extracted yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Timeline */}
      {timeline.length > 0 && (
        <div className="chart-card" style={{ marginBottom: 32 }}>
          <h3><FiTrendingUp style={{ marginRight: 8, verticalAlign: 'middle' }} />Processing Timeline (30 Days)</h3>
          <div className="chart-container">
            <Line data={timelineChartData} options={chartOptions} />
          </div>
        </div>
      )}

      {/* Recent Documents */}
      <div className="card">
        <div className="card-header">
          <h3>Recent Documents</h3>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/documents')}>View all →</button>
        </div>
        {recentDocs.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Filename</th>
                  <th>Type</th>
                  <th>Classification</th>
                  <th>Status</th>
                  <th>Entities</th>
                  <th>Uploaded</th>
                </tr>
              </thead>
              <tbody>
                {recentDocs.map((doc) => (
                  <tr key={doc.id} onClick={() => navigate(`/documents/${doc.id}`)} style={{ cursor: 'pointer' }}>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{doc.original_filename}</td>
                    <td><span className="file-type-badge">{doc.file_type.split('/')[1]?.toUpperCase() || doc.file_type}</span></td>
                    <td style={{ textTransform: 'capitalize' }}>{doc.classification?.replace('_', ' ') || '—'}</td>
                    <td><span className={`badge ${doc.status}`}><span className="badge-dot"></span>{doc.status}</span></td>
                    <td>{doc.entity_count || 0}</td>
                    <td>{new Date(doc.upload_date).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📄</div>
            <h3>No documents yet</h3>
            <p>Upload your first document to see it analyzed by our AI pipeline.</p>
            <button className="btn btn-primary" onClick={() => navigate('/upload')} style={{ marginTop: 20 }}>
              Upload Document
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;

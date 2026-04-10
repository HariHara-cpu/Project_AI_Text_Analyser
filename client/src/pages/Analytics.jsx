import { useEffect, useState } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler } from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';
import { FiTrendingUp, FiPieChart, FiBarChart2, FiList } from 'react-icons/fi';
import { getAnalyticsOverview, getTimeline, getRecentEntities } from '../services/api';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler);

const chartColors = ['rgba(99,102,241,0.8)','rgba(139,92,246,0.8)','rgba(6,182,212,0.8)','rgba(16,185,129,0.8)','rgba(245,158,11,0.8)','rgba(236,72,153,0.8)','rgba(239,68,68,0.8)','rgba(100,116,139,0.8)'];

const tooltipStyle = { backgroundColor:'#1a1f35', titleColor:'#f1f5f9', bodyColor:'#94a3b8', borderColor:'rgba(99,102,241,0.2)', borderWidth:1, padding:12 };
const scaleStyle = { ticks:{color:'#64748b',font:{family:'Inter',size:11}}, grid:{color:'rgba(99,102,241,0.05)'} };

function Analytics() {
  const [overview, setOverview] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [recentEntities, setRecentEntities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const results = await Promise.allSettled([getAnalyticsOverview(), getTimeline(), getRecentEntities(30)]);
        if (results[0].status === 'fulfilled') setOverview(results[0].value);
        if (results[1].status === 'fulfilled') setTimeline(results[1].value);
        if (results[2].status === 'fulfilled') setRecentEntities(results[2].value);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <div className="loading-container"><div className="spinner"></div><p className="loading-text">Loading analytics...</p></div>;

  const classDist = overview?.classificationDistribution || [];
  const entityDist = overview?.entityTypeDistribution || [];
  const statusDist = overview?.statusDistribution || [];

  const classChart = {
    labels: classDist.map(c => c.doc_type.replace(/_/g,' ')),
    datasets: [{ data: classDist.map(c => parseInt(c.count)), backgroundColor: chartColors, borderWidth: 0, hoverOffset: 8 }],
  };

  const entityChart = {
    labels: entityDist.map(e => e.entity_type.replace(/_/g,' ')),
    datasets: [{ label:'Count', data: entityDist.map(e => parseInt(e.count)), backgroundColor:'rgba(99,102,241,0.6)', borderColor:'rgba(99,102,241,1)', borderWidth:1, borderRadius:6, barPercentage:0.6 }],
  };

  const statusChart = {
    labels: statusDist.map(s => s.status),
    datasets: [{ data: statusDist.map(s => parseInt(s.count)), backgroundColor: statusDist.map(s => s.status==='completed'?'rgba(16,185,129,0.8)': s.status==='failed'?'rgba(239,68,68,0.8)': s.status==='processing'?'rgba(99,102,241,0.8)':'rgba(245,158,11,0.8)'), borderWidth:0 }],
  };

  const timelineChart = {
    labels: timeline.map(t => new Date(t.date).toLocaleDateString('en-US',{month:'short',day:'numeric'})),
    datasets: [
      { label:'Completed', data:timeline.map(t=>parseInt(t.completed)), borderColor:'rgba(16,185,129,1)', backgroundColor:'rgba(16,185,129,0.1)', fill:true, tension:0.4, pointRadius:4, pointHoverRadius:6 },
      { label:'Failed', data:timeline.map(t=>parseInt(t.failed)), borderColor:'rgba(239,68,68,1)', backgroundColor:'rgba(239,68,68,0.05)', fill:true, tension:0.4, pointRadius:4, pointHoverRadius:6 },
    ],
  };

  const doughnutOpts = { responsive:true, maintainAspectRatio:false, plugins:{legend:{position:'bottom',labels:{color:'#94a3b8',font:{family:'Inter',size:12},padding:16,usePointStyle:true}},tooltip:tooltipStyle}, cutout:'65%' };
  const barOpts = { responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false},tooltip:tooltipStyle}, scales:{x:scaleStyle,y:scaleStyle} };
  const lineOpts = { responsive:true, maintainAspectRatio:false, plugins:{legend:{labels:{color:'#94a3b8',font:{family:'Inter',size:12}}},tooltip:tooltipStyle}, scales:{x:scaleStyle,y:scaleStyle} };

  return (
    <div className="fade-in">
      <div className="page-header">
        <h2>Analytics</h2>
        <p>Deep insights into your document processing pipeline</p>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3><FiPieChart style={{marginRight:8,verticalAlign:'middle'}} />Classification Breakdown</h3>
          <div className="chart-container">{classDist.length > 0 ? <Doughnut data={classChart} options={doughnutOpts} /> : <p style={{color:'var(--text-muted)',textAlign:'center',paddingTop:60}}>No data yet</p>}</div>
        </div>
        <div className="chart-card">
          <h3><FiPieChart style={{marginRight:8,verticalAlign:'middle'}} />Status Distribution</h3>
          <div className="chart-container">{statusDist.length > 0 ? <Doughnut data={statusChart} options={doughnutOpts} /> : <p style={{color:'var(--text-muted)',textAlign:'center',paddingTop:60}}>No data yet</p>}</div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3><FiBarChart2 style={{marginRight:8,verticalAlign:'middle'}} />Entity Type Distribution</h3>
          <div className="chart-container">{entityDist.length > 0 ? <Bar data={entityChart} options={barOpts} /> : <p style={{color:'var(--text-muted)',textAlign:'center',paddingTop:60}}>No data yet</p>}</div>
        </div>
        <div className="chart-card">
          <h3><FiTrendingUp style={{marginRight:8,verticalAlign:'middle'}} />Processing Timeline</h3>
          <div className="chart-container">{timeline.length > 0 ? <Line data={timelineChart} options={lineOpts} /> : <p style={{color:'var(--text-muted)',textAlign:'center',paddingTop:60}}>No data yet</p>}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h3><FiList style={{marginRight:8}} />Recent Entity Extractions</h3></div>
        {recentEntities.length > 0 ? (
          <div className="table-container">
            <table>
              <thead><tr><th>Document</th><th>Entity Type</th><th>Value</th><th>Confidence</th></tr></thead>
              <tbody>
                {recentEntities.map((e,i) => (
                  <tr key={i}>
                    <td style={{maxWidth:200,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{e.original_filename}</td>
                    <td><span className={`entity-tag ${e.entity_type}`} style={{margin:0}}>{e.entity_type.replace(/_/g,' ')}</span></td>
                    <td>{e.entity_value}</td>
                    <td>{e.confidence ? `${(parseFloat(e.confidence)*100).toFixed(1)}%` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p style={{color:'var(--text-muted)',padding:20}}>No entities yet.</p>}
      </div>
    </div>
  );
}

export default Analytics;

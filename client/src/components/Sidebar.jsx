import { NavLink } from 'react-router-dom';
import { FiHome, FiUpload, FiFileText, FiBarChart2 } from 'react-icons/fi';

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <h1>
          <span className="logo-icon">🧠</span>
          <span>DocIntel AI</span>
        </h1>
        <p>Intelligent Document Analysis</p>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} end>
          <FiHome className="nav-icon" />
          <span>Dashboard</span>
        </NavLink>

        <NavLink to="/upload" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <FiUpload className="nav-icon" />
          <span>Upload</span>
        </NavLink>

        <NavLink to="/documents" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <FiFileText className="nav-icon" />
          <span>Documents</span>
        </NavLink>

        <NavLink to="/analytics" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <FiBarChart2 className="nav-icon" />
          <span>Analytics</span>
        </NavLink>
      </nav>

      <div style={{ padding: '0 24px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Powered by HuggingFace AI</p>
        <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '4px' }}>v1.0.0</p>
      </div>
    </aside>
  );
}

export default Sidebar;

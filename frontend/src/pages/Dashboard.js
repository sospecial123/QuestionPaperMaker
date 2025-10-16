import { useState, useEffect } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalQuestions: 0,
    totalPapers: 0,
    brandingSetup: false
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [questionsRes, papersRes, brandingRes] = await Promise.all([
        axios.get(`${API}/questions`),
        axios.get(`${API}/papers`),
        axios.get(`${API}/branding`)
      ]);

      setStats({
        totalQuestions: questionsRes.data.length,
        totalPapers: papersRes.data.length,
        brandingSetup: brandingRes.data.length > 0
      });
    } catch (error) {
      console.error("Error loading stats:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div data-testid="dashboard">
      <div className="card">
        <div className="card-header">
          <h2>Welcome to PTB Question Paper Generator</h2>
          <p>Manage questions, create papers, and export print-ready PDFs for Classes 2-10</p>
        </div>
      </div>

      <div className="grid grid-3">
        <div className="card" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
          <h3 style={{ fontSize: '48px', marginBottom: '8px' }}>{stats.totalQuestions}</h3>
          <p style={{ fontSize: '16px', opacity: 0.9 }}>Questions in Bank</p>
          <Link to="/question-bank" className="btn btn-secondary" style={{ marginTop: '16px' }} data-testid="view-questions">
            View Questions
          </Link>
        </div>

        <div className="card" style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: 'white' }}>
          <h3 style={{ fontSize: '48px', marginBottom: '8px' }}>{stats.totalPapers}</h3>
          <p style={{ fontSize: '16px', opacity: 0.9 }}>Papers Created</p>
          <Link to="/papers" className="btn btn-secondary" style={{ marginTop: '16px' }} data-testid="view-papers">
            View Papers
          </Link>
        </div>

        <div className="card" style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: 'white' }}>
          <h3 style={{ fontSize: '48px', marginBottom: '8px' }}>{stats.brandingSetup ? '✓' : '○'}</h3>
          <p style={{ fontSize: '16px', opacity: 0.9 }}>Branding Setup</p>
          <Link to="/branding" className="btn btn-secondary" style={{ marginTop: '16px' }} data-testid="setup-branding">
            {stats.brandingSetup ? 'Edit Branding' : 'Setup Branding'}
          </Link>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginTop: '32px' }}>
        <div className="card">
          <div className="card-header">
            <h2>Quick Actions</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Link to="/create-paper" className="btn btn-primary" data-testid="quick-create-paper">
              📝 Create New Paper
            </Link>
            <Link to="/question-bank" className="btn btn-secondary" data-testid="quick-add-question">
              ➕ Add Questions
            </Link>
            <Link to="/pdf-import" className="btn btn-secondary" data-testid="quick-import-pdf">
              📤 Import from PDF (OCR)
            </Link>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2>PTB Coverage</h2>
          </div>
          <p style={{ marginBottom: '16px', color: '#718096' }}>Supported classes and subjects:</p>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            <li style={{ padding: '8px 0', borderBottom: '1px solid #e2e8f0' }}>
              <strong>Classes:</strong> 2, 3, 4, 5, 6, 7, 8, 9, 10
            </li>
            <li style={{ padding: '8px 0', borderBottom: '1px solid #e2e8f0' }}>
              <strong>Subjects:</strong> English, Urdu, Mathematics, Sciences, Social Studies, Islamiat, Computer
            </li>
            <li style={{ padding: '8px 0' }}>
              <strong>Languages:</strong> English & Urdu (RTL support)
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Link } from "react-router-dom";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PapersList = () => {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Debug: Log the API URL
  console.log('BACKEND_URL:', BACKEND_URL);
  console.log('API:', API);

  useEffect(() => {
    loadPapers();
  }, []);

  const loadPapers = async () => {
    try {
      const res = await axios.get(`${API}/papers`);
      setPapers(res.data);
    } catch (error) {
      console.error("Error loading papers:", error);
      toast.error("Failed to load papers");
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = async (paperId, answerKey = false) => {
    try {
      toast.info(`Generating ${answerKey ? 'answer key' : 'question paper'} PDF...`);
      
      const res = await axios.get(`${API}/papers/${paperId}/export-pdf`, {
        params: { answer_key: answerKey },
        responseType: 'blob'
      });

      // Check if response is actually a PDF
      if (res.data && res.data.size > 0) {
        // Create blob with explicit PDF type
        const blob = new Blob([res.data], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        
        // Create download link
        const link = document.createElement('a');
        link.href = url;
        link.download = `paper_${paperId}_${answerKey ? 'answer_key' : 'questions'}.pdf`;
        link.style.display = 'none';
        
        // Add to document, click, and remove
        document.body.appendChild(link);
        link.click();
        
        // Cleanup after a short delay
        setTimeout(() => {
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
        }, 100);
        
        toast.success(`PDF downloaded! Check your Downloads folder.`);
      } else {
        throw new Error("Invalid PDF response");
      }
    } catch (error) {
      console.error("Error exporting PDF:", error);
      
      // Handle blob error responses
      if (error.response && error.response.data instanceof Blob) {
        const text = await error.response.data.text();
        try {
          const jsonError = JSON.parse(text);
          toast.error(jsonError.detail || "Failed to generate PDF");
        } catch {
          toast.error("Failed to generate PDF. Please try again.");
        }
      } else {
        toast.error(error.response?.data?.detail || error.message || "Failed to generate PDF");
      }
    }
  };

  if (loading) {
    return <div className="loading">Loading papers...</div>;
  }

  return (
    <div data-testid="papers-list">
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2>My Papers</h2>
            <p>{papers.length} papers created</p>
          </div>
          <Link to="/create-paper" className="btn btn-primary" data-testid="create-new-paper">
            📝 Create New Paper
          </Link>
        </div>

        {papers.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📄</div>
            <h3>No papers created yet</h3>
            <p>Start creating exam papers for your students</p>
            <Link to="/create-paper" className="btn btn-primary" data-testid="create-first-paper">
              Create First Paper
            </Link>
          </div>
        ) : (
          <div className="grid grid-2">
            {papers.map((paper) => (
              <div key={paper.id} className="card" style={{ background: 'linear-gradient(135deg, #f7fafc 0%, #edf2f7 100%)' }} data-testid={`paper-card-${paper.id}`}>
                <div style={{ marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>{paper.title}</h3>
                  <p style={{ fontSize: '14px', color: '#718096' }}>
                    {paper.exam_name} • Class {paper.class_level} • {paper.subject}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '12px', fontSize: '13px', marginBottom: '16px', flexWrap: 'wrap' }}>
                  <span className="badge badge-primary">{paper.total_marks} Marks</span>
                  <span className="badge badge-success">{paper.duration_minutes} min</span>
                  <span className="badge badge-warning">
                    {paper.sections.reduce((sum, s) => sum + s.questions.length, 0)} Questions
                  </span>
                  <span className="badge badge-secondary">{paper.creation_mode}</span>
                </div>

                <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
                  <p style={{ fontSize: '13px', color: '#718096', marginBottom: '12px' }}>Export Options:</p>
                  <div style={{ display: 'flex', gap: '8px', flexDirection: 'column' }}>
                    {/* Direct hardcoded URL for testing */}
                    <a 
                      href={`https://examcrafter-4.preview.emergentagent.com/api/papers/${paper.id}/export-pdf?answer_key=false`} 
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary" 
                      style={{ width: '100%', textDecoration: 'none', textAlign: 'center', display: 'block', padding: '10px' }}
                      data-testid={`view-questions-${paper.id}`}
                    >
                      👁️ Open Question Paper (New Tab)
                    </a>
                    <a 
                      href={`https://examcrafter-4.preview.emergentagent.com/api/papers/${paper.id}/export-pdf?answer_key=true`} 
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-success" 
                      style={{ width: '100%', textDecoration: 'none', textAlign: 'center', display: 'block', padding: '10px' }}
                      data-testid={`view-answers-${paper.id}`}
                    >
                      👁️ Open Answer Key (New Tab)
                    </a>
                    <a 
                      href={`https://examcrafter-4.preview.emergentagent.com/api/papers/${paper.id}/export-pdf?answer_key=false`} 
                      download={`${paper.title.replace(/\s+/g, '_')}_questions.pdf`}
                      className="btn btn-secondary" 
                      style={{ width: '100%', textDecoration: 'none', textAlign: 'center', display: 'block', padding: '10px' }}
                      data-testid={`download-questions-${paper.id}`}
                    >
                      ⬇️ Download Question Paper
                    </a>
                    <a 
                      href={`https://examcrafter-4.preview.emergentagent.com/api/papers/${paper.id}/export-pdf?answer_key=true`} 
                      download={`${paper.title.replace(/\s+/g, '_')}_answer_key.pdf`}
                      className="btn btn-secondary" 
                      style={{ width: '100%', textDecoration: 'none', textAlign: 'center', display: 'block', padding: '10px' }}
                      data-testid={`download-answers-${paper.id}`}
                    >
                      ⬇️ Download Answer Key
                    </a>
                    {/* Debug info */}
                    <div style={{ fontSize: '10px', color: '#999', marginTop: '8px', padding: '8px', background: '#f5f5f5', borderRadius: '4px' }}>
                      <strong>Test URL:</strong><br/>
                      <a href={`https://examcrafter-4.preview.emergentagent.com/api/papers/${paper.id}/export-pdf?answer_key=false`} target="_blank" rel="noopener noreferrer" style={{ wordBreak: 'break-all', fontSize: '9px' }}>
                        {`https://examcrafter-4.preview.emergentagent.com/api/papers/${paper.id}/export-pdf?answer_key=false`}
                      </a>
                    </div>
                  </div>
                </div>

                <p style={{ fontSize: '12px', color: '#a0aec0', marginTop: '12px' }}>
                  Created: {new Date(paper.created_at).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PapersList;

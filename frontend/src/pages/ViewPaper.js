import { useParams } from "react-router-dom";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const ViewPaper = () => {
  const { paperId, type } = useParams();
  const isAnswerKey = type === "answers";
  const pdfUrl = `${BACKEND_URL}/api/papers/${paperId}/export-pdf?answer_key=${isAnswerKey}`;

  return (
    <div data-testid="view-paper" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: 'white', padding: '16px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>{isAnswerKey ? "Answer Key" : "Question Paper"}</h2>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            className="btn btn-primary" 
            onClick={() => window.print()}
            data-testid="print-btn"
          >
            🖨️ Print
          </button>
          <a 
            href={pdfUrl} 
            download 
            className="btn btn-success"
            data-testid="download-btn"
          >
            💾 Download
          </a>
          <button 
            className="btn btn-secondary" 
            onClick={() => window.history.back()}
            data-testid="back-btn"
          >
            ← Back
          </button>
        </div>
      </div>
      
      <iframe
        src={pdfUrl}
        style={{ 
          flex: 1, 
          width: '100%', 
          border: 'none' 
        }}
        title={isAnswerKey ? "Answer Key" : "Question Paper"}
      />
    </div>
  );
};

export default ViewPaper;

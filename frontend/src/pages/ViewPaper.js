import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ViewPaper = () => {
  const { paperId, type } = useParams();
  const navigate = useNavigate();
  const isAnswerKey = type === "answers";
  
  const [paper, setPaper] = useState(null);
  const [branding, setBranding] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    loadPaper();
  }, [paperId]);

  const loadPaper = async () => {
    try {
      const paperRes = await axios.get(`${API}/papers/${paperId}`);
      setPaper(paperRes.data);
      
      if (paperRes.data.branding_id) {
        const brandingRes = await axios.get(`${API}/branding/${paperRes.data.branding_id}`);
        setBranding(brandingRes.data);
      }
    } catch (error) {
      console.error("Error loading paper:", error);
      toast.error("Failed to load paper");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    const url = `${API}/papers/${paperId}/export-pdf?answer_key=${isAnswerKey}`;
    window.open(url, '_blank');
  };

  const updateQuestion = (sectionIdx, questionIdx, field, value) => {
    const newPaper = { ...paper };
    newPaper.sections[sectionIdx].questions[questionIdx][field] = value;
    setPaper(newPaper);
  };

  const handleSave = async () => {
    try {
      await axios.put(`${API}/papers/${paperId}`, paper);
      toast.success("Paper updated successfully!");
      setIsEditing(false);
    } catch (error) {
      console.error("Error saving paper:", error);
      toast.error("Failed to save paper");
    }
  };

  if (loading) {
    return <div className="loading">Loading paper...</div>;
  }

  if (!paper) {
    return <div className="loading">Paper not found</div>;
  }

  return (
    <div data-testid="view-paper">
      {/* Control Bar - Don't print this */}
      <div className="no-print" style={{ background: 'white', padding: '16px', borderBottom: '2px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 100, boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>{isAnswerKey ? "Answer Key" : "Question Paper"}</h2>
          <div style={{ display: 'flex', gap: '12px' }}>
            {isEditing ? (
              <>
                <button className="btn btn-success" onClick={handleSave} data-testid="save-btn">
                  💾 Save Changes
                </button>
                <button className="btn btn-secondary" onClick={() => setIsEditing(false)} data-testid="cancel-edit-btn">
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-secondary" onClick={() => setIsEditing(true)} data-testid="edit-btn">
                  ✏️ Edit Paper
                </button>
                <button className="btn btn-primary" onClick={handlePrint} data-testid="print-btn">
                  🖨️ Print
                </button>
                <button className="btn btn-success" onClick={handleDownloadPDF} data-testid="download-pdf-btn">
                  📄 Download PDF
                </button>
                <button className="btn btn-secondary" onClick={() => navigate('/papers')} data-testid="back-btn">
                  ← Back
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Paper Content - This will be printed */}
      <div style={{ maxWidth: '210mm', margin: '20px auto', padding: '20mm', background: 'white', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', minHeight: '297mm' }}>
        
        {/* Header with Branding */}
        {branding && (
          <div style={{ textAlign: 'center', marginBottom: '30px', borderBottom: '2px solid #000', paddingBottom: '20px' }}>
            {branding.logo_url && (
              <img src={branding.logo_url} alt="School Logo" style={{ width: '80px', height: '80px', objectFit: 'contain', marginBottom: '10px' }} />
            )}
            <h1 style={{ fontSize: '24px', fontWeight: 'bold', margin: '10px 0' }}>{branding.school_name}</h1>
            {branding.school_address && (
              <p style={{ fontSize: '12px', margin: '5px 0' }}>{branding.school_address}</p>
            )}
            <div style={{ marginTop: '15px', fontSize: '14px' }}>
              {branding.header_line_1 && <p style={{ margin: '3px 0' }}>{branding.header_line_1}</p>}
              {branding.header_line_2 && <p style={{ margin: '3px 0' }}>{branding.header_line_2}</p>}
              {branding.header_line_3 && <p style={{ margin: '3px 0' }}>{branding.header_line_3}</p>}
              {branding.header_line_4 && <p style={{ margin: '3px 0' }}>{branding.header_line_4}</p>}
            </div>
          </div>
        )}

        {/* Paper Title */}
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>{paper.title}</h2>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '15px', fontSize: '14px' }}>
            <span><strong>Class:</strong> {paper.class_level}</span>
            <span><strong>Subject:</strong> {paper.subject}</span>
            <span><strong>Total Marks:</strong> {paper.total_marks}</span>
            <span><strong>Time:</strong> {paper.duration_minutes} minutes</span>
          </div>
        </div>

        {/* Sections and Questions */}
        {paper.sections.map((section, sIdx) => (
          <div key={sIdx} style={{ marginBottom: '30px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 'bold', borderBottom: '1px solid #333', paddingBottom: '8px', marginBottom: '15px' }}>
              {section.title}
            </h3>
            {section.instructions && (
              <p style={{ fontStyle: 'italic', marginBottom: '15px', fontSize: '13px' }}>{section.instructions}</p>
            )}

            {section.questions.map((q, qIdx) => (
              <div key={qIdx} style={{ marginBottom: '20px', pageBreakInside: 'avoid' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <strong>Q{q.number}.</strong>
                  <span style={{ fontSize: '12px', fontStyle: 'italic', color: '#666' }}>[{q.marks} marks]</span>
                </div>
                
                {isEditing ? (
                  <textarea
                    value={q.stem}
                    onChange={(e) => updateQuestion(sIdx, qIdx, 'stem', e.target.value)}
                    style={{ width: '100%', minHeight: '60px', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '14px', marginBottom: '10px' }}
                  />
                ) : (
                  <p style={{ marginBottom: '10px', lineHeight: '1.6' }}>{q.stem}</p>
                )}

                {/* MCQ Choices */}
                {q.choices && q.choices.length > 0 && (
                  <div style={{ marginLeft: '20px', marginBottom: '10px' }}>
                    {q.choices.map((choice, cIdx) => (
                      <div key={cIdx} style={{ marginBottom: '5px' }}>
                        {isEditing ? (
                          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <span><strong>{String.fromCharCode(65 + cIdx)})</strong></span>
                            <input
                              value={choice}
                              onChange={(e) => {
                                const newChoices = [...q.choices];
                                newChoices[cIdx] = e.target.value;
                                updateQuestion(sIdx, qIdx, 'choices', newChoices);
                              }}
                              style={{ flex: 1, padding: '4px 8px', border: '1px solid #ccc', borderRadius: '4px' }}
                            />
                          </div>
                        ) : (
                          <p><strong>{String.fromCharCode(65 + cIdx)})</strong> {choice}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Answer Key (if viewing answers) */}
                {isAnswerKey && (
                  <div style={{ background: '#f0f9ff', padding: '10px', marginTop: '10px', borderLeft: '3px solid #3b82f6', borderRadius: '4px' }}>
                    <strong style={{ color: '#1e40af' }}>Answer:</strong> {q.correct_answer}
                    {q.solution_explanation && (
                      <div style={{ marginTop: '8px' }}>
                        <strong style={{ color: '#1e40af' }}>Solution:</strong>
                        <p style={{ marginTop: '4px', fontSize: '13px' }}>{q.solution_explanation}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          body { margin: 0; padding: 0; }
          .no-print { display: none !important; }
          @page { size: A4; margin: 20mm; }
        }
      `}</style>
    </div>
  );
};

export default ViewPaper;

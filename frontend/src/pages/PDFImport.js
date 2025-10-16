import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PDFImport = () => {
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [extractedData, setExtractedData] = useState(null);
  const [selectedQuestions, setSelectedQuestions] = useState([]);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.pdf')) {
      toast.error("Please upload a PDF file");
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await axios.post(`${API}/questions/import-pdf`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000 // 60 second timeout for OCR
      });
      
      setExtractedData(res.data);
      setSelectedQuestions(res.data.extracted_questions.map((_, idx) => idx));
      toast.success(`Extracted ${res.data.extracted_questions.length} questions from PDF`);
    } catch (error) {
      console.error("Error uploading PDF:", error);
      toast.error(error.response?.data?.detail || "Failed to process PDF");
    } finally {
      setUploading(false);
    }
  };

  const toggleQuestionSelection = (idx) => {
    if (selectedQuestions.includes(idx)) {
      setSelectedQuestions(selectedQuestions.filter(i => i !== idx));
    } else {
      setSelectedQuestions([...selectedQuestions, idx]);
    }
  };

  const handleImportSelected = async () => {
    if (selectedQuestions.length === 0) {
      toast.error("Please select at least one question to import");
      return;
    }

    try {
      let successCount = 0;
      for (const idx of selectedQuestions) {
        const q = extractedData.extracted_questions[idx];
        
        // Basic question data - teacher should edit later
        const payload = {
          class_level: 5, // Default, teacher can edit
          subject: "General",
          chapter: q.chapter || "Unknown",
          difficulty: 3,
          question_type: q.question_type || "Short",
          stem: q.stem,
          choices: q.choices,
          correct_answer: "", // Teacher must fill
          marks: 1,
          language: "en",
          source_ref: q.page_ref ? `Page ${q.page_ref}` : ""
        };

        await axios.post(`${API}/questions`, payload);
        successCount++;
      }

      toast.success(`Imported ${successCount} questions successfully`);
      navigate('/question-bank');
    } catch (error) {
      console.error("Error importing questions:", error);
      toast.error("Failed to import questions");
    }
  };

  return (
    <div data-testid="pdf-import">
      <div className="card">
        <div className="card-header">
          <h2>Import Questions from PDF</h2>
          <p>Upload PTB PDF to extract questions using OCR (Urdu & English support)</p>
        </div>

        {/* Upload Section */}
        <div className="card" style={{ background: '#f7fafc', padding: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>📤</div>
          <h3 style={{ marginBottom: '12px' }}>Upload PTB PDF</h3>
          <p style={{ color: '#718096', marginBottom: '24px' }}>
            Select a PDF file containing PTB textbook questions or past papers
          </p>
          
          <label htmlFor="pdf-upload" className="btn btn-primary" style={{ cursor: 'pointer' }} data-testid="upload-pdf-btn">
            {uploading ? '⏳ Processing...' : '📄 Choose PDF File'}
          </label>
          <input id="pdf-upload" type="file" accept=".pdf" onChange={handleFileUpload} style={{ display: 'none' }} disabled={uploading} data-testid="pdf-file-input" />
          
          <p style={{ fontSize: '13px', color: '#718096', marginTop: '16px' }}>
            Supported: English & Urdu text with Tesseract OCR
          </p>
        </div>

        {/* Extracted Questions */}
        {extractedData && (
          <div style={{ marginTop: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3>Extracted Questions ({extractedData.extracted_questions.length})</h3>
                <p style={{ fontSize: '13px', color: '#718096' }}>Review and select questions to import into your question bank</p>
              </div>
              <button className="btn btn-success" onClick={handleImportSelected} disabled={selectedQuestions.length === 0} data-testid="import-selected-btn">
                ✓ Import {selectedQuestions.length} Selected
              </button>
            </div>

            {extractedData.extracted_questions.length === 0 ? (
              <div className="empty-state">
                <p>No questions could be extracted from this PDF. Try a different file or add questions manually.</p>
              </div>
            ) : (
              <div>
                {extractedData.extracted_questions.map((q, idx) => (
                  <div key={idx} className="card" style={{ marginBottom: '12px', background: selectedQuestions.includes(idx) ? '#e6fffa' : 'white', border: selectedQuestions.includes(idx) ? '2px solid #38b2ac' : '1px solid #e2e8f0' }} data-testid={`extracted-question-${idx}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                          <input type="checkbox" checked={selectedQuestions.includes(idx)} onChange={() => toggleQuestionSelection(idx)} data-testid={`select-question-${idx}`} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                          <span className="badge badge-primary">{q.question_type}</span>
                          {q.page_ref && <span className="badge badge-secondary">Page {q.page_ref}</span>}
                          <span className="badge badge-warning">Confidence: {Math.round(q.confidence * 100)}%</span>
                        </div>
                        <p style={{ marginLeft: '30px', lineHeight: '1.6' }}>{q.stem}</p>
                        {q.choices && q.choices.length > 0 && (
                          <ul style={{ marginLeft: '30px', marginTop: '8px' }}>
                            {q.choices.map((choice, cIdx) => (
                              <li key={cIdx}>{String.fromCharCode(65 + cIdx)}) {choice}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Extracted Text Preview */}
            <div className="card" style={{ marginTop: '32px', background: '#f7fafc' }}>
              <h3 style={{ marginBottom: '12px' }}>Raw Extracted Text (Preview)</h3>
              <div style={{ background: 'white', padding: '16px', borderRadius: '8px', maxHeight: '300px', overflowY: 'auto', fontFamily: 'monospace', fontSize: '12px', whiteSpace: 'pre-wrap' }}>
                {extractedData.text_content}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PDFImport;

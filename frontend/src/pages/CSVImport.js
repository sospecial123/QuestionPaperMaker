import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CSVImport = () => {
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [classLevel, setClassLevel] = useState(5);
  const [subject, setSubject] = useState("Mathematics");
  const [importResult, setImportResult] = useState(null);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file && file.name.endsWith('.csv')) {
      setSelectedFile(file);
      toast.success(`File selected: ${file.name}`);
    } else {
      toast.error("Please select a CSV file");
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      toast.error("Please select a CSV file first");
      return;
    }

    setUploading(true);
    setImportResult(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('class_level', classLevel);
      formData.append('subject', subject);

      const res = await axios.post(`${API}/questions/import-csv`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000 // 2 minute timeout
      });

      setImportResult(res.data);
      toast.success(`Successfully imported ${res.data.success_count} questions!`);
    } catch (error) {
      console.error("Error importing CSV:", error);
      toast.error(error.response?.data?.detail || "Failed to import CSV");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div data-testid="csv-import">
      <div className="card">
        <div className="card-header">
          <h2>Import Questions from CSV</h2>
          <p>Upload CSV files with chapter-wise questions to bulk import into question bank</p>
        </div>

        <div className="card" style={{ background: '#f7fafc', padding: '20px' }}>
          <h3 style={{ marginBottom: '16px' }}>CSV File Format</h3>
          <p style={{ fontSize: '13px', color: '#718096', marginBottom: '12px' }}>
            Your CSV must have these columns:
          </p>
          <div style={{ background: 'white', padding: '12px', borderRadius: '8px', fontSize: '12px', fontFamily: 'monospace', marginBottom: '16px' }}>
            chapter_no, chapter_title, exercise_no, question_no, question_type, difficulty, marks, statement, 
            option_a, option_b, option_c, option_d, correct_answer, solution_hint, source_page
          </div>
          
          <div style={{ fontSize: '13px' }}>
            <strong>Question Types:</strong> Short, MCQ, Long, FillBlanks, TrueFalse, Numericals, Diagram/Construction<br/>
            <strong>Difficulty Levels:</strong> Easy, Average, Hard, Very Hard
          </div>
        </div>

        <div className="grid grid-2" style={{ marginTop: '24px' }}>
          <div className="form-group">
            <label className="form-label">Class *</label>
            <select 
              className="form-select" 
              value={classLevel} 
              onChange={(e) => setClassLevel(e.target.value)}
              data-testid="input-class"
            >
              {[2,3,4,5,6,7,8,9,10].map(c => <option key={c} value={c}>Class {c}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Subject *</label>
            <input 
              className="form-input" 
              value={subject} 
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Mathematics"
              data-testid="input-subject"
            />
          </div>
        </div>

        <div className="form-group" style={{ marginTop: '24px' }}>
          <label className="form-label">Select CSV File *</label>
          <input 
            type="file" 
            accept=".csv" 
            onChange={handleFileSelect}
            className="form-input"
            data-testid="csv-file-input"
            disabled={uploading}
          />
          {selectedFile && (
            <p style={{ fontSize: '13px', color: '#48bb78', marginTop: '8px' }}>
              ✓ Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
            </p>
          )}
        </div>

        <div style={{ marginTop: '24px' }}>
          <button 
            className="btn btn-primary" 
            onClick={handleImport}
            disabled={uploading || !selectedFile}
            data-testid="import-csv-btn"
            style={{ padding: '12px 24px', fontSize: '16px' }}
          >
            {uploading ? '⏳ Importing...' : '📥 Import Questions from CSV'}
          </button>
        </div>

        {importResult && (
          <div className="card" style={{ marginTop: '24px', background: '#f0fdf4', border: '2px solid #86efac' }}>
            <h3 style={{ color: '#166534', marginBottom: '12px' }}>Import Results</h3>
            <div style={{ fontSize: '14px' }}>
              <p>✓ <strong>Successfully imported:</strong> {importResult.success_count} questions</p>
              {importResult.failed_count > 0 && (
                <p>✗ <strong>Failed:</strong> {importResult.failed_count} questions</p>
              )}
              <p><strong>Total processed:</strong> {importResult.success_count + importResult.failed_count} questions</p>
            </div>
            
            {importResult.sample_questions && importResult.sample_questions.length > 0 && (
              <div style={{ marginTop: '16px' }}>
                <strong>Sample of imported questions:</strong>
                <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
                  {importResult.sample_questions.slice(0, 5).map((q, idx) => (
                    <li key={idx} style={{ fontSize: '13px', marginBottom: '4px' }}>
                      {q.chapter} - {q.stem.substring(0, 60)}...
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header">
          <h2>Import Tips</h2>
        </div>
        <ul style={{ paddingLeft: '24px' }}>
          <li style={{ marginBottom: '8px' }}>Ensure your CSV has the correct column headers</li>
          <li style={{ marginBottom: '8px' }}>For MCQ questions, fill option_a, option_b, option_c, option_d columns</li>
          <li style={{ marginBottom: '8px' }}>Use proper difficulty levels: Easy, Average, Hard, Very Hard</li>
          <li style={{ marginBottom: '8px' }}>Question types must match: Short, MCQ, Long, FillBlanks, etc.</li>
          <li style={{ marginBottom: '8px' }}>The system will automatically create chapters based on chapter_no and chapter_title</li>
        </ul>
      </div>
    </div>
  );
};

export default CSVImport;

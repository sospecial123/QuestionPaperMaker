import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PaperCreator = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState("express"); // express or manual
  const [questions, setQuestions] = useState([]);
  const [brandingList, setBrandingList] = useState([]);
  
  const [paperData, setPaperData] = useState({
    title: "",
    class_level: 5,
    subject: "",
    exam_name: "",
    total_marks: 0,
    duration_minutes: 60,
    branding_id: ""
  });

  const [expressFilters, setExpressFilters] = useState({
    class_level: 5,
    subject: "",
    chapter: ""
  });

  const [sections, setSections] = useState([{
    title: "Section A",
    instructions: "Answer all questions",
    questions: []
  }]);

  const [availableQuestions, setAvailableQuestions] = useState([]);

  useEffect(() => {
    loadBranding();
  }, []);

  const loadBranding = async () => {
    try {
      const res = await axios.get(`${API}/branding`);
      setBrandingList(res.data);
      if (res.data.length > 0) {
        setPaperData(prev => ({ ...prev, branding_id: res.data[0].id }));
      }
    } catch (error) {
      console.error("Error loading branding:", error);
    }
  };

  const loadQuestionsForExpress = async () => {
    try {
      const params = {
        class_level: expressFilters.class_level,
        subject: expressFilters.subject
      };
      if (expressFilters.chapter) {
        params.chapter = expressFilters.chapter;
      }

      const res = await axios.get(`${API}/questions`, { params });
      setAvailableQuestions(res.data);
    } catch (error) {
      console.error("Error loading questions:", error);
      toast.error("Failed to load questions");
    }
  };

  const handleExpressGenerate = async () => {
    if (!paperData.title || !paperData.subject || !paperData.exam_name) {
      toast.error("Please fill all required fields");
      return;
    }

    await loadQuestionsForExpress();
    
    if (availableQuestions.length === 0) {
      toast.error("No questions found for selected filters");
      return;
    }

    // Auto-select questions (simple algorithm)
    const selectedQuestions = availableQuestions.slice(0, 10).map((q, idx) => ({
      number: idx + 1,
      stem: q.stem,
      choices: q.choices,
      question_type: q.question_type,
      marks: q.marks,
      correct_answer: q.correct_answer,
      solution_explanation: q.solution_explanation
    }));

    const totalMarks = selectedQuestions.reduce((sum, q) => sum + q.marks, 0);

    setSections([{
      title: "Section A",
      instructions: "Answer all questions",
      questions: selectedQuestions
    }]);

    setPaperData(prev => ({ ...prev, total_marks: totalMarks }));
    toast.success(`Paper generated with ${selectedQuestions.length} questions`);
  };

  const addSection = () => {
    setSections([...sections, {
      title: `Section ${String.fromCharCode(65 + sections.length)}`,
      instructions: "Answer all questions",
      questions: []
    }]);
  };

  const addQuestionToSection = (sectionIdx) => {
    const newSections = [...sections];
    newSections[sectionIdx].questions.push({
      number: newSections[sectionIdx].questions.length + 1,
      stem: "",
      choices: null,
      question_type: "Short",
      marks: 1,
      correct_answer: "",
      solution_explanation: ""
    });
    setSections(newSections);
  };

  const updateQuestion = (sectionIdx, questionIdx, field, value) => {
    const newSections = [...sections];
    newSections[sectionIdx].questions[questionIdx][field] = value;
    setSections(newSections);
    
    // Recalculate total marks
    const totalMarks = newSections.reduce((sum, section) => 
      sum + section.questions.reduce((qSum, q) => qSum + (parseFloat(q.marks) || 0), 0), 0
    );
    setPaperData(prev => ({ ...prev, total_marks: totalMarks }));
  };

  const removeQuestion = (sectionIdx, questionIdx) => {
    const newSections = [...sections];
    newSections[sectionIdx].questions.splice(questionIdx, 1);
    setSections(newSections);
  };

  const handleSavePaper = async () => {
    if (!paperData.title || !paperData.subject || !paperData.exam_name) {
      toast.error("Please fill all required fields");
      return;
    }

    if (sections.every(s => s.questions.length === 0)) {
      toast.error("Please add at least one question");
      return;
    }

    try {
      const payload = {
        ...paperData,
        class_level: parseInt(paperData.class_level),
        total_marks: parseFloat(paperData.total_marks),
        duration_minutes: parseInt(paperData.duration_minutes),
        creation_mode: mode,
        sections: sections
      };

      const res = await axios.post(`${API}/papers`, payload);
      toast.success("Paper created successfully!");
      navigate('/papers');
    } catch (error) {
      console.error("Error saving paper:", error);
      toast.error("Failed to save paper");
    }
  };

  return (
    <div data-testid="paper-creator">
      <div className="card">
        <div className="card-header">
          <h2>Create Question Paper</h2>
          <p>Design your exam paper with Express or Manual mode</p>
        </div>

        {/* Mode Selection */}
        <div style={{ marginBottom: '24px' }}>
          <label className="form-label">Creation Mode</label>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className={`btn ${mode === 'express' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setMode('express')} data-testid="mode-express">
              ⚡ Express Mode
            </button>
            <button className={`btn ${mode === 'manual' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setMode('manual')} data-testid="mode-manual">
              ✍️ Manual Mode
            </button>
          </div>
          <p style={{ fontSize: '13px', color: '#718096', marginTop: '8px' }}>
            {mode === 'express' ? 'Quickly generate papers from selected chapters' : 'Build paper question by question with full control'}
          </p>
        </div>

        {/* Paper Details */}
        <div className="grid grid-2" style={{ marginBottom: '24px' }}>
          <div className="form-group">
            <label className="form-label">Paper Title *</label>
            <input className="form-input" value={paperData.title} onChange={(e) => setPaperData({...paperData, title: e.target.value})} placeholder="e.g., Mid-Term Examination" required data-testid="input-title" />
          </div>

          <div className="form-group">
            <label className="form-label">Exam Name *</label>
            <input className="form-input" value={paperData.exam_name} onChange={(e) => setPaperData({...paperData, exam_name: e.target.value})} placeholder="e.g., Mid-Term" required data-testid="input-exam-name" />
          </div>

          <div className="form-group">
            <label className="form-label">Class *</label>
            <select className="form-select" value={paperData.class_level} onChange={(e) => setPaperData({...paperData, class_level: e.target.value})} required data-testid="input-class">
              {[2,3,4,5,6,7,8,9,10].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Subject *</label>
            <input className="form-input" value={paperData.subject} onChange={(e) => setPaperData({...paperData, subject: e.target.value})} required data-testid="input-subject" />
          </div>

          <div className="form-group">
            <label className="form-label">Duration (minutes)</label>
            <input type="number" className="form-input" value={paperData.duration_minutes} onChange={(e) => setPaperData({...paperData, duration_minutes: e.target.value})} data-testid="input-duration" />
          </div>

          <div className="form-group">
            <label className="form-label">Branding</label>
            <select className="form-select" value={paperData.branding_id} onChange={(e) => setPaperData({...paperData, branding_id: e.target.value})} data-testid="input-branding">
              <option value="">No Branding</option>
              {brandingList.map(b => <option key={b.id} value={b.id}>{b.school_name}</option>)}
            </select>
          </div>
        </div>

        {/* Express Mode Filters */}
        {mode === 'express' && (
          <div className="card" style={{ background: '#f7fafc', padding: '20px', marginBottom: '24px' }}>
            <h3 style={{ marginBottom: '16px' }}>Quick Generation Filters</h3>
            <div className="grid grid-3">
              <div className="form-group">
                <label className="form-label">Class</label>
                <select className="form-select" value={expressFilters.class_level} onChange={(e) => setExpressFilters({...expressFilters, class_level: e.target.value})} data-testid="express-class">
                  {[2,3,4,5,6,7,8,9,10].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Subject</label>
                <input className="form-input" value={expressFilters.subject} onChange={(e) => setExpressFilters({...expressFilters, subject: e.target.value})} data-testid="express-subject" />
              </div>
              <div className="form-group">
                <label className="form-label">Chapter (optional)</label>
                <input className="form-input" value={expressFilters.chapter} onChange={(e) => setExpressFilters({...expressFilters, chapter: e.target.value})} data-testid="express-chapter" />
              </div>
            </div>
            <button className="btn btn-success" onClick={handleExpressGenerate} data-testid="generate-express-btn">
              ⚡ Auto-Generate Paper
            </button>
          </div>
        )}

        {/* Sections */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3>Paper Sections</h3>
            {mode === 'manual' && (
              <button className="btn btn-secondary" onClick={addSection} data-testid="add-section-btn">
                ➕ Add Section
              </button>
            )}
          </div>

          {sections.map((section, sIdx) => (
            <div key={sIdx} className="card" style={{ background: '#f7fafc', marginBottom: '16px' }} data-testid={`section-${sIdx}`}>
              <h4>{section.title}</h4>
              <p style={{ fontSize: '13px', color: '#718096', marginBottom: '16px' }}>{section.instructions}</p>
              
              {section.questions.map((q, qIdx) => (
                <div key={qIdx} className="card" style={{ marginBottom: '12px', background: 'white' }} data-testid={`section-${sIdx}-question-${qIdx}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
                    <strong>Q{q.number}</strong>
                    {mode === 'manual' && (
                      <button className="btn btn-danger" style={{ padding: '4px 12px', fontSize: '12px' }} onClick={() => removeQuestion(sIdx, qIdx)} data-testid={`remove-question-${sIdx}-${qIdx}`}>
                        Remove
                      </button>
                    )}
                  </div>
                  
                  {mode === 'manual' ? (
                    <div>
                      <textarea className="form-textarea" placeholder="Question text" value={q.stem} onChange={(e) => updateQuestion(sIdx, qIdx, 'stem', e.target.value)} data-testid={`question-stem-${sIdx}-${qIdx}`} />
                      <div className="grid grid-2" style={{ marginTop: '12px' }}>
                        <input type="number" step="0.5" className="form-input" placeholder="Marks" value={q.marks} onChange={(e) => updateQuestion(sIdx, qIdx, 'marks', parseFloat(e.target.value))} data-testid={`question-marks-${sIdx}-${qIdx}`} />
                        <input className="form-input" placeholder="Correct Answer" value={q.correct_answer} onChange={(e) => updateQuestion(sIdx, qIdx, 'correct_answer', e.target.value)} data-testid={`question-answer-${sIdx}-${qIdx}`} />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p>{q.stem}</p>
                      {q.choices && (
                        <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
                          {q.choices.map((c, i) => <li key={i}>{String.fromCharCode(65+i)}) {c}</li>)}
                        </ul>
                      )}
                      <p style={{ fontSize: '13px', color: '#718096', marginTop: '8px' }}>Marks: {q.marks}</p>
                    </div>
                  )}
                </div>
              ))}

              {mode === 'manual' && (
                <button className="btn btn-secondary" style={{ marginTop: '8px' }} onClick={() => addQuestionToSection(sIdx)} data-testid={`add-question-section-${sIdx}`}>
                  ➕ Add Question to {section.title}
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="card" style={{ background: '#edf2f7', marginTop: '24px' }}>
          <h3>Paper Summary</h3>
          <p><strong>Total Questions:</strong> {sections.reduce((sum, s) => sum + s.questions.length, 0)}</p>
          <p><strong>Total Marks:</strong> {paperData.total_marks}</p>
          <p><strong>Duration:</strong> {paperData.duration_minutes} minutes</p>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/')} data-testid="cancel-paper-btn">
            Cancel
          </button>
          <button className="btn btn-success" onClick={handleSavePaper} data-testid="save-paper-btn">
            💾 Save Paper
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaperCreator;

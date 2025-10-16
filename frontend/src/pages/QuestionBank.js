import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const QuestionBank = () => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [filters, setFilters] = useState({
    class_level: "",
    subject: "",
    chapter: "",
    question_type: "",
    language: ""
  });

  const [formData, setFormData] = useState({
    class_level: 5,
    subject: "",
    chapter: "",
    topic: "",
    learning_outcome: "",
    difficulty: 3,
    question_type: "MCQ",
    stem: "",
    choices: ["", "", "", ""],
    correct_answer: "",
    solution_explanation: "",
    marks: 1,
    language: "en",
    source_ref: "",
    tags: []
  });

  const questionTypes = ["MCQ", "Short", "Long", "Fill-in-the-blank", "True/False", "Numericals"];
  const languages = [{value: "en", label: "English"}, {value: "ur", label: "Urdu"}, {value: "both", label: "Both"}];

  useEffect(() => {
    loadQuestions();
  }, [filters]);

  const loadQuestions = async () => {
    try {
      const params = {};
      if (filters.class_level) params.class_level = filters.class_level;
      if (filters.subject) params.subject = filters.subject;
      if (filters.chapter) params.chapter = filters.chapter;
      if (filters.question_type) params.question_type = filters.question_type;
      if (filters.language) params.language = filters.language;

      const res = await axios.get(`${API}/questions`, { params });
      setQuestions(res.data);
    } catch (error) {
      console.error("Error loading questions:", error);
      toast.error("Failed to load questions");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const payload = {
        ...formData,
        class_level: parseInt(formData.class_level),
        difficulty: parseInt(formData.difficulty),
        marks: parseFloat(formData.marks),
        choices: formData.question_type === "MCQ" ? formData.choices : null
      };

      if (editingQuestion) {
        await axios.put(`${API}/questions/${editingQuestion.id}`, payload);
        toast.success("Question updated successfully");
      } else {
        await axios.post(`${API}/questions`, payload);
        toast.success("Question added successfully");
      }

      setShowAddModal(false);
      setEditingQuestion(null);
      resetForm();
      loadQuestions();
    } catch (error) {
      console.error("Error saving question:", error);
      toast.error("Failed to save question");
    }
  };

  const handleDelete = async (questionId) => {
    if (!window.confirm("Are you sure you want to delete this question?")) return;

    try {
      await axios.delete(`${API}/questions/${questionId}`);
      toast.success("Question deleted successfully");
      loadQuestions();
    } catch (error) {
      console.error("Error deleting question:", error);
      toast.error("Failed to delete question");
    }
  };

  const handleEdit = (question) => {
    setEditingQuestion(question);
    setFormData({
      class_level: question.class_level,
      subject: question.subject,
      chapter: question.chapter,
      topic: question.topic || "",
      learning_outcome: question.learning_outcome || "",
      difficulty: question.difficulty,
      question_type: question.question_type,
      stem: question.stem,
      choices: question.choices || ["", "", "", ""],
      correct_answer: question.correct_answer,
      solution_explanation: question.solution_explanation || "",
      marks: question.marks,
      language: question.language,
      source_ref: question.source_ref || "",
      tags: question.tags || []
    });
    setShowAddModal(true);
  };

  const resetForm = () => {
    setFormData({
      class_level: 5,
      subject: "",
      chapter: "",
      topic: "",
      learning_outcome: "",
      difficulty: 3,
      question_type: "MCQ",
      stem: "",
      choices: ["", "", "", ""],
      correct_answer: "",
      solution_explanation: "",
      marks: 1,
      language: "en",
      source_ref: "",
      tags: []
    });
  };

  if (loading) {
    return <div className="loading">Loading questions...</div>;
  }

  return (
    <div data-testid="question-bank">
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2>Question Bank</h2>
            <p>{questions.length} questions available</p>
          </div>
          <button className="btn btn-primary" onClick={() => { resetForm(); setShowAddModal(true); }} data-testid="add-question-btn">
            ➕ Add Question
          </button>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
          <select className="form-select" style={{ flex: '1', minWidth: '150px' }} value={filters.class_level} onChange={(e) => setFilters({...filters, class_level: e.target.value})} data-testid="filter-class">
            <option value="">All Classes</option>
            {[2,3,4,5,6,7,8,9,10].map(c => <option key={c} value={c}>Class {c}</option>)}
          </select>
          <input className="form-input" style={{ flex: '1', minWidth: '150px' }} placeholder="Filter by subject" value={filters.subject} onChange={(e) => setFilters({...filters, subject: e.target.value})} data-testid="filter-subject" />
          <input className="form-input" style={{ flex: '1', minWidth: '150px' }} placeholder="Filter by chapter" value={filters.chapter} onChange={(e) => setFilters({...filters, chapter: e.target.value})} data-testid="filter-chapter" />
          <select className="form-select" style={{ flex: '1', minWidth: '150px' }} value={filters.question_type} onChange={(e) => setFilters({...filters, question_type: e.target.value})} data-testid="filter-type">
            <option value="">All Types</option>
            {questionTypes.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        {/* Questions List */}
        {questions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📚</div>
            <h3>No questions yet</h3>
            <p>Start building your question bank by adding questions or importing from PDF</p>
            <button className="btn btn-primary" onClick={() => setShowAddModal(true)} data-testid="add-first-question">
              Add First Question
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Subject</th>
                  <th>Chapter</th>
                  <th>Type</th>
                  <th>Question</th>
                  <th>Marks</th>
                  <th>Language</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {questions.map((q) => (
                  <tr key={q.id} data-testid={`question-row-${q.id}`}>
                    <td>{q.class_level}</td>
                    <td>{q.subject}</td>
                    <td>{q.chapter}</td>
                    <td><span className="badge badge-primary">{q.question_type}</span></td>
                    <td className={q.language === 'ur' || q.language === 'both' ? 'urdu-text' : ''}>
                      {q.stem.substring(0, 80)}{q.stem.length > 80 ? '...' : ''}
                    </td>
                    <td>{q.marks}</td>
                    <td><span className="badge badge-success">{q.language.toUpperCase()}</span></td>
                    <td>
                      <button className="btn btn-secondary" style={{ padding: '6px 12px', marginRight: '8px' }} onClick={() => handleEdit(q)} data-testid={`edit-question-${q.id}`}>
                        Edit
                      </button>
                      <button className="btn btn-danger" style={{ padding: '6px 12px' }} onClick={() => handleDelete(q.id)} data-testid={`delete-question-${q.id}`}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }} onClick={() => setShowAddModal(false)}>
          <div className="modal-content" style={{ background: 'white', borderRadius: '12px', padding: '32px', maxWidth: '800px', width: '90%', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()} data-testid="question-modal">
            <h2 style={{ marginBottom: '24px' }}>{editingQuestion ? 'Edit Question' : 'Add New Question'}</h2>
            
            <form onSubmit={handleSubmit}>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Class *</label>
                  <select className="form-select" value={formData.class_level} onChange={(e) => setFormData({...formData, class_level: e.target.value})} required data-testid="input-class">
                    {[2,3,4,5,6,7,8,9,10].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Subject *</label>
                  <input className="form-input" value={formData.subject} onChange={(e) => setFormData({...formData, subject: e.target.value})} required data-testid="input-subject" />
                </div>
              </div>

              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Chapter *</label>
                  <input className="form-input" value={formData.chapter} onChange={(e) => setFormData({...formData, chapter: e.target.value})} required data-testid="input-chapter" />
                </div>

                <div className="form-group">
                  <label className="form-label">Topic</label>
                  <input className="form-input" value={formData.topic} onChange={(e) => setFormData({...formData, topic: e.target.value})} data-testid="input-topic" />
                </div>
              </div>

              <div className="grid grid-3">
                <div className="form-group">
                  <label className="form-label">Question Type *</label>
                  <select className="form-select" value={formData.question_type} onChange={(e) => setFormData({...formData, question_type: e.target.value})} required data-testid="input-type">
                    {questionTypes.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Difficulty (1-5)</label>
                  <input type="number" className="form-input" min="1" max="5" value={formData.difficulty} onChange={(e) => setFormData({...formData, difficulty: e.target.value})} data-testid="input-difficulty" />
                </div>

                <div className="form-group">
                  <label className="form-label">Marks *</label>
                  <input type="number" step="0.5" className="form-input" value={formData.marks} onChange={(e) => setFormData({...formData, marks: e.target.value})} required data-testid="input-marks" />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Language *</label>
                <select className="form-select" value={formData.language} onChange={(e) => setFormData({...formData, language: e.target.value})} required data-testid="input-language">
                  {languages.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Question Stem *</label>
                <textarea className="form-textarea" value={formData.stem} onChange={(e) => setFormData({...formData, stem: e.target.value})} required placeholder="Enter the question text" data-testid="input-stem" style={{ fontFamily: formData.language === 'ur' || formData.language === 'both' ? "'Noto Nastaliq Urdu', serif" : "'Inter', sans-serif", direction: formData.language === 'ur' ? 'rtl' : 'ltr' }} />
              </div>

              {formData.question_type === "MCQ" && (
                <div className="form-group">
                  <label className="form-label">Choices (MCQ)</label>
                  {formData.choices.map((choice, idx) => (
                    <input key={idx} className="form-input" style={{ marginBottom: '8px' }} placeholder={`Choice ${String.fromCharCode(65 + idx)}`} value={choice} onChange={(e) => {
                      const newChoices = [...formData.choices];
                      newChoices[idx] = e.target.value;
                      setFormData({...formData, choices: newChoices});
                    }} data-testid={`input-choice-${idx}`} />
                  ))}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Correct Answer *</label>
                <input className="form-input" value={formData.correct_answer} onChange={(e) => setFormData({...formData, correct_answer: e.target.value})} required placeholder="Enter correct answer" data-testid="input-answer" />
              </div>

              <div className="form-group">
                <label className="form-label">Solution Explanation</label>
                <textarea className="form-textarea" value={formData.solution_explanation} onChange={(e) => setFormData({...formData, solution_explanation: e.target.value})} placeholder="Explain the solution (for answer key)" data-testid="input-solution" />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowAddModal(false); setEditingQuestion(null); resetForm(); }} data-testid="cancel-btn">
                  Cancel
                </button>
                <button type="submit" className="btn btn-success" data-testid="save-question-btn">
                  {editingQuestion ? 'Update Question' : 'Add Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionBank;

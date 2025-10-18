import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const BrandingSettings = () => {
  const [brandingList, setBrandingList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  
  const [formData, setFormData] = useState({
    school_name: "",
    school_address: "",
    logo_url: "",
    header_line_1: "",
    header_line_2: "",
    header_line_3: "",
    header_line_4: ""
  });

  useEffect(() => {
    loadBranding();
  }, []);

  const loadBranding = async () => {
    try {
      const res = await axios.get(`${API}/branding`);
      setBrandingList(res.data);
    } catch (error) {
      console.error("Error loading branding:", error);
      toast.error("Failed to load branding settings");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingId) {
        await axios.put(`${API}/branding/${editingId}`, formData);
        toast.success("Branding updated successfully");
      } else {
        await axios.post(`${API}/branding`, formData);
        toast.success("Branding created successfully");
      }

      setShowAddModal(false);
      setEditingId(null);
      resetForm();
      loadBranding();
    } catch (error) {
      console.error("Error saving branding:", error);
      toast.error("Failed to save branding");
    }
  };

  const handleDelete = async (brandingId) => {
    if (!window.confirm("Are you sure you want to delete this branding? This action cannot be undone.")) {
      return;
    }

    try {
      await axios.delete(`${API}/branding/${brandingId}`);
      toast.success("Branding deleted successfully");
      loadBranding();
    } catch (error) {
      console.error("Error deleting branding:", error);
      toast.error("Failed to delete branding");
    }
  };

  const handleEdit = (branding) => {
    setEditingId(branding.id);
    setFormData({
      school_name: branding.school_name,
      school_address: branding.school_address || "",
      logo_url: branding.logo_url || "",
      header_line_1: branding.header_line_1 || "",
      header_line_2: branding.header_line_2 || "",
      header_line_3: branding.header_line_3 || "",
      header_line_4: branding.header_line_4 || ""
    });
    setShowAddModal(true);
  };

  const resetForm = () => {
    setFormData({
      school_name: "",
      school_address: "",
      logo_url: "",
      header_line_1: "",
      header_line_2: "",
      header_line_3: "",
      header_line_4: ""
    });
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formDataUpload = new FormData();
    formDataUpload.append('file', file);

    try {
      const res = await axios.post(`${API}/upload`, formDataUpload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setFormData({ ...formData, logo_url: `${BACKEND_URL}${res.data.url}` });
      toast.success("Logo uploaded successfully");
    } catch (error) {
      console.error("Error uploading logo:", error);
      toast.error("Failed to upload logo");
    }
  };

  if (loading) {
    return <div className="loading">Loading branding settings...</div>;
  }

  return (
    <div data-testid="branding-settings">
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2>Branding Settings</h2>
            <p>Configure school logo, name, and exam paper headers</p>
          </div>
          <button className="btn btn-primary" onClick={() => { resetForm(); setShowAddModal(true); }} data-testid="add-branding-btn">
            ➕ Add Branding
          </button>
        </div>

        {brandingList.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🎨</div>
            <h3>No branding configured</h3>
            <p>Set up your school's branding to customize exam papers</p>
            <button className="btn btn-primary" onClick={() => setShowAddModal(true)} data-testid="add-first-branding">
              Setup Branding
            </button>
          </div>
        ) : (
          <div className="grid grid-2">
            {brandingList.map((branding) => (
              <div key={branding.id} className="card" style={{ background: '#f7fafc' }} data-testid={`branding-card-${branding.id}`}>
                {branding.logo_url && (
                  <img src={branding.logo_url} alt="School Logo" style={{ width: '80px', height: '80px', objectFit: 'contain', marginBottom: '12px' }} />
                )}
                <h3 style={{ marginBottom: '8px' }}>{branding.school_name}</h3>
                <p style={{ fontSize: '13px', color: '#718096', marginBottom: '12px' }}>{branding.school_address}</p>
                
                <div style={{ fontSize: '13px', marginBottom: '12px', borderTop: '1px solid #e2e8f0', paddingTop: '12px' }}>
                  <p><strong>Header Line 1:</strong> {branding.header_line_1 || 'Not set'}</p>
                  <p><strong>Header Line 2:</strong> {branding.header_line_2 || 'Not set'}</p>
                  <p><strong>Header Line 3:</strong> {branding.header_line_3 || 'Not set'}</p>
                  <p><strong>Header Line 4:</strong> {branding.header_line_4 || 'Not set'}</p>
                </div>

                <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                  <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => handleEdit(branding)} data-testid={`edit-branding-${branding.id}`}>
                    ✏️ Edit
                  </button>
                  <button className="btn btn-danger" style={{ flex: 1 }} onClick={() => handleDelete(branding.id)} data-testid={`delete-branding-${branding.id}`}>
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }} onClick={() => setShowAddModal(false)}>
          <div className="modal-content" style={{ background: 'white', borderRadius: '12px', padding: '32px', maxWidth: '700px', width: '90%', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()} data-testid="branding-modal">
            <h2 style={{ marginBottom: '24px' }}>{editingId ? 'Edit Branding' : 'Add New Branding'}</h2>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">School Name *</label>
                <input className="form-input" value={formData.school_name} onChange={(e) => setFormData({...formData, school_name: e.target.value})} required data-testid="input-school-name" />
              </div>

              <div className="form-group">
                <label className="form-label">School Address</label>
                <textarea className="form-textarea" style={{ minHeight: '60px' }} value={formData.school_address} onChange={(e) => setFormData({...formData, school_address: e.target.value})} placeholder="Full address with phone/website" data-testid="input-school-address" />
              </div>

              <div className="form-group">
                <label className="form-label">School Logo</label>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="form-input" data-testid="input-logo-upload" />
                {formData.logo_url && (
                  <div style={{ marginTop: '12px' }}>
                    <img src={formData.logo_url} alt="Preview" style={{ width: '100px', height: '100px', objectFit: 'contain', border: '1px solid #e2e8f0', borderRadius: '8px' }} />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Header Line 1 (e.g., Exam Name)</label>
                <input className="form-input" value={formData.header_line_1} onChange={(e) => setFormData({...formData, header_line_1: e.target.value})} placeholder="Mid-Term Examination 2025" data-testid="input-header-1" />
              </div>

              <div className="form-group">
                <label className="form-label">Header Line 2 (e.g., Class/Section)</label>
                <input className="form-input" value={formData.header_line_2} onChange={(e) => setFormData({...formData, header_line_2: e.target.value})} placeholder="Class: ___ Section: ___" data-testid="input-header-2" />
              </div>

              <div className="form-group">
                <label className="form-label">Header Line 3 (e.g., Marks/Time)</label>
                <input className="form-input" value={formData.header_line_3} onChange={(e) => setFormData({...formData, header_line_3: e.target.value})} placeholder="Total Marks: ___ Time Allowed: ___ minutes" data-testid="input-header-3" />
              </div>

              <div className="form-group">
                <label className="form-label">Header Line 4 (e.g., Date)</label>
                <input className="form-input" value={formData.header_line_4} onChange={(e) => setFormData({...formData, header_line_4: e.target.value})} placeholder="Date: __________" data-testid="input-header-4" />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowAddModal(false); setEditingId(null); resetForm(); }} data-testid="cancel-branding-btn">
                  Cancel
                </button>
                <button type="submit" className="btn btn-success" data-testid="save-branding-btn">
                  {editingId ? 'Update Branding' : 'Add Branding'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BrandingSettings;

import { useEffect, useState } from 'react';
import { adminApi, ApiClientError } from '../../lib/api';
import AdminLayout from './AdminLayout';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [newCat, setNewCat] = useState({ name: '', description: '' });
  const [saving, setSaving] = useState(false);

  const loadCategories = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await adminApi.getCategories();
      setCategories(res.categories || []);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to load categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleToggleActive = async (cat) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await adminApi.updateCategory(cat.id, { is_active: !cat.is_active });
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? res.category : c)));
      setSuccessMsg(`Category "${cat.name}" is now ${res.category.is_active ? 'Active' : 'Hidden'}.`);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Failed to update category.');
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await adminApi.createCategory({
        name: newCat.name.trim(),
        ...(newCat.description.trim() ? { description: newCat.description.trim() } : {}),
      });
      setCategories((prev) => [...prev, res.category]);
      setNewCat({ name: '', description: '' });
      setShowAdd(false);
      setSuccessMsg('Category created successfully.');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Failed to create category.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="rp-page-head">
        <div>
          <h1>Service Categories</h1>
          <p>Manage active and hidden professional service categories across RightPro.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="button" className="rp-btn-outline" onClick={() => setShowBulk(true)}>
            Bulk Upload
          </button>
          <button type="button" className="rp-btn-gold" onClick={() => setShowAdd(true)}>
            + Add Category
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rp-alert rp-alert-error" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="rp-alert rp-alert-success" role="status">
          <span>{successMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="rp-skeleton" />
      ) : (
        <div className="rp-card-box rp-table-wrap" style={{ padding: 0 }}>
          <table className="rp-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Slug</th>
                <th>Description</th>
                <th>Visibility</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td>{cat.id}</td>
                  <td>
                    <strong>{cat.name}</strong>
                  </td>
                  <td style={{ color: '#64748b' }}>{cat.slug}</td>
                  <td style={{ maxWidth: '340px' }}>{cat.description || '—'}</td>
                  <td>
                    <span className={`rp-badge ${cat.is_active ? 'badge-green' : 'badge-red'}`}>
                      {cat.is_active ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="rp-btn-outline"
                      onClick={() => handleToggleActive(cat)}
                    >
                      {cat.is_active ? 'Hide' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showBulk && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Bulk Upload Categories">
          <div className="rp-modal-card" style={{ maxWidth: '480px' }}>
            <h2 style={{ margin: '0 0 8px' }}>Bulk Upload Categories</h2>
            <p style={{ margin: '0 0 12px', color: '#64748b', fontSize: '0.84rem' }}>
              Enter one category per line (or comma-separated). Existing duplicates are skipped safely.
            </p>
            <textarea
              rows="6"
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'Cybersecurity Audit\nESG Compliance\nTransfer Pricing'}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
            <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" className="rp-btn-outline" onClick={() => setShowBulk(false)}>Cancel</button>
              <button
                type="button"
                className="rp-btn-gold"
                onClick={async () => {
                  const list = bulkText
                    .split(/[\n,]+/)
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (list.length === 0) return;
                  try {
                    const res = await adminApi.bulkCreateCategories(list);
                    setSuccessMsg(res.message);
                    setBulkText('');
                    setShowBulk(false);
                    await loadCategories();
                  } catch (e) {
                    setErrorMsg(e.message);
                  }
                }}
              >
                Upload Categories
              </button>
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Add Category">
          <div className="rp-modal-card" style={{ maxWidth: '460px' }}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.2rem' }}>Add New Category</h2>
            <form onSubmit={handleAddSubmit}>
              <div className="rp-form-field" style={{ marginBottom: '14px' }}>
                <label htmlFor="cat-name">Category Name *</label>
                <input
                  id="cat-name"
                  required
                  value={newCat.name}
                  onChange={(e) => setNewCat((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Forensic Accounting"
                />
              </div>
              <div className="rp-form-field">
                <label htmlFor="cat-desc">Description</label>
                <textarea
                  id="cat-desc"
                  rows="3"
                  value={newCat.description}
                  onChange={(e) => setNewCat((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Brief summary of services in this category..."
                />
              </div>
              <div style={{ marginTop: '18px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="rp-btn-outline" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="rp-btn-gold" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

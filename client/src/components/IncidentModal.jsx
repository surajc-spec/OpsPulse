import { useState } from 'react';
import { X } from 'lucide-react';

const SEVERITIES = ['low', 'medium', 'high', 'critical'];

export function IncidentModal({ services, onClose, onCreate }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    service: services[0]?._id || '',
    severity: 'high',
    reportedBy: '',
  });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.service) {
      setError('Please select a service first (or create one).');
      return;
    }
    if (form.title.trim().length < 4 || form.description.trim().length < 5) {
      setError('Title (min 4 chars) and description (min 5 chars) are required.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onCreate(form, file);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Report New Incident</h3>
          <button className="btn btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="incident-list">
          <div className="form-group">
            <label className="form-label">Incident Title *</label>
            <input
              className="input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Elevated 503 error rate on Auth API"
              required
            />
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Affected Service *</label>
              <select
                className="select"
                value={form.service}
                onChange={(e) => setForm({ ...form, service: e.target.value })}
                required
              >
                {services.length === 0 && <option value="">No services available</option>}
                {services.map((svc) => (
                  <option key={svc._id} value={svc._id}>
                    {svc.name} ({svc.environment})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Severity</label>
              <select
                className="select"
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
              >
                {SEVERITIES.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Reported By *</label>
            <input
              className="input"
              value={form.reportedBy}
              onChange={(e) => setForm({ ...form, reportedBy: e.target.value })}
              placeholder="e.g. Suraj Chougule"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description *</label>
            <textarea
              className="textarea"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe symptoms, error logs, or blast radius..."
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Optional Evidence / Log Attachment (Cloud Storage)</label>
            <input
              type="file"
              className="input"
              accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.csv,.json"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Report Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { ExternalLink, Paperclip, Trash2, Upload, X } from 'lucide-react';
import { StatusBadge } from './StatusBadge.jsx';

const INCIDENT_STATUSES = ['investigating', 'identified', 'monitoring', 'resolved'];

export function IncidentDetailModal({
  incident,
  onClose,
  onAddUpdate,
  onUploadAttachment,
  onDeleteAttachment,
  onDeleteIncident,
}) {
  const [status, setStatus] = useState(incident.status);
  const [message, setMessage] = useState('');
  const [author, setAuthor] = useState('');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handlePostUpdate = async (e) => {
    e.preventDefault();
    if (message.trim().length < 3) {
      setError('Update message must be at least 3 characters.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await onAddUpdate(incident._id, {
        status,
        message,
        ...(author.trim() ? { author: author.trim() } : {}),
      });
      setMessage('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      await onUploadAttachment(incident._id, file);
      setFile(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3>{incident.title}</h3>
            <div className="service-meta">
              Service: <strong>{incident.service?.name || 'Unknown'}</strong> • Reported by{' '}
              {incident.reportedBy}
            </div>
          </div>
          <button className="btn btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="incident-badges">
          <StatusBadge value={incident.severity} />
          <StatusBadge value={incident.status} />
          <span className="service-meta">
            Opened {new Date(incident.createdAt).toLocaleString()}
          </span>
        </div>

        <p style={{ fontSize: '0.9rem', color: '#cbd5e1' }}>{incident.description}</p>

        {error && <div className="alert-error">{error}</div>}

        {/* Cloud Storage Attachments */}
        <div>
          <div className="section-header" style={{ marginBottom: '0.5rem' }}>
            <span className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Paperclip size={14} /> Cloud Attachments ({incident.attachments?.length || 0})
            </span>
          </div>

          <div className="attachment-list">
            {(!incident.attachments || incident.attachments.length === 0) && (
              <div className="service-meta">No attachments uploaded yet.</div>
            )}
            {incident.attachments?.map((att) => (
              <div key={att._id} className="attachment-item">
                <a
                  href={att.url}
                  target="_blank"
                  rel="noreferrer"
                  className="attachment-link"
                >
                  {att.originalName} ({Math.round(att.sizeBytes / 1024)} KB){' '}
                  <ExternalLink size={12} style={{ display: 'inline' }} />
                </a>
                <button
                  className="btn btn-danger btn-sm"
                  disabled={busy}
                  onClick={() => onDeleteAttachment(incident._id, att._id)}
                  title="Delete attachment"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
            <input
              type="file"
              className="input"
              style={{ flex: 1 }}
              accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.csv,.json"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <button
              type="button"
              className="btn"
              disabled={!file || busy}
              onClick={handleUpload}
            >
              <Upload size={14} /> Upload
            </button>
          </div>
        </div>

        {/* Timeline Updates */}
        <div>
          <div className="form-label" style={{ marginBottom: '0.55rem' }}>
            Incident Timeline ({incident.updates?.length || 0})
          </div>
          <div className="timeline">
            {incident.updates?.map((u) => (
              <div key={u._id} className="timeline-item">
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <StatusBadge value={u.status} />
                  <span className="service-meta">
                    {u.author} • {new Date(u.createdAt).toLocaleString()}
                  </span>
                </div>
                <div style={{ fontSize: '0.88rem', marginTop: '0.25rem' }}>{u.message}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Post New Update */}
        <form onSubmit={handlePostUpdate} className="incident-list" style={{ borderTop: '1px solid var(--border)', paddingTop: '0.9rem' }}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">New Status</label>
              <select
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {INCIDENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Updated By</label>
              <input
                className="input"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="On-Call Engineer"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Timeline Note *</label>
            <textarea
              className="textarea"
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share root cause, mitigation, or resolution details..."
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-danger"
              disabled={busy}
              onClick={() => onDeleteIncident(incident._id)}
            >
              <Trash2 size={14} /> Delete Incident
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Posting...' : 'Post Update'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

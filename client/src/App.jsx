import { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { api } from './services/api.js';
import { SummaryCards } from './components/SummaryCards.jsx';
import { StatusBadge } from './components/StatusBadge.jsx';
import { ServiceModal } from './components/ServiceModal.jsx';
import { IncidentModal } from './components/IncidentModal.jsx';
import { IncidentDetailModal } from './components/IncidentDetailModal.jsx';

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [summary, setSummary] = useState(null);
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    state: '',
    severity: '',
    serviceId: '',
    search: '',
  });

  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [incidentModalOpen, setIncidentModalOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [summaryRes, servicesRes, incidentsRes] = await Promise.all([
        api.getDashboardSummary(),
        api.listServices(),
        api.listIncidents(filters),
      ]);
      setSummary(summaryRes.data);
      setServices(servicesRes.data);
      setIncidents(incidentsRes.data);
    } catch (err) {
      setError(err.message || 'Failed to load OpsPulse data');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveService = async (form) => {
    if (editingService) {
      await api.updateService(editingService._id, form);
    } else {
      await api.createService(form);
    }
    setEditingService(null);
    await loadData();
  };

  const handleDeleteService = async (id) => {
    setError('');
    try {
      await api.deleteService(id);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateIncident = async (form, file) => {
    const res = await api.createIncident(form);
    if (file && res.data?._id) {
      await api.uploadIncidentAttachment(res.data._id, file);
    }
    await loadData();
  };

  const handleAddUpdate = async (incidentId, payload) => {
    const res = await api.addIncidentUpdate(incidentId, payload);
    setSelectedIncident(res.data);
    await loadData();
  };

  const handleUploadAttachment = async (incidentId, file) => {
    const res = await api.uploadIncidentAttachment(incidentId, file);
    setSelectedIncident(res.data);
    await loadData();
  };

  const handleDeleteAttachment = async (incidentId, attachmentId) => {
    const res = await api.deleteIncidentAttachment(incidentId, attachmentId);
    setSelectedIncident(res.data);
    await loadData();
  };

  const handleDeleteIncident = async (incidentId) => {
    await api.deleteIncident(incidentId);
    setSelectedIncident(null);
    await loadData();
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <div className="brand">
              <span className="brand-dot" />
              <span>OpsPulse</span>
            </div>

            <nav className="nav-tabs">
              {['overview', 'incidents', 'services'].map((tab) => (
                <button
                  key={tab}
                  className={`nav-tab ${activeTab === tab ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </nav>
          </div>

          <div className="topbar-actions">
            <button className="btn btn-sm" onClick={loadData} title="Refresh">
              <RefreshCw size={13} /> Refresh
            </button>
            <button
              className="btn btn-sm"
              onClick={() => {
                setEditingService(null);
                setServiceModalOpen(true);
              }}
            >
              <Plus size={13} /> New Service
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setIncidentModalOpen(true)}
            >
              <Plus size={13} /> Report Incident
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {error && <div className="alert-error">{error}</div>}

        {activeTab === 'overview' && (
          <>
            <SummaryCards summary={summary} />

            <section>
              <div className="section-header">
                <h2 className="section-title">Service Health</h2>
              </div>
              {loading && services.length === 0 ? (
                <div className="empty-state">Loading services...</div>
              ) : services.length === 0 ? (
                <div className="empty-state">No services registered yet.</div>
              ) : (
                <div className="service-grid">
                  {services.map((svc) => (
                    <div key={svc._id} className="service-card">
                      <div className="service-card-top">
                        <div>
                          <div className="service-name">{svc.name}</div>
                          <div className="service-meta" style={{ marginTop: '0.2rem', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                            <span className="mono-tag">{svc.environment}</span>
                            <span>{svc.owner}</span>
                          </div>
                        </div>
                        <StatusBadge value={svc.status} />
                      </div>
                      {svc.description && (
                        <div className="service-meta">{svc.description}</div>
                      )}
                      <div className="service-meta" style={{ marginTop: 'auto' }}>
                        Open incidents: <strong>{svc.activeIncidentCount || 0}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <div className="section-header">
                <h2 className="section-title">Open Incidents</h2>
                <button className="btn btn-sm" onClick={() => setActiveTab('incidents')}>
                  View All
                </button>
              </div>
              {summary?.recentOpenIncidents?.length ? (
                <div className="panel incident-list incident-panel-list">
                  {summary.recentOpenIncidents.map((inc) => (
                    <div
                      key={inc._id}
                      className="incident-row"
                      onClick={() => setSelectedIncident(inc)}
                    >
                      <div>
                        <div className="incident-title">{inc.title}</div>
                        <div className="incident-sub">
                          {inc.service?.name || 'Unknown Service'} · {inc.reportedBy} ·{' '}
                          {new Date(inc.createdAt).toLocaleString()}
                        </div>
                      </div>
                      <div className="incident-badges">
                        <StatusBadge value={inc.severity} />
                        <StatusBadge value={inc.status} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">No open incidents.</div>
              )}
            </section>
          </>
        )}

        {activeTab === 'incidents' && (
          <section>
            <div className="section-header">
              <h2 className="section-title">Incidents ({incidents.length})</h2>
            </div>

            <div className="filter-bar">
              <input
                className="input"
                style={{ flex: 1, minWidth: '180px' }}
                placeholder="Search title, description, or reporter..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
              <select
                className="select"
                value={filters.state}
                onChange={(e) => setFilters({ ...filters, state: e.target.value })}
              >
                <option value="">All States</option>
                <option value="open">Open Only</option>
                <option value="resolved">Resolved Only</option>
              </select>
              <select
                className="select"
                value={filters.severity}
                onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
              >
                <option value="">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <select
                className="select"
                value={filters.serviceId}
                onChange={(e) => setFilters({ ...filters, serviceId: e.target.value })}
              >
                <option value="">All Services</option>
                {services.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {incidents.length === 0 ? (
              <div className="empty-state">No incidents match the current filters.</div>
            ) : (
              <div className="panel incident-list incident-panel-list">
                {incidents.map((inc) => (
                  <div
                    key={inc._id}
                    className="incident-row"
                    onClick={() => setSelectedIncident(inc)}
                  >
                    <div>
                      <div className="incident-title">{inc.title}</div>
                      <div className="incident-sub">
                        {inc.service?.name || 'Unknown Service'} · {inc.updates?.length || 0}{' '}
                        updates · {inc.attachments?.length || 0} files · {inc.reportedBy}
                      </div>
                    </div>
                    <div className="incident-badges">
                      <StatusBadge value={inc.severity} />
                      <StatusBadge value={inc.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'services' && (
          <section>
            <div className="section-header">
              <h2 className="section-title">Services ({services.length})</h2>
            </div>

            {services.length === 0 ? (
              <div className="empty-state">No services added yet.</div>
            ) : (
              <div className="service-grid">
                {services.map((svc) => (
                  <div key={svc._id} className="service-card">
                    <div className="service-card-top">
                      <div>
                        <div className="service-name">{svc.name}</div>
                        <div className="service-meta" style={{ marginTop: '0.2rem', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                          <span className="mono-tag">{svc.environment}</span>
                          <span>{svc.owner}</span>
                        </div>
                      </div>
                      <StatusBadge value={svc.status} />
                    </div>
                    {svc.description && (
                      <div className="service-meta">{svc.description}</div>
                    )}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: 'auto',
                        paddingTop: '0.45rem',
                        borderTop: '1px solid var(--border)',
                      }}
                    >
                      <span className="service-meta">
                        Open: <strong>{svc.activeIncidentCount || 0}</strong>
                      </span>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          className="btn btn-sm"
                          onClick={() => {
                            setEditingService(svc);
                            setServiceModalOpen(true);
                          }}
                        >
                          <Edit3 size={12} /> Edit
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteService(svc._id)}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {serviceModalOpen && (
        <ServiceModal
          initialService={editingService}
          onClose={() => {
            setServiceModalOpen(false);
            setEditingService(null);
          }}
          onSave={handleSaveService}
        />
      )}

      {incidentModalOpen && (
        <IncidentModal
          services={services}
          onClose={() => setIncidentModalOpen(false)}
          onCreate={handleCreateIncident}
        />
      )}

      {selectedIncident && (
        <IncidentDetailModal
          incident={selectedIncident}
          onClose={() => setSelectedIncident(null)}
          onAddUpdate={handleAddUpdate}
          onUploadAttachment={handleUploadAttachment}
          onDeleteAttachment={handleDeleteAttachment}
          onDeleteIncident={handleDeleteIncident}
        />
      )}
    </div>
  );
}

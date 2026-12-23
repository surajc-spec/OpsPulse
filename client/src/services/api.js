const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detailText = Array.isArray(payload.details)
      ? ` (${payload.details.join('; ')})`
      : '';
    throw new Error((payload.message || 'Request failed') + detailText);
  }
  return payload;
}

export const api = {
  getHealth: () => request('/health'),
  getDashboardSummary: () => request('/dashboard/summary'),

  // Services
  listServices: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => Boolean(v))
    ).toString();
    return request(`/services${qs ? `?${qs}` : ''}`);
  },
  createService: (data) =>
    request('/services', { method: 'POST', body: JSON.stringify(data) }),
  updateService: (id, data) =>
    request(`/services/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteService: (id) => request(`/services/${id}`, { method: 'DELETE' }),

  // Incidents
  listIncidents: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => Boolean(v))
    ).toString();
    return request(`/incidents${qs ? `?${qs}` : ''}`);
  },
  getIncident: (id) => request(`/incidents/${id}`),
  createIncident: (data) =>
    request('/incidents', { method: 'POST', body: JSON.stringify(data) }),
  addIncidentUpdate: (id, data) =>
    request(`/incidents/${id}/updates`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteIncident: (id) => request(`/incidents/${id}`, { method: 'DELETE' }),

  // Cloud Storage Attachments
  uploadIncidentAttachment: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request(`/incidents/${id}/attachments`, {
      method: 'POST',
      body: formData,
    });
  },
  deleteIncidentAttachment: (incidentId, attachmentId) =>
    request(`/incidents/${incidentId}/attachments/${attachmentId}`, {
      method: 'DELETE',
    }),
};

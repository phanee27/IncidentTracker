import api from './api';

// params: { search, status, priority, category, assigned, page, limit }
export const getIncidents = async (params) => (await api.get('/incidents', { params })).data;

export const getIncident = async (id) => (await api.get(`/incidents/${id}`)).data.incident;

export const createIncident = async (data) => (await api.post('/incidents', data)).data.incident;

export const updateIncident = async (id, data) => (await api.put(`/incidents/${id}`, data)).data.incident;

export const deleteIncident = async (id) => api.delete(`/incidents/${id}`);

export const getStats = async () => (await api.get('/incidents/stats')).data;

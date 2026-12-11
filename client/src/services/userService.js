import api from './api';

// params: { role } (optional)
export const getUsers = async (params) => (await api.get('/users', { params })).data.users;

export const updateUserRole = async (id, role) => (await api.put(`/users/${id}/role`, { role })).data.user;

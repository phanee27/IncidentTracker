import api from './api';

export const register = async (data) => (await api.post('/auth/register', data)).data.user;

export const login = async (credentials) => (await api.post('/auth/login', credentials)).data.user;

export const logout = async () => api.post('/auth/logout');

export const getMe = async () => (await api.get('/auth/me')).data.user;

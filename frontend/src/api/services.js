import { api } from './client.js';

/** Every API response is { success, message, data }. Services return only `data`. */
const unwrap = (request) => request.then((response) => response.data.data);

export const authApi = {
  me: () => unwrap(api.get('/auth/me')),
  login: (credentials) => unwrap(api.post('/auth/login', credentials)),
  register: (formData) => unwrap(api.post('/auth/register', formData)),
  logout: () => unwrap(api.post('/auth/logout')),
};

export const userApi = {
  profile: () => unwrap(api.get('/users/profile')),
  updateProfile: (data) => unwrap(api.put('/users/profile', data)),
  updateProfileImage: (formData) => unwrap(api.put('/users/profile-image', formData)),
  dashboard: () => unwrap(api.get('/users/dashboard')),
};

export const itemApi = {
  list: (params) => unwrap(api.get('/items', { params })),
  mine: () => unwrap(api.get('/items/my-listings')),
  get: (id) => unwrap(api.get(`/items/${id}`)),
  create: (formData) => unwrap(api.post('/items', formData)),
  update: (id, formData) => unwrap(api.put(`/items/${id}`, formData)),
  remove: (id) => unwrap(api.delete(`/items/${id}`)),
};

export const borrowApi = {
  create: (data) => unwrap(api.post('/borrow', data)),
  sent: () => unwrap(api.get('/borrow/sent')),
  received: () => unwrap(api.get('/borrow/received')),
  approve: (id) => unwrap(api.patch(`/borrow/${id}/approve`)),
  reject: (id) => unwrap(api.patch(`/borrow/${id}/reject`)),
  cancel: (id) => unwrap(api.patch(`/borrow/${id}/cancel`)),
  markReturned: (id) => unwrap(api.patch(`/borrow/${id}/return`)),
};

export const notificationApi = {
  list: () => unwrap(api.get('/notifications')),
  markRead: (id) => unwrap(api.patch(`/notifications/${id}/read`)),
  markAllRead: () => unwrap(api.patch('/notifications/read-all')),
};

export const adminApi = {
  stats: () => unwrap(api.get('/admin/stats')),
  users: (params) => unwrap(api.get('/admin/users', { params })),
  setUserStatus: (id, isActive) => unwrap(api.patch(`/admin/users/${id}/status`, { isActive })),
  items: (params) => unwrap(api.get('/admin/items', { params })),
  removeItem: (id, reason) => unwrap(api.delete(`/admin/items/${id}`, { data: { reason } })),
  requests: (params) => unwrap(api.get('/admin/borrow-requests', { params })),
};

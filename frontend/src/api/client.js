import axios from 'axios';

export const UNAUTHORIZED_EVENT = 'shareshelf:unauthorized';

/**
 * Shared Axios instance. Cookies are sent with every request (withCredentials),
 * and the custom header satisfies the backend's CSRF guard.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: { 'X-Requested-With': 'ShareShelf' },
  timeout: 20000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  }
);

/** Turns any Axios error into a message fit for a toast or inline alert. */
export const getErrorMessage = (error) => {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  if (!error.response) return 'Unable to reach ShareShelf. Check your connection and try again.';
  return 'Something went wrong. Please try again.';
};

import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || '/api/admin';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !['/auth/login', '/auth/profile', '/auth/logout'].includes(error.config?.url)) {
      window.location.href = `${process.env.PUBLIC_URL || '/admin'}/`;
    }
    return Promise.reject(error);
  }
);

// Generic GET
export async function getData<T>(url: string): Promise<T> {
  const response = await api.get<T>(url);
  return response.data;
}

// Generic POST
export async function postData<T, U>(url: string, payload: U): Promise<T> {
  const response = await api.post<T>(url, payload);
  return response.data;
}

// Generic PUT
export async function putData<T, U>(url: string, payload: U): Promise<T> {
  const response = await api.put<T>(url, payload);
  return response.data;
}

// Generic DELETE
export async function deleteData<T>(url: string): Promise<T> {
  const response = await api.delete<T>(url);
  return response.data;
}

export default api;

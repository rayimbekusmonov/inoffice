import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:4000/api/v1";

export const apiClient = axios.create({
  baseURL: API_URL,
});

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
  if (token) {
    localStorage.setItem("attendance_token", token);
  } else {
    localStorage.removeItem("attendance_token");
  }
}

export function getStoredToken(): string | null {
  if (authToken) return authToken;
  authToken = localStorage.getItem("attendance_token");
  return authToken;
}

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

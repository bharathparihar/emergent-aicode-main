import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API,
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => {
    if (typeof response.data === "string" && response.data.trim().startsWith("<!DOCTYPE html")) {
      return Promise.reject(new Error("HTML returned instead of JSON. Check if REACT_APP_BACKEND_URL is configured correctly."));
    }
    return response;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const IMG_BASE = BACKEND_URL;

export const fetchMe = () => api.get("/auth/me").then((r) => r.data);
export const processSession = (session_id) =>
  api.post("/auth/session", { session_id }).then((r) => r.data);
export const logout = () => api.post("/auth/logout").then((r) => r.data);
export const generate = (payload) => api.post("/generate", payload, { timeout: 180000 }).then((r) => r.data);
export const fetchHistory = () => api.get("/history").then((r) => r.data);
export const fetchRecord = (id) => api.get(`/history/${id}`).then((r) => r.data);
export const deleteRecord = (id) => api.delete(`/history/${id}`).then((r) => r.data);

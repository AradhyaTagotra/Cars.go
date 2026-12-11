export const API_BASE = "/api/v1";

export function apiRequest(path, options) {
  return fetch(`${API_BASE}${path}`, options);
}

export function authHeaders(extra = {}) {
  return { Authorization: `Bearer ${localStorage.getItem("token")}`, ...extra };
}
import { api, buildQuery } from "./api.js";

export const fetchDiningSessions = (params = {}) =>
  api.get(`/dining-sessions${buildQuery(params)}`);

export const fetchDiningSession = (sessionId) =>
  api.get(`/dining-sessions/${sessionId}`);

export const createDiningSession = (payload) =>
  api.post("/dining-sessions", payload);

export const updateDiningSession = (sessionId, payload) =>
  api.put(`/dining-sessions/${sessionId}`, payload);

export const closeDiningSession = (sessionId) =>
  api.post(`/dining-sessions/${sessionId}/close`, {});

import { authApi, tokenManager } from "./auth";
import { meetingsApi } from "./meetings";

// Экспортируем auth API
export { authApi, tokenManager };

// Экспортируем в том же формате, что ожидали компоненты
export const login = authApi.login;
export const register = authApi.register;
export const logout = authApi.logout;
export const logoutAll = authApi.logoutAll;
export const refreshAccessToken = authApi.refreshAccessToken;
export const getMeetings = meetingsApi.getList;
export const getMeetingDetails = meetingsApi.getDetails;
export const createMeeting = meetingsApi.create;
export const deleteMeeting = meetingsApi.delete;
export const updateDecisionStatus = meetingsApi.updateDecision;
export const toggleSharing = meetingsApi.toggleSharing;
export const getPublicMeeting = meetingsApi.getPublicMeeting;

export * from "./external";

// Экспорт для AuthProvider, который может использовать getMe
export const getMe = authApi.getMe;

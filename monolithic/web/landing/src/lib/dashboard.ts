const baseUrl = import.meta.env.VITE_DASHBOARD_URL.replace(/\/+$/, "");

export const dashboard = {
  home: baseUrl + "/",
  login: baseUrl + "/login",
  signup: baseUrl + "/signup",
  creatorSignup: baseUrl + "/signup?role=creator",
};

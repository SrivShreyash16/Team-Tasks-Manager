const API_BASE_URL =
  window.TTM_CONFIG?.API_BASE_URL ||
  (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost"
    ? "http://localhost:5000/api"
    : "https://your-railway-backend-url.up.railway.app/api");

const api = axios.create({
  baseURL: API_BASE_URL
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("ttm_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("ttm_token");
      localStorage.removeItem("ttm_user");

      if (!window.location.pathname.includes("login.html") && !window.location.pathname.includes("signup.html")) {
        window.location.href = "./login.html";
      }
    }
    return Promise.reject(error);
  }
);

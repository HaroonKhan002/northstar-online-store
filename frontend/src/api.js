import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api"
});

// Attach the logged-in user's token to protected requests.
api.interceptors.request.use(config => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const imageUrl = path => {
  if (!path) return "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900";
  if (path.startsWith("http")) return path;
  return `${(import.meta.env.VITE_SERVER_URL || "http://localhost:5000")}${path}`;
};

export default api;

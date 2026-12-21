import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1",
  timeout: 15000,
  withCredentials: true,
});

export function getErrorMessage(error) {
  return (
    error.response?.data?.error?.message ||
    error.message ||
    "Something went wrong. Please try again."
  );
}

export default api;

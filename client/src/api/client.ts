import axios from "axios";

// The only place that knows the address of the API.
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

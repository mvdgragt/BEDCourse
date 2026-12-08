import { useEffect, useState } from "react";
import axios from "axios";

// Asks the backend whether the user has a session.
// Login and logout are full-page redirects, so checking once on load is enough.
const useAuth = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios
      .get("http://localhost:3000/auth/status", { withCredentials: true })
      .then((response) => setIsAuthenticated(response.data.isAuthenticated))
      .catch(() => setIsAuthenticated(false))
      .finally(() => setLoading(false));
  }, []);

  return { isAuthenticated, loading };
};

export default useAuth;

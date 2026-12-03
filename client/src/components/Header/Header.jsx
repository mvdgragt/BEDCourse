import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const BACKEND_URL = "http://localhost:5001";

const Header = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkLoginStatus = async () => {
      try {
        const response = await axios.get(`${BACKEND_URL}/me`, {
          withCredentials: true
        });

        setUser(response.data);
      } catch (error) {
        console.error("Login status error:", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkLoginStatus();
  }, []);

  return (
    <div>
      <Link to="/">Home</Link>

      {!loading && (
        <>
          {!user ? (
            <Link to="/login">Login</Link>
          ) : (
            <>
              <span>Hello, {user.name}</span>
              <a href="http://localhost:3100/logout">Logout</a>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default Header;

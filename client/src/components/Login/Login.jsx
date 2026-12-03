/* const Login = () => {
  return (
    <div>
      <a href="http://localhost:5001/login">Login</a>
      <a href="http://localhost:3100/logout">Logout</a>
    </div>
  );
};

export default Login;
 */


import { useState, useEffect } from "react";
import axios from "axios";

const BACKEND_URL = "http://localhost:5001";

const Login = () => {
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

  if (loading) {
    return <div>Checking login status...</div>;
  }

  return (
    <div>
      {!user ? (
        <a href={`${BACKEND_URL}/login`}>Login</a>
      ) : (
        <>
          <span>Hello, {user.name}</span>{" "}
          <a href="http://localhost:3100/logout">Logout</a>
        </>
      )}
    </div>
  );
};

export default Login;

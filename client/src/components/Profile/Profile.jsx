import { useState, useEffect } from "react";
import axios from "axios";

const BACKEND_URL = "http://localhost:5001";

const Profile = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [secureMessage, setSecureMessage] = useState("");
  const [secureError, setSecureError] = useState("");
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await axios.get(`${BACKEND_URL}/profile`, {
          withCredentials: true
        });

        setUser(response.data);
      } catch (error) {
        console.error("Profile error:", error);
        setError("Unable to load your profile. Please log in.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // fetch sceure data from the backend
  const handleFetchSecureData = async () => {
    try {
      setSecureError("");
      setSecureMessage("");

      const response = await axios.get(`${BACKEND_URL}/secure-data`, {
        withCredentials: true
      });

      setSecureMessage(response.data.message);
    } catch (error) {
      console.error("Secure data error:", error);
      setSecureError("Unable to fetch secure data. Please check your login.");
    }
  };

  const handleLogout = () => {
    window.location.href = `${BACKEND_URL}/logout`;
  };

  if (loading) {
    return (
      <div>
        <div
          style={{
            width: "100px",
            height: "100px",
            borderRadius: "50%",
            backgroundColor: "#e0e0e0",
            marginBottom: "15px"
          }}
        />

        <div
          style={{
            width: "180px",
            height: "20px",
            backgroundColor: "#e0e0e0",
            marginBottom: "10px",
            borderRadius: "5px"
          }}
        />

        <div
          style={{
            width: "220px",
            height: "15px",
            backgroundColor: "#e0e0e0",
            borderRadius: "5px"
          }}
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div>
        <h2>Not logged in</h2>
        <p>{error}</p>
        <a href={`${BACKEND_URL}/`}>Login with Auth0</a>
      </div>
    );
  }

  return (
    <div>
      <h1>My Profile</h1>

      {user.picture && (
        <img
          src={user.picture}
          alt={user.name || "Profile"}
          width="100"
          style={{ borderRadius: "50%" }}
        />
      )}

      <h2>Hello, {user.given_name || user.name}</h2>

      <p>
        <strong>Name:</strong> {user.name}
      </p>

      <p>
        <strong>Email:</strong> {user.email}
      </p>

      <p>
        <strong>Email verified:</strong> {user.email_verified ? "Yes" : "No"}
      </p>

      <button onClick={handleLogout}>Logout</button>
      <div>
        <button onClick={handleFetchSecureData}>Fetch secure data</button>

        {secureMessage && <p>{secureMessage}</p>}

        {secureError && <p>{secureError}</p>}
      </div>
    </div>
  );
};

export default Profile;
 

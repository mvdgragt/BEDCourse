import { useState, useEffect } from "react";
import axios from "axios";

// Grey boxes in the same place and size as the real name, picture and email
const box = { background: "#ddd", borderRadius: 4, margin: "16px auto" };

const ProfileSkeleton = () => (
  <div role="status" aria-label="Loading your profile">
    <div style={{ ...box, width: 180, height: 28 }} />
    <div style={{ ...box, width: 80, height: 80, borderRadius: "50%" }} />
    <div style={{ ...box, width: 220, height: 18 }} />
  </div>
);

const Profile = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await axios.get("http://localhost:3000/profile", {
          withCredentials: true,
        });
        setUser(response.data);
      } catch (error) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  // Logging out needs a real page change, because Auth0 must end its session too
  const logOut = () => {
    window.location.href = "http://localhost:3000/logout";
  };

  const fetchSecureData = async () => {
    try {
      const response = await axios.get("http://localhost:3000/secure-data", {
        withCredentials: true,
      });
      setMessage(response.data.message);
    } catch (error) {
      // When you are logged out, axios is redirected to the login page.
      // The browser blocks that, so there is no status code to check here.
      setMessage("Could not get the data. Are you still logged in?");
    }
  };

  if (loading) return <ProfileSkeleton />;
  if (!user) return <p>Not logged in.</p>;
  return (
    <div>
      <h2>Hello {user.given_name || user.name}</h2>
      {user.picture && (
        <img
          src={user.picture}
          alt={user.name}
          style={{ width: 80, borderRadius: "50%" }}
        />
      )}
      <p>{user.email}</p>
      <button onClick={logOut}>Log out</button>
      <button onClick={fetchSecureData}>Fetch secure data</button>
      {message && <p>{message}</p>}
    </div>
  );
};

export default Profile;

import { useState, useEffect } from "react";
import axios from "axios";

// Grey boxes in the same place and size as the real name, picture and email
const box = { background: "#ddd", borderRadius: 4, margin: "16px 0" };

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
    </div>
  );
};

export default Profile;

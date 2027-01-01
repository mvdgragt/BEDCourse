import {
  GithubAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import app from "../../firebase/firebase.init";
import { useEffect, useState } from "react";
import { getAuthMessage } from "./authErrors";

const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
const githubProvider = new GithubAuthProvider();

const Login = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState("");
  const [secureData, setSecureData] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Runs when Firebase knows who is logged in: after a refresh, a login and a sign-out.
  // So this is the only place that sets the user.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoading(false);
      setToken(currentUser ? await currentUser.getIdToken() : "");
    });
    return unsubscribe;
  }, []);

  const logIn = async (signIn) => {
    setMessage("");
    try {
      await signIn();
      setPassword("");
    } catch (error) {
      console.error("Error during sign-in:", error.code);
      setMessage(getAuthMessage(error.code));
    }
  };

  const handleGoogleLogin = () => logIn(() => signInWithPopup(auth, googleProvider));

  const handleGithubLogin = () => logIn(() => signInWithPopup(auth, githubProvider));

  const handleRegister = () => logIn(() => createUserWithEmailAndPassword(auth, email, password));

  const handleEmailLogin = (event) => {
    event.preventDefault(); // a form reloads the page by default
    logIn(() => signInWithEmailAndPassword(auth, email, password));
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSecureData("");
  };

  const fetchSecureData = async () => {
    setMessage("");
    try {
      const response = await fetch("http://localhost:5001/secure-data", {
        headers: { Authorization: `Bearer ${await auth.currentUser.getIdToken()}` },
      });
      if (!response.ok) throw new Error(`The API answered ${response.status}`);
      setSecureData((await response.json()).message);
    } catch (error) {
      console.error("Error fetching secure data:", error.message);
      setMessage("Could not get the secure data.");
    }
  };

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      {message && <p role="alert">{message}</p>}
      {user ? (
        <>
          {/* A user with only email and password has no display name. */}
          <h3>User: {user.displayName ?? "no name"}</h3>
          <p>Email: {user.email}</p>
          {/* A token works like a password for one hour, so never show all of it. */}
          <p>Token: {token.slice(0, 20)}…</p>
          <button onClick={handleSignOut}>Sign out</button>
          <button onClick={fetchSecureData}>Fetch secure data</button>
          {secureData && <p>Secure data: {secureData}</p>}
        </>
      ) : (
        <>
          <button onClick={handleGoogleLogin}>Login with Google</button>
          <button onClick={handleGithubLogin}>Login with GitHub</button>
          <form onSubmit={handleEmailLogin} noValidate>
            <input
              type="email"
              aria-label="Email"
              placeholder="Email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <input
              type="password"
              aria-label="Password"
              placeholder="Password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button type="submit">Log in</button>
            <button type="button" onClick={handleRegister}>
              Register
            </button>
          </form>
        </>
      )}
    </div>
  );
};

export default Login;

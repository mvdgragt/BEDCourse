import useAuth from "../../hooks/useAuth";

const Login = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <p>Loading ...</p>;

  return (
    <div>
      {isAuthenticated ? (
        <a href="http://localhost:3000/logout">Logout</a>
      ) : (
        <a href="http://localhost:3000/login">Login</a>
      )}
    </div>
  );
};

export default Login;

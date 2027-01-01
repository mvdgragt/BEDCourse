import useUser from "../../hooks/useUser";

const Login = () => {
  const { user, loading } = useUser();

  // Show nothing until we know it, so the wrong link doesn't flash
  if (loading) return null;
  if (!user) return <a href="http://localhost:3000/login">Login</a>;
  return (
    <div>
      <p>You are logged in as {user.name}.</p>
      <a href="http://localhost:3000/logout">Logout</a>
    </div>
  );
};

export default Login;

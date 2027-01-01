import { Link } from "react-router-dom";
import useUser from "../../hooks/useUser";

const Header = () => {
  const { user, loading } = useUser();

  return (
    <div>
      <Link to="/">Home</Link>
      {!loading && !user && <Link to="/login">Login</Link>}
      {user && (
        <>
          <Link to="/profile">{user.name}</Link>
          <a href="http://localhost:3000/logout">Logout</a>
        </>
      )}
    </div>
  );
};

export default Header;

import { Outlet } from "react-router-dom";
import Header from "../components/Header/Header";

const Main = () => {
  return (
    <div>
      <Header />
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
};

export default Main;

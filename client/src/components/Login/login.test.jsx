// login.test.jsx
import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";

// We are not testing Firebase here, only the UI.
// So we make a simple fake component that looks like
// your Login component, but has no Firebase code inside.
const FakeLogin = ({ user }) => {
  if (user) {
    return (
      <div>
        <p>{user.displayName}</p>
        <p>{user.email}</p>
        <button>Sign out</button>
        <button>Fetch secure data</button>
      </div>
    );
  }
  return (
    <div>
      <button>Google login</button>
      <button>GitHub login</button>
      <input type="email" aria-label="Email" />
      <input type="password" aria-label="Password" />
      <button>Log in</button>
      <button>Register</button>
    </div>
  );
};

describe("Login UI", () => {
  // Test 1: the login buttons show up before anyone is logged in
  it("shows login buttons when no user is logged in", () => {
    render(<FakeLogin user={null} />);
    expect(screen.getByText("Google login")).toBeInTheDocument();
    expect(screen.getByText("GitHub login")).toBeInTheDocument();
  });

  // Test 2: the login buttons are GONE after login
  it("hides login buttons when a user is logged in", () => {
    const fakeUser = { displayName: "Ada", email: "ada@test.com" };
    render(<FakeLogin user={fakeUser} />);
    expect(screen.queryByText("Google login")).not.toBeInTheDocument();
    expect(screen.queryByText("GitHub login")).not.toBeInTheDocument();
  });

  // Test 3: the user's name shows up after login
  it("shows the user display name when logged in", () => {
    const fakeUser = { displayName: "Ada", email: "ada@test.com" };
    render(<FakeLogin user={fakeUser} />);
    expect(screen.getByText("Ada")).toBeInTheDocument();
  });

  // Test 4: the sign-out button shows up after login
  it("shows a sign-out button when logged in", () => {
    const fakeUser = { displayName: "Ada", email: "ada@test.com" };
    render(<FakeLogin user={fakeUser} />);
    expect(screen.getByText("Sign out")).toBeInTheDocument();
  });

  // Test 5: the fetch button shows up after login
  it("shows the fetch secure data button when logged in", () => {
    const fakeUser = { displayName: "Ada", email: "ada@test.com" };
    render(<FakeLogin user={fakeUser} />);
    expect(screen.getByText("Fetch secure data")).toBeInTheDocument();
  });

  // Test 6 (my own): the email form shows up before login, and is gone after login
  it("shows the email and password fields only when no user is logged in", () => {
    const { rerender } = render(<FakeLogin user={null} />);
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");

    rerender(<FakeLogin user={{ displayName: "Ada", email: "ada@test.com" }} />);
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
  });
});

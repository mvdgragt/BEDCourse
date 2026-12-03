import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";
import Profile from "../components/Profile/Profile";

vi.mock("axios");

describe("Profile component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Test 1: Loading skeleton
  it("shows the loading skeleton while fetching the profile", () => {
    axios.get.mockReturnValue(new Promise(() => {}));

    const { container } = render(<Profile />);

    expect(container.querySelector("div")).toBeInTheDocument();
  });

  // Test 2: Shows profile information
  it("shows the user's profile information", async () => {
    axios.get.mockResolvedValueOnce({
      data: {
        given_name: "Ada",
        name: "Ada Lovelace",
        email: "ada@test.com",
        email_verified: true,
        picture: null
      }
    });

    render(<Profile />);

    expect(await screen.findByText("Hello, Ada")).toBeInTheDocument();
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("ada@test.com")).toBeInTheDocument();
    expect(screen.getByText("Yes")).toBeInTheDocument();
  });

  // Test 3: Uses name when given_name is missing
  it("uses the name when given_name is missing", async () => {
    axios.get.mockResolvedValueOnce({
      data: {
        given_name: null,
        name: "Ada Lovelace",
        email: "ada@test.com",
        email_verified: true,
        picture: null
      }
    });

    render(<Profile />);

    expect(await screen.findByText("Hello, Ada Lovelace")).toBeInTheDocument();
  });

  // Test 4: Shows profile picture
  it("shows the profile picture when available", async () => {
    axios.get.mockResolvedValueOnce({
      data: {
        given_name: "Ada",
        name: "Ada Lovelace",
        email: "ada@test.com",
        email_verified: true,
        picture: "http://img.test/pic.jpg"
      }
    });

    render(<Profile />);

    const image = await screen.findByRole("img");

    expect(image).toHaveAttribute("src", "http://img.test/pic.jpg");
    expect(image).toHaveStyle({ borderRadius: "50%" });
  });

  // Test 5: Does not show image when picture is null
  it("does not show an image when picture is null", async () => {
    axios.get.mockResolvedValueOnce({
      data: {
        given_name: "Ada",
        name: "Ada Lovelace",
        email: "ada@test.com",
        email_verified: true,
        picture: null
      }
    });

    render(<Profile />);

    await screen.findByText("Hello, Ada");

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  // Test 6: Shows error when profile request fails
  it("shows an error when the profile cannot be loaded", async () => {
    axios.get.mockRejectedValueOnce(new Error("Request failed"));

    render(<Profile />);

    expect(
      await screen.findByText("Unable to load your profile. Please log in.")
    ).toBeInTheDocument();
  });

  // Test 7: Fetches protected data
  it("shows the secure data message when the request succeeds", async () => {
    axios.get
      .mockResolvedValueOnce({
        data: {
          given_name: "Ada",
          name: "Ada Lovelace",
          email: "ada@test.com",
          email_verified: true,
          picture: null
        }
      })
      .mockResolvedValueOnce({
        data: {
          message: "This is protected data"
        }
      });

    render(<Profile />);

    fireEvent.click(await screen.findByText("Fetch secure data"));

    expect(
      await screen.findByText("This is protected data")
    ).toBeInTheDocument();
  });

  // Test 8: Shows error when secure data request fails
  it("shows an error when secure data cannot be fetched", async () => {
    axios.get
      .mockResolvedValueOnce({
        data: {
          given_name: "Ada",
          name: "Ada Lovelace",
          email: "ada@test.com",
          email_verified: true,
          picture: null
        }
      })
      .mockRejectedValueOnce(new Error("Request failed"));

    render(<Profile />);

    fireEvent.click(await screen.findByText("Fetch secure data"));

    expect(
      await screen.findByText(
        "Unable to fetch secure data. Please check your login."
      )
    ).toBeInTheDocument();
  });

  // Test 9: Logout button
  it("has a logout button", async () => {
    axios.get.mockResolvedValueOnce({
      data: {
        given_name: "Ada",
        name: "Ada Lovelace",
        email: "ada@test.com",
        email_verified: true,
        picture: null
      }
    });

    render(<Profile />);

    expect(await screen.findByText("Logout")).toBeInTheDocument();
  });
});

# Authentication with Auth0 and Express

**Video:** [Auth0 + Express tutorial](https://www.youtube.com/watch?v=G4wGxFOBovg)

**Starter repo:** [github.com/mvdgragt/Auth0-Express-Starter](https://github.com/mvdgragt/Auth0-Express-Starter)

In the previous lesson you logged users in with **Firebase**. This lesson you do the same with **Auth0**, but in a different way. With Firebase, the **frontend** handled the login and sent a token to the backend. With Auth0 in this project, the **backend** handles the whole login, using the `express-openid-connect` package.

Think of a festival. With Firebase, you carry your ticket (the token) and show it at every gate. With Auth0, you show your ticket once at the entrance. Then you get a **wristband** (a session cookie). After that, the staff only look at your wristband.

**How this app works**

1. You click **Login** in the frontend. It sends you to `http://localhost:3000/login`, and Auth0 does the rest.
2. After login, Auth0 sends you back to the app. The backend saves your **session** in a cookie.
3. The `/profile` route in the backend is protected with `requiresAuth()`. It returns the logged-in user's data.
4. The frontend calls the backend to get that data.

So there is no Firebase token and no `Bearer` header this time. Auth0 and Express handle the session together.

---

## Learning goals

After this assignment you can:

- Explain the difference between token-based login (Firebase) and session-based login (Auth0 with Express)
- Protect an Express route with `requiresAuth()`
- Read the logged-in user's data from `req.oidc.user`
- Send the session cookie from React with `axios` and `withCredentials: true`
- Show different content in the UI depending on the login state

---

## Before you start

1. Finish the Firebase homework first. This assignment uses the same ideas.
2. **Fork** the starter repo on GitHub. Then clone your fork:

   ```bash
   git clone https://github.com/YOUR-USERNAME/Auth0-Express-Starter.git
   cd Auth0-Express-Starter
   ```

3. **Create a new branch called `week14/auth0-homework`** and do all your homework on that branch:

   ```bash
   git checkout -b week14/auth0-homework
   ```

4. In the `backend` folder, copy `.env.example` to a new file called `.env`. Then fill in your own Auth0 settings, like in the video:

   ```bash
   cd backend
   cp .env.example .env
   ```

   Keep `PORT=3000`. Without it, the backend starts on port 5001, and **Login** doesn't work.

5. Start the backend and the client. Check that **Login** works and that the profile page shows your name and picture.

> **Good to know:** When you log out, you don't come back to the app. You see the login page again. That is not a bug in your code: after logout, Auth0 sends you to `http://localhost:3000/`, and that route in `backend/index.js` always starts a new login. To check that you are really logged out, open `http://localhost:5173/profile`. It should say "Not logged in."

### How to work

- **Small steps.** Change one thing, test it in the browser, then take the next step.
- **Commit every step**, with clear messages like `show email on profile page`.
- **Answer the questions** marked **Question:** in a file called `ANSWERS.md`, in full sentences. You only answer the questions of the exercises you do.

### What you must do

Only the **Easy** level is compulsory, and you choose **one** of its two exercises. **Medium** and **Challenging** are optional. Try them if you have time and want to learn more.

---

## Easy (compulsory: choose one)

Choose **one** of these two exercises. You only need to do one.

### Exercise 1: Improve the profile page

The `Profile` component already gets the user's name and picture with `axios`, and shows them. Now you make it better.

1. Show the user's **email address** under their name. Look at the `/profile` response (in the console or the Network tab) to see all the data you get.
2. The profile picture has a bug. Its `borderRadius` is `"50"`, but it should be `"50%"`. Fix it, so the picture is a circle.
3. Add a **Log out** button that goes to `http://localhost:3000/logout`.
4. Right now the page shows the plain text "Loading ...". Make it friendlier with a **loading skeleton**: for example a grey box with inline styles, where the picture and name will be.

> **Hint:** In the backend, the user comes from `req.oidc.user`. Auth0 sends standard OpenID Connect fields, like `given_name`, `family_name`, `name`, `email` and `picture`.


### Exercise 2: Add a new protected route

The backend has a `/secure-data` route that is commented out. Turn it back on, protect it with Auth0, and use it in the frontend.

1. In `backend/index.js`, remove the comments around the `/secure-data` route. Replace `verifyToken` (from the Firebase version) with `requiresAuth()`, in the same way as the `/profile` route:

   ```js
   app.get("/secure-data", requiresAuth(), (req, res) => {
     res.json({
       message: "This is protected data",
       user: req.oidc.user,
     });
   });
   ```

2. In `Profile.jsx`, add a **Fetch secure data** button. It calls the route with `axios` and `withCredentials: true`, in the same way as the profile fetch:

   ```js
   const response = await axios.get("http://localhost:3000/secure-data", {
     withCredentials: true,
   });
   ```

3. When you click the button, show the `message` from the response on the page.
4. Test both cases:
   - Logged in: you see the message.
   - Logged out: you don't get the data. When you are logged out, the profile page has no button to click. So open the profile page while you are logged in, log out **in another tab**, and then click the button in the first tab. Open the **Network** tab and look at what happens to the request.

> **Hint:** `req.oidc.user` in `/secure-data` works just like in `/profile`. You don't need any extra setup.

> **Good to know:** When you are logged out, `requiresAuth()` doesn't answer with a 401. It **redirects** you to the Auth0 login page (status 302). That works for a page in the browser. But for an `axios` call it gives an error, because `axios` can't open a login page. So use a `try/catch` around your `axios` call.

---

## Medium (optional)

Here you write tests for the frontend and the backend. They are optional, but a good habit to build.

### Exercise 3: Unit tests for the profile UI

These tests check your UI logic only. You don't need an Auth0 account or a running backend.

This is a new repo, so you set up Vitest again, like last week.

1. In the `client` folder, install the testing libraries:

   ```bash
   npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
   ```

2. Add a `test` part to your `vite.config.js`:

   ```js
   export default defineConfig({
     plugins: [react()],
     test: {
       environment: "jsdom", // use the fake browser
       globals: true, // clean the page after every test
       setupFiles: "./src/setupTests.js",
     },
   });
   ```

3. Create `client/src/setupTests.js` with one line:

   ```js
   import "@testing-library/jest-dom/vitest";
   ```

4. Add `"test": "vitest"` to the `scripts` in `client/package.json`.

5. Copy this into `client/src/components/Profile/Profile.test.jsx` and run `npm test`:

   ```jsx
   // Profile.test.jsx
   import { render, screen } from "@testing-library/react";
   import { describe, it, expect } from "vitest";

   // A fake version of the Profile component.
   // Now we can test the UI without real calls to the backend.
   const FakeProfile = ({ user, loading }) => {
     if (loading) return <p>Loading ...</p>;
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
         <a href="http://localhost:3000/logout">Log out</a>
         <button>Fetch secure data</button>
       </div>
     );
   };

   describe("Profile UI", () => {
     // Test 1: shows a loading text while the data is on its way
     it("shows a loading message while loading", () => {
       render(<FakeProfile user={null} loading={true} />);
       expect(screen.getByText("Loading ...")).toBeInTheDocument();
     });

     // Test 2: shows "Not logged in." when there is no user
     it("shows not logged in when there is no user", () => {
       render(<FakeProfile user={null} loading={false} />);
       expect(screen.getByText("Not logged in.")).toBeInTheDocument();
     });

     // Test 3: shows given_name when it exists
     it("shows the given name when logged in", () => {
       const fakeUser = {
         given_name: "Ada",
         name: "Ada Lovelace",
         email: "ada@test.com",
         picture: null,
       };
       render(<FakeProfile user={fakeUser} loading={false} />);
       expect(screen.getByText("Hello Ada")).toBeInTheDocument();
     });

     // Test 4: uses name when given_name is missing
     it("falls back to name if given_name is missing", () => {
       const fakeUser = {
         given_name: null,
         name: "Ada Lovelace",
         email: "ada@test.com",
         picture: null,
       };
       render(<FakeProfile user={fakeUser} loading={false} />);
       expect(screen.getByText("Hello Ada Lovelace")).toBeInTheDocument();
     });

     // Test 5: shows the profile picture when there is one
     it("shows the profile picture when logged in", () => {
       const fakeUser = {
         given_name: "Ada",
         name: "Ada Lovelace",
         email: "ada@test.com",
         picture: "http://img.test/pic.jpg",
       };
       render(<FakeProfile user={fakeUser} loading={false} />);
       const img = screen.getByRole("img");
       expect(img).toHaveAttribute("src", "http://img.test/pic.jpg");
     });

     // Test 6: shows no picture when picture is null
     it("does not show an image when there is no picture", () => {
       const fakeUser = {
         given_name: "Ada",
         name: "Ada Lovelace",
         email: "ada@test.com",
         picture: null,
       };
       render(<FakeProfile user={fakeUser} loading={false} />);
       expect(screen.queryByRole("img")).not.toBeInTheDocument();
     });
   });
   ```

6. All 6 tests should pass.

> **Good to know:** These tests check `FakeProfile`, not your real `Profile.jsx`. If you break something in `Profile.jsx`, the tests still pass. So always test the real page in the browser too.

> **Does `npm run lint` give `react/prop-types` errors?** The small test component has no prop types, and it doesn't need them. Add this line to the `rules` in `client/.eslintrc.cjs`:
>
> ```js
> 'react/prop-types': 'off',
> ```

**Question:** Test 4 checks what happens when `given_name` is missing. Why is it useful to test this "fallback"?

### Exercise 4: Integration test for the backend

This test checks your **Express backend**. Are routes blocked when nobody is logged in? Do they give data when someone is logged in?

The real `requiresAuth()` needs a real Auth0 session, so we use a simple fake instead. A request with the header `x-test-user` counts as "logged in".

1. In the `backend` folder, install Vitest:

   ```bash
   npm install -D vitest
   ```

2. Copy this into `backend/index.test.js` and run `npx vitest`. Vitest understands `import` in test files, so you don't need to change `package.json`.

   ```js
   // backend/index.test.js
   import { describe, it, expect, beforeAll, afterAll } from "vitest";
   import express from "express";
   import { createServer } from "node:http";

   // A fake requiresAuth(): block the request if there is no user,
   // let it through if there is one.
   // (The real requiresAuth() redirects to the login page instead of
   // sending a 401. A 401 is simpler to test.)
   const fakeRequiresAuth = (req, res, next) => {
     if (!req.headers["x-test-user"]) {
       return res.status(401).json({ error: "Not authenticated" });
     }
     req.oidc = { user: { name: "Ada", email: "ada@test.com" } };
     next();
   };

   // A small test app, with the same routes as your real backend
   const app = express();
   app.use(express.json());

   app.get("/profile", fakeRequiresAuth, (req, res) => {
     res.json(req.oidc.user);
   });

   app.get("/secure-data", fakeRequiresAuth, (req, res) => {
     res.json({ message: "This is protected data", user: req.oidc.user });
   });

   // Start the server before the tests, and shut it down after
   let server;
   let baseUrl;

   beforeAll(async () => {
     server = createServer(app);
     // port 0 = pick any free port
     await new Promise((resolve) => server.listen(0, resolve));
     const { port } = server.address();
     baseUrl = `http://localhost:${port}`;
   });

   afterAll(() => server.close());

   describe("GET /profile", () => {
     // Test 1: nobody logged in, so it should be blocked
     it("returns 401 when the user is not logged in", async () => {
       const res = await fetch(`${baseUrl}/profile`);
       expect(res.status).toBe(401);
     });

     // Test 2: logged in, so it should return the user's data
     it("returns user data when the user is logged in", async () => {
       const res = await fetch(`${baseUrl}/profile`, {
         headers: { "x-test-user": "true" },
       });
       const data = await res.json();
       expect(res.status).toBe(200);
       expect(data.email).toBe("ada@test.com");
     });
   });

   describe("GET /secure-data", () => {
     // Test 3: nobody logged in, so it should be blocked
     it("returns 401 when the user is not logged in", async () => {
       const res = await fetch(`${baseUrl}/secure-data`);
       expect(res.status).toBe(401);
     });

     // Test 4: logged in, so it should return the protected data
     it("returns protected data when the user is logged in", async () => {
       const res = await fetch(`${baseUrl}/secure-data`, {
         headers: { "x-test-user": "true" },
       });
       const data = await res.json();
       expect(res.status).toBe(200);
       expect(data.message).toMatch(/protected data/i);
     });
   });
   ```

3. All 4 tests should pass.

**Question:** This test uses a fake `requiresAuth()`. What does the test prove about your app, and what does it **not** prove?

---

## Challenging (optional)

Only try this when your Easy exercise works.

### Exercise 5: Show the right links for the login state

Right now the frontend always shows both the **Login** and **Logout** links, even when you are not logged in. Fix this, so the UI shows the real login state.

1. Add a `/me` route to the backend. It returns the user when someone is logged in, and `null` when not:

   ```js
   app.get("/me", (req, res) => {
     res.json(req.oidc.isAuthenticated() ? req.oidc.user : null);
   });
   ```

2. In the frontend, call `/me` when the page loads (with `withCredentials: true`), and save the result in state.
3. Use that state:
   - Not logged in: show only the **Login** link.
   - Logged in: show the user's name and the **Logout** link.

> **Hint:** `/me` must **not** use `requiresAuth()`. It should also work for visitors who are not logged in. If `/me` still sends you to the login page, check that `auth({ authRequired: false, ... })` is set in `backend/middleware/auth.js`.

**Question:** In the Firebase homework, the frontend knew right away if the user was logged in, with `onAuthStateChanged`. Why do you need an extra `/me` call here? Answer in 2–3 sentences.

---

## Additional reading

### Watch and read first

- [Auth0 + Express tutorial](https://www.youtube.com/watch?v=G4wGxFOBovg): this week's video.
- [Auth0 Express quickstart](https://auth0.com/docs/quickstart/webapp/express): the official guide for `express-openid-connect`.

### Read for the exercises

- [express-openid-connect on GitHub](https://github.com/auth0/express-openid-connect): `auth()`, `requiresAuth()` and `req.oidc`. Useful for Exercises 2 and 5.
- [OpenID Connect standard claims](https://openid.net/specs/openid-connect-core-1_0.html#StandardClaims): the list of user fields like `given_name` and `picture`. Useful for Exercise 1.
- [Axios request config](https://axios-http.com/docs/req_config): what `withCredentials` does. Useful for Exercise 2.
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/): `render`, `screen`, `getByRole` and `queryByRole`. Useful for Exercise 3.

### Background

- [MDN: CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS): why the browser needs extra settings to send cookies to another port.

---

## What to hand in

Push your branch `week14/auth0-homework` to your fork with:

- [ ] **Exercise 1 or 2:** working in the browser
- [ ] A commit history with small, clear steps
- [ ] Optional: Exercise 3, `client/src/components/Profile/Profile.test.jsx` with all 6 tests passing
- [ ] Optional: Exercise 4, `backend/index.test.js` with all 4 tests passing
- [ ] Optional: Exercise 5, the right links for the login state
- [ ] `ANSWERS.md`, if you did Exercise 3, 4 or 5

Check that your `.env` file is **not** on GitHub.

You don't have to finish everything. One Easy exercise is the minimum. The rest is for those who want to learn more. If you get stuck, write down what you tried and where it broke. An honest "I got stuck here" is worth more than a copied solution.

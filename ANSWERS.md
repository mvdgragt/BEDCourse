# Week 14 – Auth0 and Express answers

I did both Easy exercises, the two Medium exercises, and Exercise 5.

**How I tested:** I did not use a real Auth0 account. I used a **small test login server** on my own computer that behaves like Auth0: it has a login page, it sends back a signed token, and it can log you out. The app itself is the real one, with the real `express-openid-connect` package. All results below come from tests in the browser on 1 January 2027. I did not test the settings in the Auth0 dashboard or the real Auth0 login page.

To run it with your own account, copy `backend/.env.example` to `backend/.env` and fill in your Auth0 settings.

---

## Exercise 1: Improve the profile page

![Profile page](screenshots/ex1-profile.png)

- The **email** is under the picture.
- The picture is a **circle** now. `"50"` has no unit, so the browser ignored it. `"50%"` works.
- The **Log out** button goes to `http://localhost:3000/logout`. It is a real page change and not an `axios` call, because Auth0 must end its own session too.
- While the data is loading, you see grey boxes in the place of the name, picture and email:

![Loading skeleton](screenshots/ex1-skeleton.png)

Normally it is gone very fast. For the screenshot I held back the answer of the backend.

**What I noticed:** after logging out you don't come back to the app. You see the login page again. Auth0 sends you to `http://localhost:3000/`, and that route in `backend/index.js` always starts a new login. You really are logged out: the profile page then says "Not logged in."

---

## Exercise 2: A new protected route

![Secure data](screenshots/ex2-secure-data.png)

| Test | What happens to the request | What the page shows |
|---|---|---|
| Logged in | `200` with the data | This is protected data |
| Logged out | `302` to the login page, and then the browser blocks it | Could not get the data. Are you still logged in? |

When you are logged out, the profile page only shows "Not logged in.", so there is no button to click. To test it, I opened the profile page, logged out **in another tab**, and then clicked the button in the first tab.

`axios` follows the `302` to the login page, but that page is on another site and doesn't allow my frontend to read it (CORS). So `axios` gives an error without a status code. My message is a question, because the same error also comes when the backend is not running.

---

## Exercise 3: Unit tests for the profile UI

All 6 tests pass.

**Question: Test 4 checks what happens when `given_name` is missing. Why is it useful to test this "fallback"?**

Not every user has a `given_name`. It depends on how they log in: someone who registers with only an email and a password may not have one. Then the page must use `name`, or it says "Hello" with nothing after it.

When I build the app, I log in with my own account, and that one probably has a first name. So I would never see this problem myself. The test checks it every time. I removed the fallback from `FakeProfile`, and only Test 4 failed.

**What these tests don't check:** they test `FakeProfile`, not my real component. When I removed the fallback from the real `Profile.jsx`, all 6 tests still passed.

---

## Exercise 4: Integration test for the backend

All 4 tests pass.

**Question: This test uses a fake `requiresAuth()`. What does the test prove about your app, and what does it not prove?**

It proves that the **idea** works: when a check stands in front of a route, a visitor without a login gets no data, and a logged-in user gets the right data in the right format.

It does **not** prove that my real backend is safe. The test builds its own small app and never opens `backend/index.js`. I tried this: I removed `requiresAuth()` from the real `/secure-data` route. All 4 tests still passed, but the real backend gave "This is protected data" to someone who was not logged in.

It also doesn't test the login itself, the session cookie or my Auth0 settings. And the real `requiresAuth()` sends a `302` to the login page, not a `401`.

---

## Exercise 5: Show the right links for the login state

| Logged out | Logged in |
|---|---|
| ![Logged out](screenshots/ex5-logged-out.png) | ![Logged in](screenshots/ex5-logged-in.png) |

The header and the login page both use `/me`. I put that call in one small hook, `useUser`, so I didn't have to write it twice. While the answer is on its way, I show no Login or Logout link, so you don't see the wrong one for a moment. After a refresh you are still logged in.

**Question: In the Firebase homework, the frontend knew right away if the user was logged in, with `onAuthStateChanged`. Why do you need an extra `/me` call here?**

With Firebase, the login happened in the frontend, and Firebase kept the user in the browser. Here the backend does the login and keeps it in a session cookie, and JavaScript can't read that cookie, because it is `httpOnly`. Only the backend can open it, so the frontend has to ask: "who is logged in?"

# Week 14 – Firebase Authentication answers

I did both Easy exercises, the two Medium exercises, and Exercise 5 with the loading state.

**How I tested:** I used the **Firebase emulator**, a fake Firebase that runs on my own computer. All results below come from real tests with it on 1 January 2027. I did not test with a real Firebase project. That means I did not create a GitHub OAuth App (steps 1–3 of Exercise 1), or turn on the providers in the Firebase console. With the emulator, the login window is a test page and not the real GitHub page.

To run it yourself:

1. Run `firebase emulators:start --only auth --project demo-week14` in a folder with a `firebase.json` that turns on the auth emulator.
2. Set `VITE_FIREBASE_EMULATOR=http://127.0.0.1:9099` in `client/.env`.
3. Start the backend with `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`.

With your own Firebase config, leave both settings out.

---

## Exercise 1: Login with GitHub

![Logged in with GitHub](screenshots/ex1-github-login.png)

The name, the email and the start of the token show up, and **Fetch secure data** works. The Google button still works too. I only show the first 20 characters of the token, because anyone who has the whole token can use the API as that user for one hour.

**Question: You didn't change the backend. Why does Fetch secure data still work?**

GitHub only tells Firebase who I am. After that, Firebase makes its own token, and my client always sends that Firebase token to the backend. It never sends something from GitHub.

The backend asks `firebase-admin` one thing: is this a real, valid token from my Firebase project? The answer doesn't depend on the login method. The token does say which one I used (mine said `github.com`), but my backend doesn't look at that. It is like the passport in the assignment: the border guard checks the passport, not the office.

---

## Exercise 2: Register and log in with email

![Wrong password](screenshots/ex2-wrong-password.png)

| Test | `error.code` | What the user sees |
|---|---|---|
| Password too short | `auth/weak-password` | Choose a password with at least 6 characters. |
| Email already registered | `auth/email-already-in-use` | This email already has an account. Log in instead. |
| Wrong password, protection **on** | `auth/invalid-login-credentials` | The email or password is wrong. |
| Unknown email, protection **on** | `auth/invalid-login-credentials` | The email or password is wrong. |
| Wrong password, protection **off** | `auth/wrong-password` | The email or password is wrong. |
| Unknown email, protection **off** | `auth/user-not-found` | The email or password is wrong. |
| Login window closed | `auth/popup-closed-by-user` | You closed the login window. Try again. |

The assignment says that a wrong password gives `auth/invalid-credential`. I got `auth/invalid-login-credentials`, because this project uses version 10.4 of the `firebase` package. Newer versions use the new name. My code knows both.

A user who registers with an email has no `displayName`, so the page shows "no name".

**Question: Why does Firebase give the same error for a wrong password and an unknown email? How does that protect your users?**

If the errors are different, an attacker can try a long list of email addresses and see which ones have an account. Then they only have to guess passwords for those, or send those people fake emails about this app. Only the fact that someone has an account can already be private, for example in a health app.

With one error for both cases, the attacker learns nothing. My message must do the same, so I also show one text for the old codes.

The protection is not complete. With protection on, **Register** still said that an email was already in use.

---

## Exercise 3: Unit tests for the login UI

All 5 tests pass, and so does my own. My test checks that the email and password fields show up before login, that the password field hides what you type, and that both are gone after login.

The install command from the assignment failed at first with `ERESOLVE`. The newest Vitest needs Vite 6 or higher, and this project had Vite 4. I updated Vite first:

```bash
npm install -D vite@latest @vitejs/plugin-react@latest
```

**Question: What is the difference between `queryByText` and `getByText`, and why does Test 2 need `queryByText`?**

Both look for a text on the page. When the text is not there, `getByText` throws an error, and `queryByText` gives back `null`.

Test 2 checks that the buttons are **gone**. I tried it with `getByText`, and the test failed with "Unable to find an element with the text: Google login". The page was right, but the test stopped before it could check anything. With `queryByText` the test gets `null`, and `.not.toBeInTheDocument()` accepts that.

For things that must be on the page, `getByText` is better, because its error shows what was on the page instead.

**What these tests don't check:** they test `FakeLogin` and not my real component. I removed the GitHub button from `Login.jsx` as an experiment, and all 6 tests still passed.

---

## Exercise 4: Integration test for the secure API

All 3 tests pass, and so does my own. My test sends `Authorization: test-token`, without `Bearer`. I expected `401`, and the test agrees. The code splits the header at the space and takes the second part. There is no second part, so it answers "No token provided", even though the token itself is right.

**Question: Why do we need both Test 2 and Test 3? What bug could slip through with only Test 3?**

Test 3 checks that the door opens for the right person. Test 2 checks that it stays closed for everyone else.

With only Test 3, an API that accepts **every** token looks fine. I tried this by removing the line that checks the token. Test 3 still passed, and only Test 2 failed: "expected 200 to be 401". Without Test 2, anyone could get the protected data with a made-up token, and all my tests would be green.

---

## Exercise 5: Don't lose the user on page refresh

| | Before | After |
|---|---|---|
| Refresh the page | Login buttons again | Still logged in |
| Go to Home and back | Login buttons again | Still logged in |
| Login buttons flash during loading | Yes | No |
| Sign out, then refresh | – | Logged out |

**Question: Why does this matter in a real app? Which problem does it solve?**

Without it, users must log in again after every refresh, and in my app even after a click on Home, although Firebase still knows who they are. That is annoying, and users could think that the app is broken or that their session is gone. The loading state also prevents that a logged-in user sees the login buttons for a moment.

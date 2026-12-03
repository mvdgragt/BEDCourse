### Exercise 1 – Improve the profile page

**Question: Which fields did you find in the `/profile` response? Which ones did you not expect?**

- Answer: The `/profile` response contains several fields provided by Auth0:

- `name`
- `given_name`
- `family_name`
- `email`
- `email_verified`
- `picture`

I expected to find the user's name and picture. I did not expect to receive additional fields such as `email_verified`, `given_name`, and `family_name`. These fields provide more information about the authenticated user.

### Exercise 2 – Add a new protected route

**Why do you need `withCredentials: true`? What happens if you remove it?**

- Answer: I need `withCredentials: true` so Axios sends the Auth0 session cookie with the request to the backend. The backend uses this cookie to recognize the authenticated user and allow access to the protected `/secure-data` route.

If I remove `withCredentials: true`, the browser does not send the session cookie with the cross-origin request. The backend cannot recognize the user as authenticated, so `requiresAuth()` redirects the request to the Auth0 login page instead of returning the protected data.

# Exercise 3: Unit tests for the profile UI

### Question: Test 4 checks what happens when given_name is missing. Why is it useful to test this

"fallback"?

- Answer: It is useful because not every user profile contains a given_name field. Testing the fallback ensures that the application still displays the user's full name if given_name is missing, instead of showing an empty or incorrect greeting.

### Exercise 4 – Integration test for the backend

##### Question: This test uses a fake requiresAuth() . What does the test prove about your app, and what does it not prove?

- Answer: The test proves that the /profile and /secure-data routes block unauthenticated users and return the expected data when a user is authenticated.

However, it does not prove that real Auth0 authentication works because it uses fake authentication middleware instead of the real requiresAuth(). It does not test the actual Auth0 login process, session cookies, or Auth0 configuration.





### Exercise 5: Show the right links for the login state


##### Question: In the Firebase homework, the frontend knew right away if the user was logged in, with onAuthStateChanged . Why do you need an extra /me call here?
- Answer:In the Firebase homework, Firebase provided onAuthStateChanged to automatically notify the frontend when the authentication state changed. With Auth0 and Express, the authentication session is stored and managed on the backend using cookies. Therefore, the frontend needs to call the /me endpoint with withCredentials: true to ask the backend whether the user is authenticated and retrieve the user's information.
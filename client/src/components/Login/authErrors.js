// Firebase gives codes for developers. Users get a text that says what they can do.
const messages = {
  "auth/invalid-credential": "The email or password is wrong.",
  // The same error, but in older versions of the firebase package, like the one in this project.
  "auth/invalid-login-credentials": "The email or password is wrong.",
  // Older Firebase projects, without email enumeration protection, still give these two.
  "auth/wrong-password": "The email or password is wrong.",
  "auth/user-not-found": "The email or password is wrong.",
  "auth/email-already-in-use": "This email already has an account. Log in instead.",
  "auth/weak-password": "Choose a password with at least 6 characters.",
  "auth/invalid-email": "This is not a valid email address.",
  "auth/missing-password": "Fill in your password.",
  "auth/popup-closed-by-user": "You closed the login window. Try again.",
  "auth/popup-blocked": "Your browser blocked the login window. Allow pop-ups and try again.",
  "auth/account-exists-with-different-credential":
    "You already have an account with this email. Log in the way you did before.",
  "auth/network-request-failed": "No connection. Check your internet and try again.",
};

export const getAuthMessage = (code) => messages[code] ?? "Something went wrong. Try again.";

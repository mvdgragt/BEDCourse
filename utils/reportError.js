import * as Sentry from "@sentry/node";

// Use this for real problems only, not for mistakes made by the user.
export const reportError = (error, feature) => {
  console.error(error); // for the developer who is looking at the terminal now
  Sentry.captureException(error, { tags: { feature } });
};

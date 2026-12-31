import "dotenv/config";
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV || "development",
  // Sentry skips an error that looks the same as the one before it. When the database
  // is down, every route gives the same Sequelize error, so we would only see the first
  // route. Without "Dedupe" they all arrive, and Sentry groups them in the dashboard.
  integrations: (defaults) => defaults.filter(({ name }) => name !== "Dedupe"),
});

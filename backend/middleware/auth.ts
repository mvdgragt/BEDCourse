import dotenv from "dotenv";
import { auth, type ConfigParams } from "express-openid-connect";
import { z } from "zod";

dotenv.config();

// Check the .env values once at startup, so a missing or wrong value
// gives a clear error instead of a confusing Auth0 failure later.
const envSchema = z.object({
  SECRET: z.string().min(32, "SECRET must be at least 32 characters"),
  BASE_URL: z.url(),
  CLIENT_ID: z.string().min(1),
  ISSUER: z.url(),
});

const result = envSchema.safeParse(process.env);
if (!result.success) {
  console.error(`Invalid .env settings:\n${z.prettifyError(result.error)}`);
  process.exit(1);
}
const env = result.data;

// Auth0 configuration
const config: ConfigParams = {
  authRequired: false,
  auth0Logout: true,
  secret: env.SECRET,
  baseURL: env.BASE_URL,
  clientID: env.CLIENT_ID,
  issuerBaseURL: env.ISSUER,
  routes: {
    // We define our own /login route in index.js (it returns to the React app)
    login: false,
    // After logout, go back to the React app instead of the backend's "/"
    // (which would start a new login straight away)
    postLogoutRedirect: "http://localhost:5173",
  },
};
export const authMiddleware = auth(config);

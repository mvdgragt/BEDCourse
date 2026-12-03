import { auth } from "express-openid-connect";
import dotenv from "dotenv";

dotenv.config();

// Auth0 configuration
const config = {
  authRequired: false, // set to true to require authentication for all routes
  auth0Logout: true,
  secret: process.env.SECRET,
  baseURL: process.env.BASE_URL,
  clientID: process.env.CLIENT_ID,
  issuerBaseURL: process.env.ISSUER_BASE_URL,
  routes: {
    postLogoutRedirect: "http://localhost:3100"
  }
};
export const authMiddleware = auth(config);

import type { NextFunction, Request, Response } from "express";

// For API routes: answer 401 with JSON when the user is not logged in.
// (requiresAuth() from express-openid-connect redirects to the Auth0
// login page instead, which is what you want for pages, not for an API.)
export const requireLogin = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.oidc.isAuthenticated()) {
    res.status(401).json({ error: "You must be logged in" });
    return;
  }
  next();
};

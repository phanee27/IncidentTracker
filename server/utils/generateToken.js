const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'token';

// Cookie settings shared by login and logout so the cookie is cleared correctly.
const cookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true, // not readable from JavaScript in the browser
    secure: isProduction, // HTTPS only in production
    // The React app and the API share one origin (see server.js), so Lax is enough
    // and it also stops the cookie from being sent on cross-site requests (CSRF).
    sameSite: 'lax',
    path: '/',
  };
};

// Signs a JWT with the user's id and stores it in an HttpOnly cookie.
const generateToken = (res, userId) => {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });

  // Make the cookie expire at the same moment as the token itself.
  const { exp } = jwt.decode(token);
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), expires: new Date(exp * 1000) });

  return token;
};

const clearToken = (res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions());
};

module.exports = { generateToken, clearToken, COOKIE_NAME };

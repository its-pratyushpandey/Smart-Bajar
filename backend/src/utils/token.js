import jwt from 'jsonwebtoken';
import env from '../config/env.js';

export const signAccessToken = (payload) =>
  jwt.sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn });

export const signRefreshToken = (payload) =>
  jwt.sign(payload, env.jwt.refreshSecret, { expiresIn: env.jwt.refreshExpiresIn });

export const verifyAccessToken = (token) => jwt.verify(token, env.jwt.secret);

export const verifyRefreshToken = (token) => jwt.verify(token, env.jwt.refreshSecret);

export const issueTokens = (user) => {
  const payload = { id: String(user._id), role: user.role, email: user.email };
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken({ id: String(user._id) }),
  };
};

export default { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken, issueTokens };

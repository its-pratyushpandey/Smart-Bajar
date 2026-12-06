import User from '../models/User.js';
import Customer from '../models/Customer.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import { issueTokens, verifyRefreshToken, signAccessToken } from '../utils/token.js';
import { ROLES } from '../config/constants.js';
import * as loyalty from '../services/loyaltyService.js';

export const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  phone: u.phone,
  avatar: u.avatar,
  addresses: u.addresses,
  wishlist: u.wishlist,
  isActive: u.isActive,
  createdAt: u.createdAt,
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone = '', role = ROLES.CUSTOMER } = req.body;
  const existing = await User.findOne({ email: String(email).toLowerCase() });
  if (existing) throw ApiError.conflict('An account with this email already exists.');

  const allowedRoles = [ROLES.CUSTOMER, ROLES.SHOP_OWNER];
  const finalRole = allowedRoles.includes(role) ? role : ROLES.CUSTOMER;

  const user = await User.create({ name, email, password, phone, role: finalRole });
  if (finalRole === ROLES.CUSTOMER) await loyalty.getOrCreateCustomer(user._id);

  const tokens = issueTokens(user);
  return sendCreated(res, { user: publicUser(user), ...tokens }, 'Account created successfully.');
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !user.isActive) throw ApiError.unauthorized('Invalid email or password.');
  const match = await user.comparePassword(password);
  if (!match) throw ApiError.unauthorized('Invalid email or password.');

  user.lastLoginAt = new Date();
  await user.save();

  const payload = { user: publicUser(user), ...issueTokens(user) };
  if (user.role === ROLES.CUSTOMER) {
    const customer = await loyalty.getOrCreateCustomer(user._id);
    payload.loyalty = { points: customer.loyaltyPoints, tier: customer.loyaltyTier };
  }
  return sendSuccess(res, payload, 'Signed in successfully.');
});

export const me = asyncHandler(async (req, res) => {
  let loyaltyInfo = null;
  if (req.user.role === ROLES.CUSTOMER) {
    const customer = await Customer.findOne({ user: req.user._id }).populate('recentlyViewed', 'name price images');
    loyaltyInfo = customer
      ? {
          points: customer.loyaltyPoints,
          lifetimePoints: customer.lifetimePoints,
          tier: customer.loyaltyTier,
          ordersCount: customer.ordersCount,
          totalSpent: customer.totalSpent,
          preferences: customer.preferences,
          recentlyViewed: customer.recentlyViewed,
        }
      : null;
  }
  return sendSuccess(res, { user: publicUser(req.user), loyalty: loyaltyInfo });
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw ApiError.badRequest('Refresh token is required.');
  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired refresh token.');
  }
  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) throw ApiError.unauthorized('Account unavailable.');
  const accessToken = signAccessToken({ id: String(user._id), role: user.role, email: user.email });
  return sendSuccess(res, { accessToken }, 'Token refreshed.');
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, avatar } = req.body;
  const user = await User.findById(req.user._id);
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (avatar !== undefined) user.avatar = avatar;
  await user.save();
  return sendSuccess(res, { user: publicUser(user) }, 'Profile updated.');
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) throw ApiError.badRequest('Current and new password are required.');
  if (String(newPassword).length < 6) throw ApiError.badRequest('New password must be at least 6 characters.');
  const user = await User.findById(req.user._id).select('+password');
  const match = await user.comparePassword(currentPassword);
  if (!match) throw ApiError.badRequest('Current password is incorrect.');
  user.password = newPassword;
  await user.save();
  return sendSuccess(res, null, 'Password changed successfully.');
});

export const addAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const address = req.body;
  if (address.isDefault) user.addresses.forEach((a) => { a.isDefault = false; });
  user.addresses.push(address);
  await user.save();
  return sendCreated(res, { addresses: user.addresses }, 'Address added.');
});

export const updateAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.addressId);
  if (!address) throw ApiError.notFound('Address not found.');
  Object.assign(address, req.body);
  if (req.body.isDefault) user.addresses.forEach((a) => { a.isDefault = a._id.equals(address._id); });
  await user.save();
  return sendSuccess(res, { addresses: user.addresses }, 'Address updated.');
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.addressId);
  if (!address) throw ApiError.notFound('Address not found.');
  address.deleteOne();
  await user.save();
  return sendSuccess(res, { addresses: user.addresses }, 'Address removed.');
});

export const getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'wishlist',
    populate: { path: 'shop', select: 'name floor' },
  });
  return sendSuccess(res, user.wishlist || []);
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product) throw ApiError.notFound('Product not found.');
  const user = await User.findById(req.user._id);
  const idx = user.wishlist.findIndex((id) => String(id) === String(productId));
  let added;
  if (idx === -1) {
    user.wishlist.push(productId);
    added = true;
  } else {
    user.wishlist.splice(idx, 1);
    added = false;
  }
  await user.save();
  return sendSuccess(res, { added, wishlist: user.wishlist }, added ? 'Added to wishlist.' : 'Removed from wishlist.');
});

export default {
  register,
  login,
  me,
  refresh,
  updateProfile,
  changePassword,
  addAddress,
  updateAddress,
  deleteAddress,
  getWishlist,
  toggleWishlist,
};

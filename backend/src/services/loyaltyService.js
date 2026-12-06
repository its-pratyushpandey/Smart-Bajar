import Customer from '../models/Customer.js';
import LoyaltyTransaction from '../models/LoyaltyTransaction.js';
import Notification from '../models/Notification.js';
import env from '../config/env.js';
import { LOYALTY_TYPES, NOTIFICATION_TYPES } from '../config/constants.js';
import { emitToUser } from '../realtime.js';

export const pointsToCurrency = (points) =>
  Math.round((Number(points) || 0) * env.business.loyaltyPointValue * 100) / 100;

export const amountToPoints = (amount) =>
  Math.floor((Number(amount) || 0) * env.business.loyaltyPointsPerUnit);

export const getOrCreateCustomer = async (userId, session = null) => {
  let customer = await Customer.findOne({ user: userId }).session(session);
  if (!customer) {
    const created = await Customer.create([{ user: userId }], session ? { session } : {});
    customer = Array.isArray(created) ? created[0] : created;
  }
  return customer;
};

const writeTransaction = async (customer, payload, session) => {
  const doc = {
    customer: customer.user,
    balanceAfter: customer.loyaltyPoints,
    ...payload,
  };
  const created = await LoyaltyTransaction.create([doc], session ? { session } : {});
  return Array.isArray(created) ? created[0] : created;
};

export const awardPoints = async (userId, points, { order, description = 'Points earned', session = null } = {}) => {
  const value = Math.max(0, Math.floor(points));
  if (!value) return null;
  const customer = await getOrCreateCustomer(userId, session);
  customer.loyaltyPoints += value;
  customer.lifetimePoints = (customer.lifetimePoints || 0) + value;
  customer.recomputeTier();
  await customer.save(session ? { session } : {});

  const tx = await writeTransaction(
    customer,
    {
      type: LOYALTY_TYPES.EARN,
      points: value,
      description,
      order: order?._id || null,
      orderNumber: order?.orderNumber || '',
      monetaryValue: pointsToCurrency(value),
    },
    session
  );

  if (!session) {
    emitToUser(String(userId), 'loyalty:updated', {
      loyaltyPoints: customer.loyaltyPoints,
      tier: customer.loyaltyTier,
    });
  }
  return tx;
};

export const redeemPoints = async (userId, points, { order, description = 'Points redeemed', session = null } = {}) => {
  const value = Math.max(0, Math.floor(points));
  if (!value) return { redeemed: 0, discount: 0 };
  const customer = await getOrCreateCustomer(userId, session);
  if (customer.loyaltyPoints < value) {
    throw new Error('Insufficient loyalty points');
  }
  customer.loyaltyPoints -= value;
  await customer.save(session ? { session } : {});

  await writeTransaction(
    customer,
    {
      type: LOYALTY_TYPES.REDEEM,
      points: -value,
      description,
      order: order?._id || null,
      orderNumber: order?.orderNumber || '',
      monetaryValue: pointsToCurrency(value),
    },
    session
  );
  return { redeemed: value, discount: pointsToCurrency(value) };
};

export const revokePoints = async (userId, points, { order, description = 'Points reversed', session = null } = {}) => {
  const value = Math.max(0, Math.floor(points));
  if (!value) return null;
  const customer = await getOrCreateCustomer(userId, session);
  const applied = Math.min(value, customer.loyaltyPoints);
  customer.loyaltyPoints -= applied;
  await customer.save(session ? { session } : {});
  return writeTransaction(
    customer,
    {
      type: LOYALTY_TYPES.REFUND,
      points: -applied,
      description,
      order: order?._id || null,
      orderNumber: order?.orderNumber || '',
    },
    session
  );
};

export const refundLoyaltyDiscount = async (userId, points, { order, description = 'Loyalty discount refunded', session = null } = {}) => {
  const value = Math.max(0, Math.floor(points));
  if (!value) return null;
  const customer = await getOrCreateCustomer(userId, session);
  customer.loyaltyPoints += value;
  await customer.save(session ? { session } : {});
  return writeTransaction(
    customer,
    {
      type: LOYALTY_TYPES.ADJUST,
      points: value,
      description,
      order: order?._id || null,
      orderNumber: order?.orderNumber || '',
      monetaryValue: pointsToCurrency(value),
    },
    session
  );
};

export const notifyLoyalty = async (userId, points, tier) => {
  await Notification.create({
    user: userId,
    title: 'Loyalty points updated',
    message: `You earned ${points} loyalty points. Your balance is now ${tier ? `at ${tier} tier` : 'updated'}.`,
    type: NOTIFICATION_TYPES.LOYALTY,
    icon: 'award',
    priority: 'low',
  });
};

export default {
  pointsToCurrency,
  amountToPoints,
  getOrCreateCustomer,
  awardPoints,
  redeemPoints,
  revokePoints,
  refundLoyaltyDiscount,
  notifyLoyalty,
};

// Central place for enums / magic strings shared across the backend.

export const AI_PROVIDER_ORDER = Object.freeze(['groq', 'gemini']);

export const ROLES = Object.freeze({
  ADMIN: 'admin',
  SHOP_OWNER: 'shop_owner',
  CUSTOMER: 'customer',
});

export const ORDER_STATUS = Object.freeze({
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  RETURNED: 'returned',
});

export const ORDER_STATUS_FLOW = [
  ORDER_STATUS.PENDING,
  ORDER_STATUS.CONFIRMED,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.SHIPPED,
  ORDER_STATUS.OUT_FOR_DELIVERY,
  ORDER_STATUS.DELIVERED,
];

export const PAYMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
  PARTIALLY_REFUNDED: 'partially_refunded',
});

export const PAYMENT_METHODS = Object.freeze({
  CASH: 'cash',
  CARD: 'card',
  UPI: 'upi',
  NET_BANKING: 'net_banking',
  WALLET: 'wallet',
});

export const PAYMENT_METHOD_LABELS = {
  cash: 'Cash',
  card: 'Credit / Debit Card',
  upi: 'UPI',
  net_banking: 'Net Banking',
  wallet: 'Wallet',
};

export const RETURN_STATUS = Object.freeze({
  REQUESTED: 'requested',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  PICKED_UP: 'picked_up',
  REFUND_INITIATED: 'refund_initiated',
  REFUNDED: 'refunded',
  COMPLETED: 'completed',
});

export const RETURN_REASONS = [
  'Damaged / defective item',
  'Wrong item delivered',
  'Item does not match description',
  'Size / fit issue',
  'Changed my mind',
  'Better price elsewhere',
  'Late delivery',
  'Other',
];

export const NOTIFICATION_TYPES = Object.freeze({
  ORDER: 'order',
  SALE: 'sale',
  DISCOUNT: 'discount',
  RETURN: 'return',
  REFUND: 'refund',
  REVIEW: 'review',
  LOYALTY: 'loyalty',
  INVENTORY: 'inventory',
  SYSTEM: 'system',
});

export const LOYALTY_TYPES = Object.freeze({
  EARN: 'earn',
  REDEEM: 'redeem',
  ADJUST: 'adjust',
  EXPIRE: 'expire',
  REFUND: 'refund',
});

export const PRODUCT_AVAILABILITY = Object.freeze({
  IN_STOCK: 'in_stock',
  LOW_STOCK: 'low_stock',
  OUT_OF_STOCK: 'out_of_stock',
});

export const LOW_STOCK_THRESHOLD = 10;

export const AI_FEATURES = Object.freeze({
  SHOPPING_ASSISTANT: 'shopping_assistant',
  RECOMMENDATIONS: 'recommendations',
  MALL_NAVIGATOR: 'mall_navigator',
  VISUAL_SEARCH: 'visual_search',
  PRICE_COMPARISON: 'price_comparison',
  DISCOUNT_PREDICTOR: 'discount_predictor',
  DEMAND_FORECAST: 'demand_forecast',
  INVENTORY_INTELLIGENCE: 'inventory_intelligence',
  SALES_PREDICTION: 'sales_prediction',
  BEHAVIOR_ANALYTICS: 'behavior_analytics',
  SENTIMENT_ANALYSIS: 'sentiment_analysis',
  REVIEW_SUMMARY: 'review_summary',
  RETURN_ASSISTANT: 'return_assistant',
  SUPPORT_CHAT: 'support_chat',
  PERSONALIZED_EXPERIENCE: 'personalized_experience',
});

import ApiError from './ApiError.js';

export const getPagination = (query = {}, { defaultLimit = 12, maxLimit = 100 } = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  let limit = parseInt(query.limit, 10) || defaultLimit;
  if (limit < 1) limit = defaultLimit;
  if (limit > maxLimit) limit = maxLimit;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const buildPaginationMeta = ({ page, limit, total }) => ({
  page,
  limit,
  total,
  pages: Math.max(1, Math.ceil(total / limit)),
  hasNext: page * limit < total,
  hasPrev: page > 1,
});

export const parseSort = (sort, allowedFields = [], fallback = '-createdAt') => {
  if (!sort) return fallback;
  const raw = String(sort).split(',')[0].trim();
  const direction = raw.startsWith('-') ? -1 : 1;
  const field = raw.replace(/^[-+]/, '');
  if (!allowedFields.includes(field)) return fallback;
  return { [field]: direction };
};

export const ensureObjectId = (id, label = 'id') => {
  if (!/^[0-9a-fA-F]{24}$/.test(String(id))) {
    throw ApiError.badRequest(`Invalid ${label}`);
  }
  return id;
};

export default { getPagination, buildPaginationMeta, parseSort, ensureObjectId };

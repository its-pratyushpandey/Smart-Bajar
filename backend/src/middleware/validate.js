import ApiError from '../utils/ApiError.js';

/**
 * Tiny declarative validator.
 * Usage: validateBody({ email: { required: true, type: 'string', email: true } })
 */
const typeChecks = {
  string: (v) => typeof v === 'string',
  number: (v) => typeof v === 'number' && Number.isFinite(v),
  boolean: (v) => typeof v === 'boolean',
  array: (v) => Array.isArray(v),
  object: (v) => v !== null && typeof v === 'object' && !Array.isArray(v),
};

export const validateBody = (rules) => (req, _res, next) => {
  const errors = [];
  for (const [field, rule] of Object.entries(rules)) {
    const value = req.body?.[field];
    const missing = value === undefined || value === null || value === '';
    if (rule.required && missing) {
      errors.push({ field, message: `${field} is required` });
      continue;
    }
    if (missing) continue;
    if (rule.type && typeChecks[rule.type] && !typeChecks[rule.type](value)) {
      errors.push({ field, message: `${field} must be a valid ${rule.type}` });
      continue;
    }
    if (rule.email && !/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(String(value))) {
      errors.push({ field, message: `${field} must be a valid email` });
    }
    if (rule.minLength && String(value).length < rule.minLength) {
      errors.push({ field, message: `${field} must be at least ${rule.minLength} characters` });
    }
    if (rule.maxLength && String(value).length > rule.maxLength) {
      errors.push({ field, message: `${field} must be under ${rule.maxLength} characters` });
    }
    if (rule.enum && !rule.enum.includes(value)) {
      errors.push({ field, message: `${field} must be one of: ${rule.enum.join(', ')}` });
    }
    if (rule.min !== undefined && Number(value) < rule.min) {
      errors.push({ field, message: `${field} must be at least ${rule.min}` });
    }
    if (rule.max !== undefined && Number(value) > rule.max) {
      errors.push({ field, message: `${field} must be at most ${rule.max}` });
    }
    if (rule.custom) {
      const msg = rule.custom(value, req.body);
      if (msg) errors.push({ field, message: msg });
    }
  }
  if (errors.length) return next(ApiError.badRequest('Validation failed', errors));
  return next();
};

export default { validateBody };

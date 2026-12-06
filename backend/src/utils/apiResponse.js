// Unified API response envelope used by every controller.
// success: { success: true, message?, data }
// paginated: { success: true, message?, data: [], pagination: {...} }

export const sendSuccess = (res, data = null, message = null, statusCode = 200) => {
  const body = { success: true };
  if (message) body.message = message;
  body.data = data;
  return res.status(statusCode).json(body);
};

export const sendCreated = (res, data = null, message = 'Created successfully') =>
  sendSuccess(res, data, message, 201);

export const sendPaginated = (res, items, pagination, message = null) => {
  const body = { success: true };
  if (message) body.message = message;
  body.data = items;
  body.pagination = pagination;
  return res.status(200).json(body);
};

export default { sendSuccess, sendCreated, sendPaginated };

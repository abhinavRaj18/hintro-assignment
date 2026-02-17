/**
 * RESPONSE FORMATTER
 * Standardized API response format
 */

class ResponseFormatter {
  static success(data, message = 'Success', statusCode = 200) {
    return {
      success: true,
      statusCode,
      message,
      data,
      timestamp: new Date().toISOString(),
    };
  }

  static error(message, statusCode = 400, error = null, data = null) {
    return {
      success: false,
      statusCode,
      message,
      error: error ? error.message : null,
      data,
      timestamp: new Date().toISOString(),
    };
  }

  static paginated(data, page, limit, total, message = 'Success') {
    return {
      success: true,
      message,
      data,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      timestamp: new Date().toISOString(),
    };
  }
}

module.exports = ResponseFormatter;

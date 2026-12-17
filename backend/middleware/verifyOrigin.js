const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
const stripeWebhookPath = "/api/payments/stripe/webhook";

export function validateClientOrigin(clientOrigin, environment = process.env.NODE_ENV) {
  let parsedOrigin;
  try {
    parsedOrigin = new URL(clientOrigin);
  } catch {
    throw new Error("CLIENT_ORIGIN must be a valid HTTP or HTTPS origin.");
  }

  if (
    !["http:", "https:"].includes(parsedOrigin.protocol) ||
    parsedOrigin.origin !== clientOrigin
  ) {
    throw new Error("CLIENT_ORIGIN must be an HTTP or HTTPS origin without a path.");
  }

  if (environment !== "development" && parsedOrigin.protocol !== "https:") {
    throw new Error("CLIENT_ORIGIN must use HTTPS outside development.");
  }

  return parsedOrigin.origin;
}

export function createOriginGuard(clientOrigin) {
  return function verifyOrigin(request, response, next) {
    if (
      safeMethods.has(request.method) ||
      request.path === stripeWebhookPath
    ) {
      return next();
    }

    if (request.get("origin") !== clientOrigin) {
      return response.status(403).json({
        success: false,
        message: "Request origin is not allowed.",
      });
    }

    return next();
  };
}

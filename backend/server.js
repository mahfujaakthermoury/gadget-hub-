import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { createAuthRouter } from "./routes/authRoutes.js";
import { createAdminRouter } from "./routes/adminRoutes.js";
import { createCatalogRouter } from "./routes/catalogRoutes.js";
import { createOrderRouter, createMyOrdersRouter } from "./routes/orderRoutes.js";
import { createProfileRouter } from "./routes/profileRoutes.js";
import { createPublicSettingsRouter } from "./routes/settingsRoutes.js";
import { createPaymentRouter } from "./routes/paymentRoutes.js";
import { createStripeWebhookController } from "./controllers/paymentController.js";
import { connectToDatabase } from "./db.js";
import {
  createOriginGuard,
  parseClientOrigins,
  validateClientOrigin,
} from "./middleware/verifyOrigin.js";

export function createApp() {
  const clientOrigin = process.env.CLIENT_ORIGIN;
  const configuredProxyHops = process.env.TRUST_PROXY_HOPS || "0";
  const trustProxyHops = Number(configuredProxyHops);

  if (!/^(0|[1-9]\d*)$/u.test(configuredProxyHops) || !Number.isSafeInteger(trustProxyHops)) {
    throw new Error("TRUST_PROXY_HOPS must be a non-negative integer.");
  }

  if (!clientOrigin || clientOrigin === "*") {
    throw new Error("CLIENT_ORIGIN must be set to an explicit storefront origin.");
  }

  const allowedClientOrigins = parseClientOrigins(clientOrigin);
  allowedClientOrigins.forEach((origin) => validateClientOrigin(origin));

  const app = express();
  app.set("trust proxy", trustProxyHops);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedClientOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      credentials: true,
    }),
  );
  app.use(createOriginGuard(clientOrigin));
  app.post(
    "/api/payments/stripe/webhook",
    express.raw({ type: "application/json" }),
    createStripeWebhookController(),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use("/api/auth", createAuthRouter());
  app.use("/api/admin", createAdminRouter());
  app.use("/api/catalog", createCatalogRouter());
  app.use("/api/orders", createOrderRouter());
  app.use("/api/my-orders", createMyOrdersRouter());
  app.use("/api/profile", createProfileRouter());
  app.use("/api/settings", createPublicSettingsRouter());
  app.use("/api/payments", createPaymentRouter());

  app.get("/api/health", async (_request, response) => {
    try {
      const database = await connectToDatabase();
      await database.command({ ping: 1 });
      response.status(200).json({
        status: "ok",
        services: { server: "running", database: "connected" },
      });
    } catch (error) {
      console.error("MongoDB health check failed:", error.name);
      response.status(503).json({
        status: "error",
        services: { server: "running", database: "disconnected" },
      });
    }
  });

  app.use((_request, response) => {
    response.status(404).json({ error: "Not found." });
  });

  app.use((error, request, response, next) => {
    if (response.headersSent) return next(error);

    const status =
      Number.isInteger(error.status) && error.status >= 400 && error.status <= 599
        ? error.status
        : 500;
    if (status >= 500) {
      console.error("Unhandled API error:", error.name, error.message);
    }

    response.status(status).json({
      error: status >= 500 ? "Internal server error." : error.message,
    });
  });

  return app;
}

const isDirectRun =
  process.argv[1] &&
  new URL(`file://${process.argv[1].replace(/\\/g, "/")}`).href === import.meta.url;

if (isDirectRun) {
  const port = Number(process.env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be a valid port number.");
  }

  const app = createApp();
  connectToDatabase().catch((error) => {
    console.error(`Initial MongoDB connection failed: ${error.message}`);
  });
  app.listen(port, "0.0.0.0", () => {
    console.log(`Gadget Hub API listening on port ${port}.`);
  });
}

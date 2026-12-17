import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import test from "node:test";
import {
  createOriginGuard,
  validateClientOrigin,
} from "../middleware/verifyOrigin.js";

async function withServer(callback) {
  const app = express();
  app.use(createOriginGuard("https://shop.example.com"));
  app.post("/api/profile/avatar", (_request, response) => {
    response.status(200).json({ success: true });
  });
  app.post("/api/payments/stripe/webhook", (_request, response) => {
    response.status(200).json({ received: true });
  });
  app.get("/api/catalog/products", (_request, response) => {
    response.status(200).json({ success: true });
  });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    return await callback(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test("state-changing requests require the configured Origin", async () =>
  withServer(async (url) => {
    const missingOrigin = await fetch(`${url}/api/profile/avatar`, {
      method: "POST",
    });
    const hostileOrigin = await fetch(`${url}/api/profile/avatar`, {
      method: "POST",
      headers: { Origin: "https://attacker.example" },
    });
    const trustedOrigin = await fetch(`${url}/api/profile/avatar`, {
      method: "POST",
      headers: { Origin: "https://shop.example.com" },
    });

    assert.equal(missingOrigin.status, 403);
    assert.equal(hostileOrigin.status, 403);
    assert.equal(trustedOrigin.status, 200);
  }));

test("safe requests and the Stripe webhook do not require a browser Origin", async () =>
  withServer(async (url) => {
    const catalog = await fetch(`${url}/api/catalog/products`, {
      headers: { Origin: "https://attacker.example" },
    });
    const webhook = await fetch(`${url}/api/payments/stripe/webhook`, {
      method: "POST",
    });

    assert.equal(catalog.status, 200);
    assert.equal(webhook.status, 200);
  }));

test("production client origins require HTTPS while development allows localhost HTTP", () => {
  assert.equal(
    validateClientOrigin("https://shop.example.com", "production"),
    "https://shop.example.com",
  );
  assert.equal(
    validateClientOrigin("http://localhost:5173", "development"),
    "http://localhost:5173",
  );
  assert.throws(
    () => validateClientOrigin("http://shop.example.com", "production"),
    /must use HTTPS/u,
  );
  assert.throws(
    () => validateClientOrigin("https://shop.example.com/path", "production"),
    /without a path/u,
  );
});

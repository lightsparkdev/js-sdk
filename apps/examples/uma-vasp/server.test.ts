import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import supertest from "supertest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const settings = require("../settings.json") as {
  umaVasp: { port: number };
};
import { createUmaServer } from "./src/server.js";
import UmaConfig from "./src/UmaConfig.js";
import { AccountTokenAuthProvider, LightsparkClient } from "@lightsparkdev/lightspark-sdk";
import DemoUserService from "./src/demo/DemoUserService.js";
import { InMemoryNonceValidator, InMemoryPublicKeyCache, getPubKeyResponse } from "@uma-sdk/core";
import InMemorySendingVaspRequestCache from "./src/demo/InMemorySendingVaspRequestCache.js";
import DemoInternalLedgerService from "./src/demo/DemoInternalLedgerService.js";
import DemoComplianceService from "./src/demo/DemoComplianceService.js";

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      LIGHTSPARK_API_TOKEN_CLIENT_ID: string;
      LIGHTSPARK_API_TOKEN_CLIENT_SECRET: string;
      LIGHTSPARK_UMA_NODE_ID: string;
      LIGHTSPARK_UMA_RECEIVER_USER: string;
      LIGHTSPARK_UMA_ENCRYPTION_CERT_CHAIN: string;
      LIGHTSPARK_UMA_ENCRYPTION_PUBKEY: string;
      LIGHTSPARK_UMA_ENCRYPTION_PRIVKEY: string;
      LIGHTSPARK_UMA_SIGNING_CERT_CHAIN: string;
      LIGHTSPARK_UMA_SIGNING_PUBKEY: string;
      LIGHTSPARK_UMA_SIGNING_PRIVKEY: string;
      LIGHTSPARK_EXAMPLE_BASE_URL: string;
    }
  }
}

const config = UmaConfig.fromEnvironment();
const lightsparkClient = new LightsparkClient(
  new AccountTokenAuthProvider(config.apiClientID, config.apiClientSecret),
  config.clientBaseURL,
);
const userService = new DemoUserService();

const app = createUmaServer(
  config,
  lightsparkClient,
  new InMemoryPublicKeyCache(),
  new InMemorySendingVaspRequestCache(),
  userService,
  new DemoInternalLedgerService(config, userService, lightsparkClient),
  new DemoComplianceService(config, lightsparkClient),
  new InMemoryNonceValidator(Date.now() - 1000 * 60 * 60 * 6),
);

describe("Test server routes", () => {
  let server: ReturnType<typeof app.listen>;
  let request = supertest(app);

  beforeAll(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(settings.umaVasp.port, resolve);
    });
    request = supertest(server);
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  test.each([
    ["12invalid", "INVALID_INPUT"],
    ["0", "AMOUNT_OUT_OF_RANGE"],
  ])("returns a UMA error for an invoice amount of %s", async (amount, code) => {
    const user = await userService.getUserByUma(
      process.env.LIGHTSPARK_UMA_RECEIVER_USER,
    );
    vi
      .spyOn(userService, "getCallingUserFromRequest")
      .mockResolvedValueOnce(user);
    try {
      const response = await request
        .post("/api/uma/create_invoice")
        .query({ amount, currencyCode: "SAT" });
      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({ status: "ERROR", code });
    } finally {
      vi.restoreAllMocks();
    }
  });

  test("fetches pub keys", async () => {
    const response = await request.get("/.well-known/lnurlpubkey").send();

    expect(response.status).toBe(200);
    expect(response.text).toEqual(getPubKeyResponse({
      signingCertChainPem: process.env.LIGHTSPARK_UMA_SIGNING_CERT_CHAIN,
      encryptionCertChainPem: process.env.LIGHTSPARK_UMA_ENCRYPTION_CERT_CHAIN,
    }).toJsonString());
  });
});

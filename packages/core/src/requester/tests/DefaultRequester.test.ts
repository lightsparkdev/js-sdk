import { createClient, type Client as WsClient } from "graphql-ws";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type AuthProvider from "../../auth/AuthProvider.js";
import type { CryptoInterface } from "../../crypto/crypto.js";
import type NodeKeyCache from "../../crypto/NodeKeyCache.js";
import type { SigningKey } from "../../crypto/SigningKey.js";
import { SigningKeyType } from "../../crypto/types.js";
import { DefaultRequester } from "../DefaultRequester.js";

vi.mock("graphql-ws", () => ({
  createClient: vi.fn(),
}));

describe("DefaultRequester", () => {
  const schemaEndpoint = "graphql";
  const sdkUserAgent = "test-agent";
  const baseUrl = "https://api.example.com";

  let nodeKeyCache: NodeKeyCache;
  let authProvider: AuthProvider;
  let signingKey: SigningKey;
  let cryptoImpl: CryptoInterface;
  let fetchImpl: typeof fetch;

  beforeEach(() => {
    nodeKeyCache = {
      getKey: vi.fn(),
      hasKey: vi.fn(),
    } as unknown as NodeKeyCache;

    authProvider = {
      addAuthHeaders: vi.fn((headers: Record<string, string>) =>
        Promise.resolve({
          ...headers,
          "X-Test": "1",
        }),
      ),
      isAuthorized: vi.fn(() => Promise.resolve(true)),
      addWsConnectionParams: vi.fn((params: Record<string, unknown>) =>
        Promise.resolve({
          ...params,
          ws: true,
        }),
      ),
    } satisfies AuthProvider;

    signingKey = {
      type: SigningKeyType.RSASigningKey,
      sign: vi.fn((_data: Uint8Array) =>
        Promise.resolve(new Uint8Array([1, 2, 3])),
      ),
    } satisfies SigningKey;

    cryptoImpl = {
      decryptSecretWithNodePassword: vi.fn(() =>
        Promise.resolve(new ArrayBuffer(0)),
      ),
      generateSigningKeyPair: vi.fn(() =>
        Promise.resolve({
          publicKey: "",
          privateKey: "",
        }),
      ),
      serializeSigningKey: vi.fn(() => Promise.resolve(new ArrayBuffer(0))),
      getNonce: vi.fn(() => Promise.resolve(123)),
      sign: vi.fn(() => Promise.resolve(new ArrayBuffer(0))),
      importPrivateSigningKey: vi.fn(() => Promise.resolve("")),
    } satisfies CryptoInterface;

    fetchImpl = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({ data: { foo: "bar" }, errors: undefined }),
        statusText: "OK",
      } as Response),
    );
  });

  describe("subscribe", () => {
    it("returns an Observable for a valid subscription", async () => {
      // Mock wsClient and its subscribe method
      const subscribeMock = vi.fn(
        (
          _body,
          handlers: { next?: (data: unknown) => void; complete?: () => void },
        ) => {
          setTimeout(() => {
            handlers.next?.({ data: { foo: "bar" } });
            handlers.complete?.();
          }, 10);
          return vi.fn();
        },
      );
      const wsClient = {
        subscribe: subscribeMock,
      } as unknown as WsClient;

      vi.mocked(createClient).mockReturnValue(wsClient);

      const requester = new DefaultRequester(
        nodeKeyCache,
        schemaEndpoint,
        sdkUserAgent,
        authProvider,
        baseUrl,
        cryptoImpl,
        signingKey,
        fetchImpl,
      );

      const observable = requester.subscribe<{ foo: string }>(
        "subscription TestSub { foo }",
      );

      const results: { foo: string }[] = [];
      await new Promise<void>((resolve) => {
        observable.subscribe({
          next: (data: { data: { foo: string } }) => {
            results.push(data.data);
          },
          complete: () => {
            expect(results).toEqual([{ foo: "bar" }]);
            resolve();
          },
        });
      });

      expect(subscribeMock).toHaveBeenCalled();
    });
  });
});

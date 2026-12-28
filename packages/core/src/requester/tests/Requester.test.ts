import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import type AuthProvider from "../../auth/AuthProvider.js";
import type { CryptoInterface } from "../../crypto/crypto.js";
import type NodeKeyCache from "../../crypto/NodeKeyCache.js";
import type { SigningKey } from "../../crypto/SigningKey.js";
import { SigningKeyType } from "../../crypto/types.js";
import LightsparkException from "../../LightsparkException.js";
import type Query from "../Query.js";
import Requester from "../Requester.js";

vi.mock("graphql-ws", () => ({
  createClient: vi.fn(),
}));

describe("Requester", () => {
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

  describe("executeQuery", () => {
    it("calls makeRawRequest and returns constructed object", async () => {
      const requester = new Requester(
        nodeKeyCache,
        schemaEndpoint,
        sdkUserAgent,
        authProvider,
        baseUrl,
        cryptoImpl,
        signingKey,
        fetchImpl,
      );
      const query: Query<{ foo: string }> = {
        queryPayload: "query TestQuery { foo }",
        variables: { a: 1 },
        constructObject: (rawData) => ({
          foo: (rawData as { foo: string }).foo,
        }),
      };
      vi.spyOn(requester, "makeRawRequest").mockResolvedValue({ foo: "bar" });
      const result = await requester.executeQuery(query);
      expect(result).toEqual({ foo: "bar" });
    });
  });

  describe("makeRawRequest", () => {
    it("makes a successful request and returns data", async () => {
      const requester = new Requester(
        nodeKeyCache,
        schemaEndpoint,
        sdkUserAgent,
        authProvider,
        baseUrl,
        cryptoImpl,
        signingKey,
        fetchImpl,
      );
      expect(
        await requester.makeRawRequest("query TestQuery { foo }", { a: 1 }),
      ).toEqual({ foo: "bar" });
      expect(fetchImpl).toHaveBeenCalled();
    });

    it("sends a body over 1 KiB as deflate that inflates to exactly the payload", async () => {
      const requester = new Requester(
        nodeKeyCache,
        schemaEndpoint,
        sdkUserAgent,
        authProvider,
        baseUrl,
        cryptoImpl,
        signingKey,
        fetchImpl,
      );
      const variables = { padding: "x".repeat(2048) };
      await requester.makeRawRequest("query TestQuery { foo }", variables);

      const [, init] = vi.mocked(fetchImpl).mock.calls[0];
      expect(init?.headers).toMatchObject({ "Content-Encoding": "deflate" });
      // DecompressionStream, unlike zlib's inflate, rejects bytes after the end of the stream.
      const inflated = await new Response(
        new Blob([init?.body as BlobPart])
          .stream()
          .pipeThrough(new DecompressionStream("deflate")),
      ).text();
      expect(JSON.parse(inflated)).toEqual({
        query: "query TestQuery { foo }",
        variables,
        operationName: "TestQuery",
      });
    });

    it("throws on invalid query", async () => {
      const requester = new Requester(
        nodeKeyCache,
        schemaEndpoint,
        sdkUserAgent,
        authProvider,
        baseUrl,
        cryptoImpl,
        signingKey,
        fetchImpl,
      );
      await expect(requester.makeRawRequest("invalid", {})).rejects.toThrow(
        LightsparkException,
      );
    });

    it("throws on subscription query", async () => {
      const requester = new Requester(
        nodeKeyCache,
        schemaEndpoint,
        sdkUserAgent,
        authProvider,
        baseUrl,
        cryptoImpl,
        signingKey,
        fetchImpl,
      );
      await expect(
        requester.makeRawRequest("subscription TestSub { foo }", {}),
      ).rejects.toThrow(LightsparkException);
    });

    it("throws on failed response", async () => {
      fetchImpl = vi.fn(() =>
        Promise.resolve({
          ok: false,
          statusText: "Bad Request",
          json: () =>
            Promise.resolve({
              errors: [
                { message: "fail", extensions: { error_name: "TestError" } },
              ],
            }),
        } as Response),
      );
      const requester = new Requester(
        nodeKeyCache,
        schemaEndpoint,
        sdkUserAgent,
        authProvider,
        baseUrl,
        cryptoImpl,
        signingKey,
        fetchImpl,
      );
      await expect(
        requester.makeRawRequest("query TestQuery { foo }", {}),
      ).rejects.toThrow(LightsparkException);
    });

    it("throws if response has no data and errors", async () => {
      fetchImpl = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              data: undefined,
              errors: [
                { message: "fail", extensions: { error_name: "TestError" } },
              ],
            }),
          statusText: "OK",
        } as Response),
      );
      const requester = new Requester(
        nodeKeyCache,
        schemaEndpoint,
        sdkUserAgent,
        authProvider,
        baseUrl,
        cryptoImpl,
        signingKey,
        fetchImpl,
      );
      await expect(
        requester.makeRawRequest("query TestQuery { foo }", {}),
      ).rejects.toThrow(LightsparkException);
    });
  });

  describe("subscribe", () => {
    it("throws on mutation query", () => {
      const requester = new Requester(
        nodeKeyCache,
        schemaEndpoint,
        sdkUserAgent,
        authProvider,
        baseUrl,
        cryptoImpl,
        signingKey,
        fetchImpl,
      );
      expect(() =>
        requester.subscribe("mutation TestMutation { foo }"),
      ).toThrow(LightsparkException);
    });

    it("throws on invalid query", () => {
      const requester = new Requester(
        nodeKeyCache,
        schemaEndpoint,
        sdkUserAgent,
        authProvider,
        baseUrl,
        cryptoImpl,
        signingKey,
        fetchImpl,
      );
      expect(() => requester.subscribe("invalid")).toThrow(LightsparkException);
    });

    it("emits error when wsClient is not initialized", async () => {
      const requester = new Requester(
        nodeKeyCache,
        schemaEndpoint,
        sdkUserAgent,
        authProvider,
        baseUrl,
        cryptoImpl,
        signingKey,
        fetchImpl,
      );
      // Resolve internal wsClient promise to null so the observable emits an error.
      (
        requester as unknown as {
          resolveWsClient: ((v: unknown) => void) | null;
        }
      ).resolveWsClient?.(null);

      const observable = requester.subscribe("subscription TestSub { foo }");

      await new Promise<void>((resolve) => {
        observable.subscribe({
          next: () => {
            throw new Error(
              "Should not emit next when wsClient is uninitialized",
            );
          },
          error: (err) => {
            expect(err).toBeInstanceOf(LightsparkException);
            expect(String((err as Error).message)).toMatch(
              /WebSocket client is not initialized/,
            );
            resolve();
          },
          complete: () => {
            throw new Error(
              "Should not complete when wsClient is uninitialized",
            );
          },
        });
      });
    });
  });

  describe("signing logic", () => {
    it("signs an expiration one hour ahead in whole UTC seconds", async () => {
      (nodeKeyCache.getKey as Mock).mockReturnValue(signingKey);
      const requester = new Requester(
        nodeKeyCache,
        schemaEndpoint,
        sdkUserAgent,
        authProvider,
        baseUrl,
        cryptoImpl,
        undefined,
        fetchImpl,
      );
      const spy = vi.spyOn(signingKey, "sign");
      vi.useFakeTimers({ now: new Date("2024-02-29T23:30:15.987Z") });
      try {
        await requester.makeRawRequest(
          "query TestQuery { foo }",
          {},
          "node123",
        );
        const signed = new TextDecoder().decode(spy.mock.calls[0][0]);
        expect(JSON.parse(signed)).toMatchObject({
          expires_at: "2024-03-01T00:30:15Z",
        });
      } finally {
        vi.useRealTimers();
      }
    });

    it("throws if signingKey is missing", async () => {
      (nodeKeyCache.getKey as Mock).mockReturnValue(undefined);
      const requester = new Requester(
        nodeKeyCache,
        schemaEndpoint,
        sdkUserAgent,
        authProvider,
        baseUrl,
        cryptoImpl,
        undefined,
        fetchImpl,
      );
      await expect(
        requester.makeRawRequest("query TestQuery { foo }", {}, "node123"),
      ).rejects.toThrow();
    });
  });
});

import { secp256k1 } from "@noble/curves/secp256k1.js";
import { createSha256Hash } from "../utils/createHash.js";
import { hexToBytes } from "../utils/hex.js";
import type { CryptoInterface } from "./crypto.js";
import { SigningKeyType } from "./types.js";

interface Alias {
  alias: string;
}

function isAlias(key: CryptoKey | Alias): key is Alias {
  return "alias" in key;
}

export abstract class SigningKey {
  readonly type: SigningKeyType;

  constructor(type: SigningKeyType) {
    this.type = type;
  }

  abstract sign(data: Uint8Array): Promise<ArrayBuffer | Uint8Array>;
}

export class RSASigningKey extends SigningKey {
  constructor(
    private readonly privateKey: CryptoKey | Alias,
    private readonly cryptoImpl: CryptoInterface,
  ) {
    super(SigningKeyType.RSASigningKey);
  }

  async sign(data: Uint8Array) {
    const key = isAlias(this.privateKey)
      ? this.privateKey.alias
      : this.privateKey;
    return this.cryptoImpl.sign(key, data);
  }
}

export class Secp256k1SigningKey extends SigningKey {
  constructor(private readonly privateKey: string) {
    super(SigningKeyType.Secp256k1SigningKey);
  }

  async sign(data: Uint8Array): Promise<Uint8Array> {
    const keyBytes = new Uint8Array(hexToBytes(this.privateKey));
    const hash = await createSha256Hash(data);
    return secp256k1.sign(hash, keyBytes, { prehash: false, format: "der" });
  }
}

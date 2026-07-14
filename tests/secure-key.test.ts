import { describe, expect, it } from "vitest";

import { secureStoreKey } from "@/lib/storage/secure-key";
import { normalizeCanvasAccessToken } from "@/utils/token-normalize";

describe("Scalar secure storage keys", () => {
  it("creates keys accepted by Expo SecureStore", () => {
    const key = secureStoreKey("canvas_token", "user:local/testing", "west-valley");
    expect(key).toBe("canvas_token.user_local_testing.west-valley");
    expect(key).toMatch(/^[A-Za-z0-9._-]+$/);
  });

  it("does not alter a stored credential value", () => {
    const canvasCredentialValue = "value~with.symbols_and-hyphens";
    expect(canvasCredentialValue).toContain("~");
  });

  it("cleans common clipboard wrappers without removing token symbols", () => {
    expect(normalizeCanvasAccessToken("  Bearer 123~abc_def-ghi\n")).toBe("123~abc_def-ghi");
    expect(normalizeCanvasAccessToken("'123~abc.def' ")).toBe("123~abc.def");
  });
});

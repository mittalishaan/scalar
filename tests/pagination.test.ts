import { describe, expect, it } from "vitest";

import { isAllowedCanvasBaseUrl } from "@/constants/institutions";

describe("Scalar Canvas domain allowlist", () => {
  it("accepts configured HTTPS Canvas origins", () => {
    expect(isAllowedCanvasBaseUrl("https://wvm.instructure.com")).toBe(true);
  });

  it("rejects arbitrary and insecure origins", () => {
    expect(isAllowedCanvasBaseUrl("https://example.invalid")).toBe(false);
    expect(isAllowedCanvasBaseUrl("http://wvm.instructure.com")).toBe(false);
  });
});

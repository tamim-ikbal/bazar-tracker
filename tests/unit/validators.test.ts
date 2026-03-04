import { describe, expect, it } from "vitest";
import { workspaceSettingsSchema } from "@/lib/validators";

describe("workspace settings schema", () => {
  it("accepts valid ISO 3 currency code", () => {
    const parsed = workspaceSettingsSchema.parse({ currencyCode: "BDT" });
    expect(parsed.currencyCode).toBe("BDT");
  });

  it("rejects invalid code", () => {
    expect(() => workspaceSettingsSchema.parse({ currencyCode: "BD" })).toThrow();
  });
});

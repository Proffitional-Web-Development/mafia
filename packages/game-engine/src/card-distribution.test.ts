import { describe, expect, it } from "vitest";
import { buildRoleList, shuffleArray } from "./card-distribution.js";

const allEnabled = { sheikh: true, girl: true, boy: true };
const allDisabled = { sheikh: false, girl: false, boy: false };

describe("buildRoleList", () => {
  it("returns correct mafia count for 6 players (auto=2)", () => {
    const roles = buildRoleList(6, { enabledRoles: allDisabled });
    expect(roles.filter((r) => r === "mafia").length).toBe(2);
    expect(roles.length).toBe(6);
  });

  it("includes special roles when enabled", () => {
    const roles = buildRoleList(6, { enabledRoles: allEnabled });
    expect(roles).toContain("sheikh");
    expect(roles).toContain("girl");
    expect(roles).toContain("boy");
  });

  it("excludes special roles when disabled", () => {
    const roles = buildRoleList(6, { enabledRoles: allDisabled });
    expect(roles).not.toContain("sheikh");
    expect(roles).not.toContain("girl");
    expect(roles).not.toContain("boy");
    expect(roles.every((r) => r === "mafia" || r === "citizen")).toBe(true);
  });

  it("respects custom mafia count", () => {
    const roles = buildRoleList(8, {
      mafiaCount: 3,
      enabledRoles: allDisabled,
    });
    expect(roles.filter((r) => r === "mafia").length).toBe(3);
  });

  it("falls back to auto count for invalid custom count", () => {
    // count=4 for 8 players is invalid (>= ceil(8/2)=4)
    const roles = buildRoleList(8, {
      mafiaCount: 4,
      enabledRoles: allDisabled,
    });
    expect(roles.filter((r) => r === "mafia").length).toBe(2); // auto
  });

  it("fills remaining slots with citizen", () => {
    const roles = buildRoleList(6, { enabledRoles: allEnabled });
    // 2 mafia + sheikh + girl + boy = 5, 1 citizen
    expect(roles.filter((r) => r === "citizen").length).toBe(1);
  });

  it("total length always equals playerCount", () => {
    for (const count of [4, 6, 8, 10, 12]) {
      const roles = buildRoleList(count, { enabledRoles: allEnabled });
      expect(roles.length).toBe(count);
    }
  });
});

describe("shuffleArray", () => {
  it("returns same length", () => {
    const arr = [1, 2, 3, 4, 5];
    expect(shuffleArray([...arr]).length).toBe(5);
  });

  it("contains all original elements", () => {
    const arr = [1, 2, 3, 4, 5];
    const shuffled = shuffleArray([...arr]);
    expect(shuffled.sort()).toEqual(arr.sort());
  });
});

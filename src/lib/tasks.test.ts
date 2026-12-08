import { describe, expect, it } from "vitest";
import { TASKS } from "./tasks";
import { COMMUNITY_CHAT, COMMUNITY_URL } from "./bot";

describe("UTYA tasks", () => {
  it("keeps the new community and the existing app tasks", () => {
    expect(
      TASKS.some((t) => t.id === "open-talon" || t.title.toLowerCase().includes("talon")),
    ).toBe(false);
    const urls = TASKS.map((t) => t.url);
    expect(urls).toContain("https://t.me/NeonHorseClub");
    expect(urls).toContain("https://t.me/micaxabot?startapp");
    expect(urls).toContain("https://t.me/sramaibot?startapp");
  });
  it("routes the new community task and bot links to NeonHorseClub", () => {
    const task = TASKS.find((task) => task.id === "neon-horse-community");
    expect(task?.url).toBe("https://t.me/NeonHorseClub");
    expect(task?.handle).toBe("@NeonHorseClub");
    expect(task?.kind).toBe("channel");
    expect(COMMUNITY_URL).toBe("https://t.me/NeonHorseClub");
    expect(COMMUNITY_CHAT).toBe("@NeonHorseClub");
  });
  it("removes the former community task and destination", () => {
    expect(TASKS.some((task) => task.id === "join-community")).toBe(false);
    expect(TASKS.some((task) => task.url === "https://t.me/lumaeio")).toBe(false);
    expect(TASKS.filter((task) => task.kind !== "app").map((task) => task.url)).toEqual([
      "https://t.me/NeonHorseClub",
    ]);
    expect(TASKS.some((task) => ["mikasa-community", "mikasa-group", "nors-community"].includes(task.id))).toBe(false);
  });
});

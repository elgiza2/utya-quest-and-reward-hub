import { describe, expect, it } from "vitest";
import { TASKS } from "./tasks";
import { COMMUNITY_CHAT, COMMUNITY_URL } from "./bot";

describe("UTYA tasks", () => {
  it("removes Play Talon and includes all requested Mikasa, Nors and UTYA community tasks", () => {
    expect(
      TASKS.some((t) => t.id === "open-talon" || t.title.toLowerCase().includes("talon")),
    ).toBe(false);
    const urls = TASKS.map((t) => t.url);
    expect(urls).toContain("https://t.me/NeonHorseClub");
    expect(urls).toContain("https://t.me/oraien");
    expect(urls).toContain("https://t.me/micaxabot?startapp");
    expect(urls).toContain("https://t.me/+k5_D5woQkGdkYzI0");
    expect(urls).toContain("https://t.me/sramaibot?startapp");
    expect(urls).toContain("https://t.me/norsiio");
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
  });
});

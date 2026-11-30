import { expect, test } from "vitest";
import { start } from "./TalkingStick";

test("at the start, nobody holds the stick", () => {
  // Act
  const stick = start();

  // Assert
  expect(stick.holder, "nobody holds the stick at the start").toStrictEqual({ kind: "nobody" });
});

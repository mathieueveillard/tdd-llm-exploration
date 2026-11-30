import { expect, test } from "vitest";
import { start, take, type Person, type PersonId } from "./TalkingStick";

test("at the start, nobody holds the stick", () => {
  // Act
  const stick = start();

  // Assert
  expect(stick, "nobody holds the stick at the start").toStrictEqual({ kind: "nobody" });
});

test("the first person in the group can take the free stick, and then holds it", () => {
  // Arrange
  const stick = start();
  const alice: Person = { kind: "person", id: "alice" as PersonId };

  // Act
  const held = take(alice)(stick);

  // Assert
  expect(held, "Alice holds the stick after taking it").toStrictEqual({ kind: "person", id: "alice" });
});

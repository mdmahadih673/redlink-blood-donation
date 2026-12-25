import assert from "node:assert/strict";
import { test } from "node:test";

process.env.MONGODB_URL ??= "mongodb://127.0.0.1:27017";
process.env.MONGODB_NAME ??= "redlink_avatar_test";

const { updateOwnProfileSchema } = await import("../src/modules/users/users.model.ts");

test("profile updates accept hosted HTTPS avatars and reject Base64 data URLs", () => {
  assert.equal(
    updateOwnProfileSchema.safeParse({ image: "https://i.ibb.co/test/avatar.png" }).success,
    true,
  );
  assert.equal(
    updateOwnProfileSchema.safeParse({ image: "data:image/png;base64,aGVsbG8=" }).success,
    false,
  );
});

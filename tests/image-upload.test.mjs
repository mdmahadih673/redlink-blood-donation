import assert from "node:assert/strict";
import { test } from "node:test";
import {
  uploadAvatarToImageBB,
  validateAvatarFile,
} from "../src/lib/fetching/users/avatar.ts";

const maxAvatarSize = 2 * 1024 * 1024;

test("avatar validation accepts supported image formats up to 2 MB", () => {
  for (const type of ["image/jpeg", "image/png", "image/webp", "image/gif"]) {
    assert.equal(validateAvatarFile({ type, size: maxAvatarSize }), null);
  }
  assert.match(validateAvatarFile({ type: "image/svg+xml", size: 100 }), /JPEG, PNG, WebP, or GIF/);
  assert.match(validateAvatarFile({ type: "image/png", size: maxAvatarSize + 1 }), /2MB or smaller/);
});

test("avatar upload returns the hosted HTTPS URL from ImageBB", async () => {
  const oldKey = process.env.NEXT_PUBLIC_IMAGEBB_API_KEY;
  const oldFetch = globalThis.fetch;
  process.env.NEXT_PUBLIC_IMAGEBB_API_KEY = "test-key";
  let uploadedFile;
  globalThis.fetch = async (url, init) => {
    assert.match(String(url), /https:\/\/api\.imgbb\.com\/1\/upload\?key=test-key/);
    uploadedFile = init.body.get("image");
    return new Response(JSON.stringify({
      success: true,
      data: { url: "https://i.ibb.co/test/avatar.png" },
    }), { status: 200, headers: { "content-type": "application/json" } });
  };

  try {
    const file = new File(["image bytes"], "avatar.png", { type: "image/png" });
    const url = await uploadAvatarToImageBB(file);
    assert.equal(uploadedFile.name, "avatar.png");
    assert.equal(url, "https://i.ibb.co/test/avatar.png");
    assert.equal(url.startsWith("data:"), false);
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.NEXT_PUBLIC_IMAGEBB_API_KEY;
    else process.env.NEXT_PUBLIC_IMAGEBB_API_KEY = oldKey;
  }
});

test("avatar upload reports ImageBB failures clearly", async () => {
  const oldKey = process.env.NEXT_PUBLIC_IMAGEBB_API_KEY;
  const oldFetch = globalThis.fetch;
  process.env.NEXT_PUBLIC_IMAGEBB_API_KEY = "test-key";
  globalThis.fetch = async () => new Response(JSON.stringify({ success: false }), { status: 400 });

  try {
    const file = new File(["image bytes"], "avatar.png", { type: "image/png" });
    await assert.rejects(uploadAvatarToImageBB(file), /Image hosting could not save your avatar/);
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.NEXT_PUBLIC_IMAGEBB_API_KEY;
    else process.env.NEXT_PUBLIC_IMAGEBB_API_KEY = oldKey;
  }
});

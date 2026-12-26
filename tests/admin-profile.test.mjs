import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import {
  buildProfileUpdatePayload,
  isValidProfileDraft,
} from "../src/lib/profile-save.mjs";

const validDraft = {
  name: "  RedLink Admin  ",
  bloodGroup: "O+",
  district: "Dhaka",
  upazila: "Dhamrai",
  availableUpazilas: ["Dhamrai", "Savar"],
};

test("admin profile uses the shared editable profile controller", async () => {
  const page = await readFile(new URL("../src/app/admin/profile/page.tsx", import.meta.url), "utf8");
  assert.match(page, /@\/components\/profile\/ProfileController/);
});

test("profile draft validation rejects short names and mismatched upazilas", () => {
  assert.equal(isValidProfileDraft(validDraft), true);
  assert.equal(isValidProfileDraft({ ...validDraft, name: "A" }), false);
  assert.equal(isValidProfileDraft({ ...validDraft, upazila: "Wrong" }), false);
});

test("profile update trims the name and sends only hosted avatar URL fields", () => {
  const payload = buildProfileUpdatePayload(
    {
      name: validDraft.name,
      bloodGroup: validDraft.bloodGroup,
      district: validDraft.district,
      upazila: validDraft.upazila,
      image: "https://old.example/avatar.png",
    },
    "https://new.example/avatar.png",
  );
  assert.equal(payload.name, "RedLink Admin");
  assert.equal(payload.image, "https://new.example/avatar.png");
  assert.equal("availableUpazilas" in payload, false);
});

test("profile component imports the centralized own-profile API", async () => {
  const api = await readFile(new URL("../src/lib/fetching/users/users.ts", import.meta.url), "utf8");
  assert.match(api, /api\/v1\/users\/me/);
  assert.match(api, /method: "PATCH"/);
});

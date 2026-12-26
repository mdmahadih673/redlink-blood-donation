import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

async function readMongoExample(path) {
  const contents = await readFile(new URL(path, import.meta.url), "utf8");
  const url = contents.match(/^MONGODB_URL=(.+)$/m)?.[1];
  const name = contents.match(/^MONGODB_NAME=(.+)$/m)?.[1];
  return { url, name };
}

test("client and server examples use the same isolated local development database", async () => {
  const [client, server] = await Promise.all([
    readMongoExample("../.env.example"),
    readMongoExample("../../server/.env.example"),
  ]);
  assert.deepEqual(client, {
    url: "mongodb://127.0.0.1:27017",
    name: "redlink-blood-donation-dev",
  });
  assert.deepEqual(server, client);
});

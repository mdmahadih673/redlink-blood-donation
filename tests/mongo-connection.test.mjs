import test from "node:test";
import assert from "node:assert/strict";
import { createMongoConnection } from "../src/lib/mongo-connection.mjs";

test("concurrent requests share one MongoDB connection", async () => {
  let connectCalls = 0;
  let finishConnect;
  const connection = createMongoConnection(() => {
    connectCalls += 1;
    if (connectCalls > 1) return Promise.resolve();
    return new Promise((resolve) => {
      finishConnect = resolve;
    });
  });

  const first = connection();
  const second = connection();
  await Promise.resolve();
  assert.equal(connectCalls, 1);
  finishConnect();
  await Promise.all([first, second]);
  await connection();
  assert.equal(connectCalls, 2);
});

test("connection errors propagate and a later request can reconnect", async () => {
  let connectCalls = 0;
  const connection = createMongoConnection(async () => {
    connectCalls += 1;
    if (connectCalls === 1) throw new Error("MongoDB unavailable");
  });

  await assert.rejects(connection(), /MongoDB unavailable/);
  await connection();
  assert.equal(connectCalls, 2);
});

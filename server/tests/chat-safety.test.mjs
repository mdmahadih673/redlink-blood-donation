import assert from "node:assert/strict";
import { test } from "node:test";

process.env.GEMINI_API_KEY = "";
process.env.GEMINI_MODEL_PRIMARY = "test-model";
process.env.GEMINI_MODEL_SECONDARY = "";

const [{ generateChatResponse }, { geminiClient }] = await Promise.all([
  import("../src/modules/chat/chat.service.ts"),
  import("../src/modules/chat/gemini.ts"),
]);

test("Gemini receives medical safety instructions on chatbot requests", async () => {
  const originalCreate = geminiClient.interactions.create;
  let request;
  geminiClient.interactions.create = async (params) => {
    request = params;
    return {
      async *[Symbol.asyncIterator]() {
        yield { event_type: "interaction.completed" };
      },
    };
  };

  try {
    for await (const _event of generateChatResponse("Can you diagnose my symptoms?", [
      { role: "user", content: "I have a health question." },
    ])) {
      // Consume the normal streaming interface while the Gemini call is stubbed.
    }
  } finally {
    geminiClient.interactions.create = originalCreate;
  }

  assert.equal(request.stream, true);
  assert.equal(request.input.length, 2);
  assert.ok(request.tools.length > 0);
  assert.match(request.system_instruction, /Never diagnose a disease or medical condition/i);
  assert.match(request.system_instruction, /never prescribe.*medication or dosage/i);
  assert.match(request.system_instruction, /consult a qualified healthcare professional/i);
  assert.match(request.system_instruction, /seek immediate local medical assistance/i);
});

import type { Interactions } from "@google/genai";
import { getGeminiConfig } from "../../config/env.js";
import { loadPublicDonationRequests } from "../donation-requests/donation-requests.service.js";
import { publicDonationRequestsQuerySchema } from "../donation-requests/donation-requests.model.js";
import { searchPublicDonors } from "../users/users.service.js";
import { donorSearchQuerySchema } from "../users/users.model.js";
import { geminiClient } from "./gemini.js";
import type { ChatHistory } from "./chat.model.js";

const chatSystemInstruction = [
  "You are RedLink's blood donation information assistant. Give clear, general educational information about blood donation and related health questions.",
  "Never diagnose a disease or medical condition, and never prescribe, recommend, or change medication or dosage.",
  "For personal medical concerns, symptoms, eligibility questions, or uncertainty, encourage the user to consult a qualified healthcare professional.",
  "If the user describes a possible emergency, tell them to seek immediate local medical assistance or contact their local emergency service.",
  "Do not present general information as a substitute for professional medical advice.",
].join(" ");

const chatTools = [
  {
    type: "function" as const,
    name: "search_public_donors",
    description: "Search active public donor profiles by name, blood group, and location.",
    parameters: {
      type: "object",
      properties: {
        search: { type: "string", description: "Donor name to search for." },
        bloodGroup: { type: "string", enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] },
        district: { type: "string" },
        upazila: { type: "string" },
        donationAvailability: { type: "string", enum: ["true", "false"] },
        page: { type: "integer", minimum: 1 },
        limit: { type: "integer", minimum: 1, maximum: 100 },
      },
      additionalProperties: false,
    },
  },
  {
    type: "function" as const,
    name: "search_pending_donation_requests",
    description: "Search public pending donation requests by patient name, location, or blood group.",
    parameters: {
      type: "object",
      properties: {
        search: { type: "string", description: "Patient name or request location to search for." },
        bloodGroup: { type: "string", enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] },
        page: { type: "integer", minimum: 1 },
        limit: { type: "integer", minimum: 1, maximum: 100 },
      },
      additionalProperties: false,
    },
  },
];

type PendingFunctionCall = {
  index: number;
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  argumentsDelta: string;
};

type ChatStreamEvent =
  | { type: "text"; text: string }
  | {
      type: "donor_results";
      donors: Awaited<ReturnType<typeof searchPublicDonors>>["donors"];
      total: number;
    };

function logChatTiming(metric: string, durationMs: number, details: Record<string, number> = {}) {
  if (process.env.NODE_ENV !== "development") return;
  console.info("[chat timing]", { metric, durationMs: Math.round(durationMs), ...details });
}

function logChatEvent(event: unknown) {
  if (process.env.NODE_ENV === "development") console.info("[chat gemini event]", event);
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message.replace(/(key|token|authorization)=?[^\s&]+/gi, "$1=[redacted]") : "Unknown error";
}

function isTemporaryAvailabilityError(error: unknown) {
  const value = error instanceof Error ? error.message : String(error);
  return /\b(429|503)\b|overload(?:ed|ing)?|resource[_ ]exhausted/i.test(value);
}

async function executeChatTool(name: string, input: unknown) {
  try {
    if (name === "search_public_donors") {
      const parsed = donorSearchQuerySchema.strict().safeParse(input);
      if (!parsed.success) {
        if (process.env.NODE_ENV === "development") console.error("[chat tool error]", { tool: name, reason: "invalid arguments", issues: parsed.error.issues });
        return { isError: true, result: "Invalid donor search arguments. Please try a valid blood group or location." };
      }
      return { isError: false, result: await searchPublicDonors(parsed.data) };
    }

    if (name === "search_pending_donation_requests") {
      const parsed = publicDonationRequestsQuerySchema.strict().safeParse(input);
      if (!parsed.success) {
        if (process.env.NODE_ENV === "development") console.error("[chat tool error]", { tool: name, reason: "invalid arguments", issues: parsed.error.issues });
        return { isError: true, result: "Invalid donation request search arguments. Please try a valid blood group or location." };
      }
      return { isError: false, result: await loadPublicDonationRequests(parsed.data) };
    }

    if (process.env.NODE_ENV === "development") console.error("[chat tool error]", { tool: name, reason: "not allowlisted" });
    return { isError: true, result: "Unsupported function." };
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.error("[chat tool error]", { tool: name, error: getErrorMessage(error) });
    }
    return { isError: true, result: `The ${name === "search_public_donors" ? "donor search" : "request search"} service is temporarily unavailable.` };
  }
}

export async function* generateChatResponse(
  message: string,
  history: ChatHistory = [],
  abortSignal?: AbortSignal,
): AsyncGenerator<ChatStreamEvent> {
  const requestStartedAt = performance.now();
  let firstTextReceived = false;
  const { primaryModel, secondaryModel } = getGeminiConfig();
  if (!primaryModel) throw new Error("GEMINI_MODEL_PRIMARY is not configured.");

  const input: Interactions.Step[] = history.map((turn) => ({
    type: turn.role === "user" ? "user_input" : "model_output",
    content: [{ type: "text", text: turn.content }],
  }));
  input.push({ type: "user_input", content: [{ type: "text", text: message }] });

  for (let round = 0; ; round += 1) {
    const generationStartedAt = performance.now();
    logChatTiming("model_round_start_elapsed_ms", generationStartedAt - requestStartedAt, { round });
    let calls = new Map<number, PendingFunctionCall>();
    let generatedSteps = new Map<number, Interactions.Step>();
    let modelText = new Map<number, string>();
    let primaryTemporarilyUnavailable = false;

    for (let modelAttempt = 0; modelAttempt < 2; modelAttempt += 1) {
      const model = modelAttempt === 0 ? primaryModel : secondaryModel;
      if (!model) {
        throw new Error("The primary Gemini model is unavailable and no secondary model is configured.");
      }

      calls = new Map<number, PendingFunctionCall>();
      generatedSteps = new Map<number, Interactions.Step>();
      modelText = new Map<number, string>();
      let firstEventReceived = false;
      let interactionCompleted = false;
      let roundEmittedText = false;

      try {
        const stream = await geminiClient.interactions.create({
          model,
          input,
          system_instruction: chatSystemInstruction,
          tools: chatTools,
          stream: true,
          store: false,
        }, { signal: abortSignal, timeout_ms: 180_000 });
        const streamReadyAt = performance.now();
        logChatTiming("provider_stream_ready_ms", streamReadyAt - generationStartedAt, { round, modelAttempt });

        for await (const event of stream) {
          logChatEvent(event);
          if (!firstEventReceived) {
            firstEventReceived = true;
            logChatTiming("provider_first_event_after_stream_ready_ms", performance.now() - streamReadyAt, { round, modelAttempt });
          }
          if (event.event_type === "error") {
            const code = event.error?.code ?? "provider_error";
            const message = event.error?.message ?? "Gemini returned an error event.";
            if (process.env.NODE_ENV === "development") console.error("[chat gemini error]", { modelAttempt, code, message: message.replace(/(key|token|authorization)=?[^\s&]+/gi, "$1=[redacted]") });
            throw new Error(`Gemini request failed (${code}): ${message}`);
          }
          if (event.event_type === "interaction.completed") interactionCompleted = true;
          if (event.event_type === "step.start") {
            generatedSteps.set(event.index, event.step);
            if (event.step.type === "function_call") {
              calls.set(event.index, {
                index: event.index,
                id: event.step.id,
                name: event.step.name,
                arguments: event.step.arguments,
                argumentsDelta: "",
              });
            }
          } else if (event.event_type === "step.delta") {
            if (event.delta.type === "text") {
              if (!firstTextReceived && event.delta.text) {
                firstTextReceived = true;
                logChatTiming("time_to_first_text_ms", performance.now() - requestStartedAt, { round, modelAttempt });
              }
              if (event.delta.text) roundEmittedText = true;
              yield { type: "text", text: event.delta.text };
              modelText.set(event.index, (modelText.get(event.index) ?? "") + event.delta.text);
            }
            if (event.delta.type === "arguments_delta") {
              const call = calls.get(event.index);
              if (call) call.argumentsDelta += event.delta.arguments ?? "";
            }
          }
        }

        if (!interactionCompleted) {
          if (process.env.NODE_ENV === "development") {
            console.error("[chat stream termination]", { reason: "provider_stream_ended_without_interaction_completed", round, modelAttempt });
          }
          throw new Error("Gemini stream ended before the interaction completed.");
        }
        break;
      } catch (error) {
        if (modelAttempt === 0 && isTemporaryAvailabilityError(error) && !roundEmittedText) {
          primaryTemporarilyUnavailable = true;
          if (process.env.NODE_ENV === "development") {
            console.warn("[chat model fallback]", { from: primaryModel, to: secondaryModel ?? "not configured", round, reason: getErrorMessage(error) });
          }
          continue;
        }
        if (primaryTemporarilyUnavailable && modelAttempt === 1) {
          if (process.env.NODE_ENV === "development") console.error("[chat model fallback]", { reason: "both_models_failed", secondaryError: getErrorMessage(error) });
          throw new Error(`Both Gemini models failed. Secondary model error: ${getErrorMessage(error)}`);
        }
        throw error;
      }
    }

    if (calls.size === 0) {
      if (process.env.NODE_ENV === "development") {
        console.info("[chat stream termination]", { reason: firstTextReceived ? "completed_with_text" : "completed_without_text_or_tools", round });
      }
      logChatTiming("final_generation_ms", performance.now() - generationStartedAt, { round });
      logChatTiming("model_request_total_ms", performance.now() - requestStartedAt, { rounds: round + 1 });
      return;
    }
    if (round >= 3) throw new Error("Chat tool-call limit reached.");

    logChatTiming("tool_call_generation_ms", performance.now() - generationStartedAt, {
      functionCount: calls.size,
      round,
    });

    const parsedArguments = new Map<number, Record<string, unknown>>();
    const toolExecutionStartedAt = performance.now();
    for (const call of [...calls.values()].sort((a, b) => a.index - b.index)) {
      let args = call.arguments;
      if (call.argumentsDelta) {
        try {
          args = JSON.parse(call.argumentsDelta) as Record<string, unknown>;
        } catch {
          args = {};
        }
      }

      parsedArguments.set(call.index, args);
    }

    for (const [index, step] of [...generatedSteps.entries()].sort(([a], [b]) => a - b)) {
      if (step.type === "function_call") {
        input.push({ ...step, arguments: parsedArguments.get(index) ?? {} });
      } else if (step.type === "model_output" && modelText.has(index)) {
        input.push({ ...step, content: [{ type: "text", text: modelText.get(index)! }] });
      } else {
        input.push(step);
      }
    }

    for (const call of [...calls.values()].sort((a, b) => a.index - b.index)) {
      const args = parsedArguments.get(call.index) ?? {};
      const toolResult = await executeChatTool(call.name, args);
      if (toolResult.isError) {
        if (process.env.NODE_ENV === "development") console.error("[chat tool result]", { tool: call.name, isError: true, result: toolResult.result });
      }
      if (call.name === "search_public_donors" && !toolResult.isError) {
        const result = toolResult.result as Awaited<ReturnType<typeof searchPublicDonors>>;
        yield {
          type: "donor_results",
          donors: result.donors,
          total: result.pagination.total,
        };
      }
      input.push({
        type: "function_result",
        call_id: call.id,
        name: call.name,
        is_error: toolResult.isError,
        result: JSON.stringify(toolResult.result),
      });
    }
    logChatTiming("function_execution_ms", performance.now() - toolExecutionStartedAt, {
      functionCount: calls.size,
      round,
    });
  }
}

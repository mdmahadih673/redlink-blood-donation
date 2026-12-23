import { GoogleGenAI } from "@google/genai";
import { getGeminiConfig } from "../../config/env.js";

const { apiKey } = getGeminiConfig();

export const geminiClient = new GoogleGenAI({ apiKey });

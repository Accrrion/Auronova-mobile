import { GoogleGenAI } from "@google/genai";
import { LogEntry } from "../types";

export class GeminiService {
  private ai: GoogleGenAI | null = null;

  constructor() {
    if (process.env.API_KEY) {
      this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }
  }

  isAvailable() {
    return !!this.ai;
  }

  async getAdvisory(query: string, contextLogs: LogEntry[]): Promise<string> {
    if (!this.ai) return "Cloud AI is disabled. Please configure an API Key to use advisory features.";

    try {
      const model = 'gemini-3-flash-preview';
      
      const systemInstruction = `You are the Auronova Cloud Advisor. 
      You help Minecraft Bedrock developers. 
      You CANNOT write the full addon code. 
      You CANNOT override the local engine. 
      You provide short, technical advice on components and JSON properties.
      Keep it brief.`;

      const response = await this.ai.models.generateContent({
        model,
        contents: `Context: ${JSON.stringify(contextLogs.slice(-3))}\nUser Question: ${query}`,
        config: {
          systemInstruction,
          maxOutputTokens: 200,
        }
      });

      return response.text || "No response from Cloud Advisor.";
    } catch (error) {
      console.error(error);
      return "Cloud connection failed.";
    }
  }
}

export const geminiService = new GeminiService();
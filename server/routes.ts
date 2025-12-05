import type { Express } from "express";
import { createServer, type Server } from "node:http";
import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
function getOpenAIClient(): OpenAI | null {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Temperature analysis endpoint - uses AI to evaluate temperature readings
  app.post("/api/analyze-temperature", async (req, res) => {
    try {
      const openai = getOpenAIClient();
      if (!openai) {
        return res.status(503).json({ 
          error: "AI analysis not available", 
          message: "OpenAI API key not configured" 
        });
      }

      const { temperature, duration, history } = req.body;

      if (typeof temperature !== "number") {
        return res.status(400).json({ error: "Temperature is required" });
      }

      const prompt = `You are a medical AI assistant analyzing body temperature data from a skin temperature sensor. 
      
Current temperature: ${temperature}°C
Duration at this temperature: ${duration || "unknown"} seconds
Recent temperature history: ${history ? history.slice(-10).map((t: number) => `${t}°C`).join(", ") : "not available"}

Normal body temperature range: 35°C - 38°C
Hypothermia threshold: below 35°C
Hyperthermia threshold: above 38°C

Provide a brief health assessment and recommendations based on this data. Include:
1. Current status (safe, warning, or danger)
2. Specific risk level if outside normal range
3. Immediate action recommendations if needed
4. General wellness tips

Respond with JSON in this format:
{
  "status": "safe" | "warning" | "danger",
  "riskLevel": "none" | "low" | "moderate" | "high" | "critical",
  "condition": "normal" | "mild_hypothermia" | "moderate_hypothermia" | "severe_hypothermia" | "mild_hyperthermia" | "moderate_hyperthermia" | "severe_hyperthermia",
  "recommendations": ["recommendation1", "recommendation2"],
  "urgency": "none" | "monitor" | "action_needed" | "seek_medical_attention" | "emergency"
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "You are a medical AI assistant specializing in body temperature analysis. Always respond with valid JSON.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 1024,
      });

      const analysis = JSON.parse(response.choices[0].message.content || "{}");
      res.json(analysis);
    } catch (error) {
      console.error("Temperature analysis error:", error);
      res.status(500).json({ error: "Failed to analyze temperature" });
    }
  });

  // Health tips endpoint
  app.get("/api/health-tips", async (req, res) => {
    try {
      const openai = getOpenAIClient();
      if (!openai) {
        return res.status(503).json({ 
          error: "AI features not available", 
          message: "OpenAI API key not configured" 
        });
      }

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "You are a health wellness assistant. Provide practical tips for maintaining healthy body temperature.",
          },
          {
            role: "user",
            content: `Provide 5 practical tips for maintaining a healthy body temperature throughout the day. Include tips for both hot and cold conditions. Respond with JSON in this format:
{
  "tips": [
    { "title": "tip title", "description": "detailed description", "category": "general" | "hot_weather" | "cold_weather" }
  ]
}`,
          },
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 1024,
      });

      const tips = JSON.parse(response.choices[0].message.content || '{"tips": []}');
      res.json(tips);
    } catch (error) {
      console.error("Health tips error:", error);
      res.status(500).json({ error: "Failed to get health tips" });
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ 
      status: "ok", 
      aiEnabled: !!process.env.OPENAI_API_KEY 
    });
  });

  const httpServer = createServer(app);

  return httpServer;
}

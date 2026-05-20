import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import "dotenv/config";

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header per guidelines
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// AI Solar Coach endpoint
app.post("/api/solar-coach", async (req, res) => {
  try {
    const { logs, config, currentWeather, currentBattery } = req.body;

    if (!logs || !Array.isArray(logs) || !config) {
      return res.status(400).json({ error: "Missing required logs or configuration." });
    }

    // Get the last 7 logs for quick contextual analysis
    const recentLogs = logs.slice(-7);

    // Formulate a clean system instructions / prompt
    const prompt = `You are "Surya-Shakti Solar Coach", an algorithmic solar expert for rural & semi-urban households.
Analyze the user's local solar panel performance, grid pricing, and current battery levels.

User configuration:
- Standard Grid Tariff: ${config.currencySymbol}${config.gridRate} / kWh
- Solar Export Tariff: ${config.currencySymbol}${config.exportRate} / kWh
- Installed Panels capacity: ${config.panelCapacity} kW
- Installed Battery storage: ${config.batteryCapacity} kWh

Current status:
- Today's simulated weather: ${currentWeather}
- Current Battery percentage: ${currentBattery}%

Most recent daily logs:
${JSON.stringify(recentLogs, null, 2)}

Provide high-impact, actionable coaching advice in JSON format matching the schema requested.
Calculate relative recommendations. For example, if battery is low and weather is overcast, warn them to prioritize low-draw appliances.
If weather is sunny and generation is high, alert them of "High Sun: Ideal time for heavy appliances (e.g., pump, geyser)" to maximize direct solar usage and slash fuel/grid bill.
Include 2 distinct, highly specific tips in your tips array. Always keep recommendations short, extremely direct, and highly encouraging.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are Surya-Shakti Solar Coach, a dedicated prosumer mentor explaining energy metrics to everyday citizens in professional yet accessible, warm language. Always respond in valid JSON format matching the responseSchema.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: "A concise, encouraging 1-2 sentence overview of recent trends and battery capabilities.",
            },
            scoreExplanation: {
              type: Type.STRING,
              description: "A friendly, educational explanation of how the user's green score behaves and where waste can be prevented.",
            },
            tips: {
              type: Type.ARRAY,
              description: "Actionable tips for appliance scheduling and power saving.",
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "A punchy, 3-5 word title with urgency (e.g., 'Run Water Pump Now', 'Conserve Battery Power')." },
                  suggestion: { type: Type.STRING, description: "A direct, 1-2 sentence prompt on what to do and when." },
                  urgency: {
                    type: Type.STRING,
                    description: "Level of advisory priority.",
                    enum: ["info", "success", "warning", "high-peak"]
                  },
                  applianceAdvice: {
                    type: Type.ARRAY,
                    description: "Specific home appliances to run or pause.",
                    items: { type: Type.STRING }
                  }
                },
                required: ["title", "suggestion", "urgency", "applianceAdvice"]
              }
            }
          },
          required: ["summary", "scoreExplanation", "tips"]
        }
      }
    });

    const dataText = response.text?.trim() || "{}";
    const parsedData = JSON.parse(dataText);
    res.json(parsedData);

  } catch (error: any) {
    console.error("Error communicating with Gemini SDK:", error);
    res.status(500).json({
      error: "Could not retrieve Solar Coach feedback. Please ensure GEMINI_API_KEY is configured in your Secrets.",
      details: error.message
    });
  }
});

// API healthcheck block
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// Vite middleware configuration
async function startApp() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite dev middleware loaded successfully.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving compiled production static assets.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Surya-Shakti Server bound and listening on http://0.0.0.0:${PORT}`);
  });
}

startApp().catch(err => {
  console.error("App startup failure:", err);
});

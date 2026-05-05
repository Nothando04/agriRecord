// gemini.ts - powered by OpenRouter (free)

export interface RoadmapStep {
  stepNumber: number;
  title: string;
  description: string;
  daysFromStart: number;
  category: "preparation" | "planting" | "fertilising" | "watering" | "pest_control" | "harvesting";
}

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = "openrouter/free";
const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;

async function callOpenRouter(prompt: string): Promise<string> {
  const response = await fetch(OPENROUTER_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 4000
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(JSON.stringify(error));
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

export async function generateRecommendationAI(farmName: string, activityHistory: any[], cropName?: string): Promise<string> {
  try {
    const prompt = `
      As an expert agricultural AI, provide personalized recommendations and strategic advice.
      
      Context:
      - ${cropName ? `CROP focus: ${cropName}` : `FARM focus: ${farmName}`}
      - Recent Activity History: ${JSON.stringify(activityHistory)}
      
      Instructions:
      1. If a CROP focus is provided, suggest EVERYTHING related to that particular plant: soil requirements, watering schedules, common pests, companion plants, and optimal harvesting signs.
      2. If only a FARM focus is provided, analyze the history for patterns, potential improvements, and general seasonal advice.
      3. Return a highly actionable summary in Markdown format. Be specific and technical where appropriate.
      4. Keep the response concise and under 400 words.
    `;

    return await callOpenRouter(prompt);
  } catch (error) {
    console.error("Recommendation AI Error:", error);
    throw error;
  }
}

export async function generateRoadmapAI(cropName: string, environment: string, notes?: string, activityHistory?: any[]): Promise<RoadmapStep[]> {
  try {
    const prompt = `
      As an expert agricultural AI, generate a planting roadmap for ${cropName} in a ${environment} environment.
      
      ${notes ? `Notes: ${notes}` : ""}
      
      Return ONLY a valid JSON array with exactly 8 steps maximum. No explanation, no markdown, no backticks. Keep descriptions under 50 words each.
      
      [
        {
          "stepNumber": 1,
          "title": "string",
          "description": "string under 50 words",
          "daysFromStart": 0,
          "category": "preparation"
        }
      ]
      
      Categories must be one of: preparation, planting, fertilising, watering, pest_control, harvesting
    `;

    const text = await callOpenRouter(prompt);
    const clean = text.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch (error) {
    console.error("Roadmap AI Error:", error);
    throw error;
  }
}
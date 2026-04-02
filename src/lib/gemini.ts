import { GoogleGenAI } from "@google/genai";

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function getMentorshipResponse(prompt: string, category: string) {
  try {
    const model = "gemini-3-flash-preview";
    const systemInstruction = `You are a premium AI Mentor for the WODDI Institute, an organization dedicated to empowering African women. 
    Your tone is supportive, warm, authoritative, and elegant. 
    You are providing mentorship in the category: ${category}.
    Focus on identity, leadership, and transformation. 
    Keep responses structured and encouraging.`;

    const response = await genAI.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
      },
    });

    return response.text;
  } catch (error) {
    console.error("AI Mentorship Error:", error);
    return "I am currently reflecting on your request. Please try again in a moment, my dear.";
  }
}

import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AnalysisResult, Coordinates } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    greenAreaPercentage: {
      type: Type.NUMBER,
      description: "Estimated percentage of the image covered by vegetation (0-100).",
    },
    vegetationType: {
      type: Type.STRING,
      description: "Types of vegetation identified (e.g., grass, trees, shrubs, dense forest).",
    },
    healthAssessment: {
      type: Type.STRING,
      description: "Assessment of the vegetation health based on color and density.",
    },
    urbanImpact: {
      type: Type.STRING,
      description: "Analysis of how this green area interacts with surrounding urban structures.",
    },
    recommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of 3 recommendations for maintaining or improving this green area.",
    },
  },
  required: ["greenAreaPercentage", "vegetationType", "healthAssessment", "recommendations"],
};

export const analyzeGreenArea = async (
  base64Image: string,
  coords: Coordinates | null
): Promise<AnalysisResult> => {
  const modelId = "gemini-2.5-flash"; // Efficient for vision tasks

  let promptText = "Analiza esta imagen como un experto ambiental y urbanista. Calcula el porcentaje aproximado de áreas verdes visible.";
  
  if (coords) {
    promptText += ` La ubicación es Latitud: ${coords.lat}, Longitud: ${coords.lng}. Considera el clima probable de esta ubicación si es relevante para el análisis de vegetación.`;
  }

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image,
            },
          },
          {
            text: promptText,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        temperature: 0.4, 
      },
    });

    const text = response.text;
    if (!text) throw new Error("No se recibió respuesta del modelo.");

    return JSON.parse(text) as AnalysisResult;
  } catch (error) {
    console.error("Error analyzing image:", error);
    throw error;
  }
};

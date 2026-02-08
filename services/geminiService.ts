
import { GoogleGenAI } from "@google/genai";
import { Sale } from "../types";

export const getBusinessInsights = async (sales: Sale[]): Promise<string> => {
  if (sales.length === 0) return "Aucune donnée de vente disponible pour analyse.";

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const salesContext = sales.map(s => `${s.date}: ${s.product} (${s.model}) x${s.qty} - ${s.price}F`).join('\n');
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite-latest',
      contents: `En tant qu'expert en analyse de données ERP, analyse ces ventes et donne 3 points clés stratégiques (meilleures ventes, tendances, conseils de réapprovisionnement) en français. Sois bref et percutant.
      
      Ventes:
      ${salesContext}`,
    });

    return response.text || "L'analyse n'a pas pu être générée.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Erreur lors de la génération des insights AI.";
  }
};

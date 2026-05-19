import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: import.meta.env.VITE_GEMINI_API_KEY
});

export const analyzeReceiptText = async (text: string) => {
  const prompt = `Analyze the following receipt text and extract JSON data. 
  Text: ${text}
  
  Required JSON structure:
  {
    "productName": "string",
    "merchantName": "string",
    "purchaseDate": "ISO date string or YYYY-MM-DD",
    "price": number,
    "currency": "string (ISO code like INR, USD)",
    "category": "One of: Electronics, Appliances, Furniture, Clothing, Groceries, Automotive, Others",
    "warrantyPeriodMonths": number (estimate if not clear, typical for category)
  }
  
  If multi-product receipt, pick the most significant/expensive item or summarize as "Shopping at [Merchant]".`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          productName: { type: Type.STRING },
          merchantName: { type: Type.STRING },
          purchaseDate: { type: Type.STRING },
          price: { type: Type.NUMBER },
          currency: { type: Type.STRING },
          category: { type: Type.STRING },
          warrantyPeriodMonths: { type: Type.NUMBER }
        },
        required: ["productName", "merchantName", "purchaseDate", "price", "currency", "category", "warrantyPeriodMonths"]
      }
    }
  });

  return JSON.parse(response.text || "{}");
};

export const getGeminiInsights = async (receipts: any[]) => {
  const prompt = `Analyze this user's shopping data and provide 3 financial insights or battery/maintenance tips for their products.
  Data: ${JSON.stringify(receipts.map(r => ({ name: r.productName, price: r.price, date: r.purchaseDate, category: r.category })))}
  
  Return a JSON array of strings.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      }
    }
  });

  return JSON.parse(response.text || "[]");
};
console.log(import.meta.env.VITE_GEMINI_API_KEY);

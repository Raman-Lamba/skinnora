import { GoogleGenAI } from '@google/genai';

export type Model = { generate(prompt: string): Promise<string> };

export function getModel(): Model | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  const ai = new GoogleGenAI({ apiKey: key });
  return {
    async generate(prompt) {
      const r = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
      return r.text ?? '';
    },
  };
}

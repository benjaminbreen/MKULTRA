import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';

export const maxDuration = 30;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { itemDescription, role } = req.body as {
    itemDescription: string;
    role: 'CIVILIAN' | 'OPERATIVE';
  };

  if (!itemDescription || !role) {
    return res.status(400).json({ error: 'Missing itemDescription or role' });
  }

  const prompt =
    role === 'CIVILIAN'
      ? `A slightly blurry, grainy, black and white 1950s photograph of: ${itemDescription}. Taken in dim lighting, noir style. High contrast.`
      : `A high contrast, black and white surveillance photo of: ${itemDescription}. 1954 era, evidence quality, grainy, taken with a hidden camera.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: prompt,
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return res.status(200).json({
          dataUrl: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`,
        });
      }
    }

    return res.status(200).json({ dataUrl: null });
  } catch (err: any) {
    console.error('Gemini Visual Error:', err);
    return res.status(200).json({ dataUrl: null });
  }
}

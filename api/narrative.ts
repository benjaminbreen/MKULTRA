import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI, Type } from '@google/genai';
import { SYSTEM_PROMPT_CIVILIAN, SYSTEM_PROMPT_OPERATIVE } from '../constants';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt, role } = req.body as { prompt: string; role: 'CIVILIAN' | 'OPERATIVE' };

  if (!prompt || !role) {
    return res.status(400).json({ error: 'Missing prompt or role' });
  }

  const systemInstruction = role === 'CIVILIAN'
    ? SYSTEM_PROMPT_CIVILIAN
    : SYSTEM_PROMPT_OPERATIVE;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            narrative: { type: Type.STRING },
            statUpdates: {
              type: Type.OBJECT,
              properties: {
                stamina: { type: Type.INTEGER },
                paranoia: { type: Type.INTEGER },
                trippiness: { type: Type.INTEGER },
                willpower: { type: Type.INTEGER },
                suspicion: { type: Type.INTEGER },
                budget: { type: Type.INTEGER },
                intelGathered: { type: Type.INTEGER },
                time: { type: Type.INTEGER },
              },
            },
            activeNPC: {
              type: Type.OBJECT,
              nullable: true,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                description: { type: Type.STRING },
              },
            },
            newItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  description: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                  isClue: { type: Type.BOOLEAN },
                  isHidden: { type: Type.BOOLEAN },
                  hallucinationName: { type: Type.STRING },
                },
              },
            },
            gameOver: { type: Type.BOOLEAN },
            gameOverReason: { type: Type.STRING },
            phaseChange: {
              type: Type.STRING,
              enum: ['THE_LURE', 'TRANSITION', 'THE_CLIMAX', 'ESCAPE'],
            },
          },
        },
      },
    });

    const text = response.text;
    if (!text) {
      return res.status(502).json({ error: 'No response from Gemini' });
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { narrative: text };
    }

    if (!parsed.narrative) {
      parsed.narrative = 'You pause, collecting your thoughts.';
    }

    return res.status(200).json(parsed);
  } catch (err: any) {
    console.error('Gemini Narrative Error:', err);
    return res.status(200).json({
      narrative:
        'The transmission is garbled... (AI Connection Error: ' +
        (err.message || 'Unknown error') +
        ')',
    });
  }
}

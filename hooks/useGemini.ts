
import { useState, useCallback } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { GameState, AIResponse } from '../types';
import { SYSTEM_PROMPT_CIVILIAN, SYSTEM_PROMPT_OPERATIVE } from '../constants';

/**
 * Dual-mode API access:
 * - Local dev: VITE_GEMINI_API_KEY in .env.local → direct client-side Gemini calls
 * - Production (Vercel): no client key → proxy through /api/narrative and /api/visual
 */
const CLIENT_API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
const USE_DIRECT = !!CLIENT_API_KEY;
const ai = USE_DIRECT ? new GoogleGenAI({ apiKey: CLIENT_API_KEY! }) : null;

/**
 * Generates a visible player condition string from current stats.
 * NPCs should react to these observable signs — a bartender would notice
 * dilated pupils, a friend would notice trembling hands.
 */
function getVisiblePlayerCondition(stats: GameState['stats'], role: GameState['role']): string {
  if (role === 'OPERATIVE') {
    const signs: string[] = [];
    if (stats.stamina < 30) signs.push('visibly fatigued, slurring words');
    else if (stats.stamina < 60) signs.push('looking tired, loosened tie');
    if (stats.suspicion > 50) signs.push('sweating, glancing at windows');
    if (stats.budget < 500) signs.push('anxious about money, checking wallet repeatedly');
    return signs.length > 0
      ? `Player appears: ${signs.join('; ')}.`
      : 'Player appears: composed, in control.';
  }

  const signs: string[] = [];
  const trip = stats.trippiness || 0;
  const para = stats.paranoia || 0;
  const stam = stats.stamina || 0;
  const will = stats.willpower || 0;

  if (trip > 70) signs.push('pupils fully dilated', 'staring at nothing', 'flinching at invisible things', 'speech fragmented');
  else if (trip > 50) signs.push('pupils dilated', 'unsteady on feet', 'losing track of sentences mid-word');
  else if (trip > 30) signs.push('slightly glassy-eyed', 'distracted', 'blinking too often');

  if (para > 70) signs.push('flinching at sudden movements', 'whispering', 'refusing to sit with back to door');
  else if (para > 40) signs.push('visibly nervous', 'watching the exits', 'jumpy');

  if (stam < 20) signs.push('pale and shaking', 'barely standing');
  else if (stam < 40) signs.push('exhausted', 'dark circles under eyes');

  if (will <= 0) signs.push('completely dissociated', 'unresponsive to direct questions');
  else if (will < 30) signs.push('struggling to focus', 'gripping the bar for support');

  if (signs.length === 0) {
    return 'Player appears: unremarkable, slightly nervous but passing for normal.';
  }

  return `Player appears: ${signs.join('; ')}. NPCs who interact with the player should notice and react to these visible signs — a bartender might cut them off, a stranger might ask if they're okay, a predator might see vulnerability.`;
}

/** JSON response schema shared by direct calls and serverless functions */
const RESPONSE_SCHEMA = {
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
} as const;

export const useGemini = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1. Narrative Engine (Text + Stats)
  const generateNarrative = useCallback(async (
    userInput: string,
    gameState: GameState
  ): Promise<AIResponse | null> => {
    setIsGenerating(true);
    setError(null);

    // Stop if game is not active
    if (!gameState.gameActive) return null;

    try {
      const systemInstruction = gameState.role === 'CIVILIAN'
        ? SYSTEM_PROMPT_CIVILIAN
        : SYSTEM_PROMPT_OPERATIVE;

      // Filter ambient/hallucination entries from AI context — they're spatial feedback, not narrative
      const narrativeHistory = gameState.history.filter(h => h.type !== 'AMBIENT' && h.type !== 'HALLUCINATION');

      // Prioritize recent dialogue and significant events, then fill with general history
      const dialogueEntries = narrativeHistory.filter(h => h.type === 'DIALOGUE' || h.type === 'ITEM_FOUND');
      const recentHistory = narrativeHistory.slice(-8);
      // Merge: last 8 general + any dialogue from further back (deduped)
      const seenTexts = new Set(recentHistory.map(h => h.text));
      const olderDialogue = dialogueEntries.filter(h => !seenTexts.has(h.text)).slice(-3);
      const fullContext = [...olderDialogue, ...recentHistory];

      // NPC conversation threading
      const npcConversation = gameState.activeNPC
        ? narrativeHistory
            .filter(h => h.text.includes(gameState.activeNPC!.name))
            .slice(-3)
            .map(h => h.text)
            .join(' | ')
        : '';

      const isOutside = (gameState.spatialHint || '').toLowerCase().startsWith('outside');
      const locationDesc = isOutside
        ? `On the street outside ${gameState.location.locationName}. The player is OUTDOORS, not inside the building.`
        : `${gameState.spatialHint || gameState.location.locationName}.`;

      const playerIdentity = gameState.role === 'OPERATIVE'
        ? `Player Identity: George Hunter White (alias "Morgan Hall"). Narrate in SECOND PERSON ("you"). The player IS White — never refer to White in third person.`
        : `Player Identity: ${gameState.playerBio?.name || 'Unknown'}, a ${gameState.playerBio?.profession || 'civilian'}. Narrate in SECOND PERSON ("you").`;

      const visibleCondition = getVisiblePlayerCondition(gameState.stats, gameState.role);

      const context = `
        ${playerIdentity}
        Current Time: ${gameState.stats.time} minutes past midnight.
        Location: ${locationDesc}
        Map Node: ${gameState.location.nodeId} (${gameState.location.locationName}).
        Current Active NPC: ${gameState.activeNPC ? `${gameState.activeNPC.name} — ${gameState.activeNPC.description}` : 'None'}.
        Game Phase: ${gameState.phase}.
        ${visibleCondition}
        Stats: ${JSON.stringify(gameState.stats)}.
        Inventory: ${gameState.inventory.map(i => i.name).join(', ')}.
        Recent History (${fullContext.length} entries): ${fullContext.map(h => h.text).join(' | ')}.
        ${gameState.activeNPC ? `Current conversation with ${gameState.activeNPC.name}: ${npcConversation || 'Just started.'}` : ''}
      `;

      let specificInstructions = "";
      if (gameState.role === 'CIVILIAN') {
        specificInstructions = `
            PHASE LOGIC:
            - If Phase is 'THE_LURE' and user agrees to go with Morgan Hall, respond with trigger to change phase to 'TRANSITION'.
            - If Phase is 'THE_CLIMAX', describing hallucinations is mandatory.
            - If user searches in 'THE_CLIMAX', chance to find "Black Notebook" (Evidence).
            - WIN CONDITION: If user has "Black Notebook" and exits safehouse, trigger VICTORY.
        `;
      } else {
        // Compute LSD progression stage from time elapsed
        const minutesSinceDose = gameState.stats.time;
        const lsdStage = minutesSinceDose < 30 ? 'ONSET'
          : minutesSinceDose < 90 ? 'ASCENDING'
          : minutesSinceDose < 180 ? 'PEAK'
          : minutesSinceDose < 300 ? 'PLATEAU' : 'RESOLUTION';

        const eventState = gameState.firedEvents.includes('subject_crisis')
          ? 'Subject Red has attempted to escape and been contained. He is agitated and suspicious.'
          : gameState.firedEvents.includes('gottlieb_call')
          ? 'Gottlieb has called demanding results. Pressure is mounting.'
          : gameState.firedEvents.includes('subject_escalation')
          ? 'Subject Red is showing signs of psychedelic crisis. Observations are becoming more valuable.'
          : 'Operation is in early stages. Subject Red is under initial observation.';

        specificInstructions = `
          OPERATIONAL STATUS: ${eventState}
          LSD STAGE: ${lsdStage}
          - ONSET (0-30min): Subject shows mild anxiety, pupil dilation, slight disorientation.
          - ASCENDING (30-90min): Increasing agitation, visual distortions reported, emotional lability.
          - PEAK (90-180min): Full psychedelic crisis. Paranoia, hallucinations, ego dissolution. Maximum intel value.
          - PLATEAU (180-300min): Emotional exhaustion, confusion, potential breakthrough or breakdown.
          - RESOLUTION (300+min): Subject coming down. Less useful for intel. Operation winding down.

          ACTIONS:
          - RECORD: Output a surveillance log entry. Describe what White sees through the mirror.
            Include subject behavior, speech fragments, physical symptoms. Format: clinical notes
            interspersed with White's personal observations.
          - DOSAGE: Subject's reaction to the administered compound. Scale with dosage amount.
            Low (10-50ug): mild confusion. Medium (50-150ug): significant disorientation.
            High (150-250ug): full psychedelic crisis, potential for actionable intelligence.
          - REPORT: Compose a field report summary for Gottlieb. Include intel gathered,
            operational status, budget status, and recommended next steps.
            Gottlieb responds via secure phone — cold, analytical, occasionally critical.
          - CHECK WIRE: Describe what White hears through the directional microphones and
            wiretap. Audio quality varies. Include ambient sound (jazz, glasses, Subject's muttering).

          IMPORTANT: The subject is referred to as "Subject Red" in all operational communications.
          White may use cruder language in his personal observations.
          Budget decreases with each action ($50-200 per operation depending on action).
        `;
      }

      const prompt = `
        CONTEXT: ${context}
        PLAYER ACTION: ${userInput}

        INSTRUCTIONS:
        1. Generate the next narrative segment based on PLAYER ACTION.
        2. If PLAYER ACTION is "SEARCH", you have a 40% chance to generate a 'newItem'.
        3. If PLAYER ACTION is "USE [Item]", describe the effect of using that item in this context.
        4. If the player engages a NEW person, fill the 'activeNPC' field.
        5. If the conversation ends, set 'activeNPC' to null.
        6. Return updated stat values (absolute, not deltas). Adjust by 5-15 points from current values. Small changes only.
        ${specificInstructions}
      `;

      let parsed: AIResponse;

      if (USE_DIRECT && ai) {
        // --- LOCAL DEV: direct Gemini API call ---
        const response = await ai.models.generateContent({
          model: 'gemini-flash-lite-latest',
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: RESPONSE_SCHEMA,
          },
        });

        const text = response.text;
        if (!text) throw new Error('No response from Gemini');

        try {
          parsed = JSON.parse(text) as AIResponse;
        } catch {
          parsed = { narrative: text };
        }
      } else {
        // --- PRODUCTION: proxy through Vercel serverless function ---
        const res = await fetch('/api/narrative', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, role: gameState.role }),
        });

        if (!res.ok) {
          throw new Error(`API error: ${res.status}`);
        }

        parsed = await res.json();
      }

      // Ensure narrative is always a string
      if (!parsed.narrative) {
        parsed.narrative = 'You pause, collecting your thoughts.';
      }
      return parsed;

    } catch (err: any) {
      console.error("Gemini Narrative Error:", err);
      setError(err.message || "Connection to Langley failed.");
      return {
        narrative: "The transmission is garbled... (AI Connection Error: " + (err.message || 'Unknown error') + ")",
      };
    } finally {
      setIsGenerating(false);
    }
  }, []);

  // 2. Visual Engine (Image Generation)
  const generateVisual = useCallback(async (
    itemDescription: string,
    role: 'CIVILIAN' | 'OPERATIVE'
  ): Promise<string | null> => {
    setIsGenerating(true);
    try {
      if (USE_DIRECT && ai) {
        // --- LOCAL DEV: direct Gemini API call ---
        const prompt = role === 'CIVILIAN'
          ? `A slightly blurry, grainy, black and white 1950s photograph of: ${itemDescription}. Taken in dim lighting, noir style. High contrast.`
          : `A high contrast, black and white surveillance photo of: ${itemDescription}. 1954 era, evidence quality, grainy, taken with a hidden camera.`;

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: prompt,
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          }
        }
        return null;
      } else {
        // --- PRODUCTION: proxy through Vercel serverless function ---
        const res = await fetch('/api/visual', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ itemDescription, role }),
        });

        if (!res.ok) return null;
        const data = await res.json();
        return data.dataUrl || null;
      }
    } catch (err: any) {
      console.error("Gemini Visual Error:", err);
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  return {
    generateNarrative,
    generateVisual,
    isGenerating,
    error
  };
};

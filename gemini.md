# MKULTRA: Operation Midnight Climax - Implementation Spec

## 1. Project Overview
**MKULTRA: Midnight Climax** is a dual-perspective interactive fiction game powered by Google Gemini. It contrasts the chaotic, paranoid experience of a civilian test subject with the cold, bureaucratic detachment of CIA operative George Hunter White.

**Theme**: 1954 Noir / Cold War Surveillance.
**Tech Stack**: React, Vite, Tailwind v4, IDB (persistence), Google GenAI SDK.

## 2. Core Gameplay Loops

### Campaign A: "The Subject" (Survival Horror)
*   **Perspective**: First-person, unreliable narrator.
*   **Loop**:
    1.  **Observation**: Player sees text description of location/situation.
    2.  **Action**: Player types action or chooses movement on Map.
    3.  **Resolution**: AI resolves action, checks stats (Fatigue/Paranoia), and potentially triggers a "Hallucination Event."
    4.  **Journaling**: Player must periodically "Record Thoughts" to lower Paranoia.

### Campaign B: "The Operative" (Resource Management)
*   **Perspective**: Surveillance (listening/watching).
*   **Loop**:
    1.  **Surveillance**: AI generates dialogue between NPCs in the safehouse.
    2.  **Tagging**: Player highlights keywords in the text stream (e.g., "Communist," "Dose," "Hesitant").
    3.  **Reporting**: Player compiles tagged intel into a report for Sidney Gottlieb.
    4.  **Feedback**: Gottlieb (AI) grades the report based on how "incriminating" it is, affecting Funding.

## 3. Technical Architecture

### Data Models (`types.ts`)

```typescript
type Role = 'CIVILIAN' | 'OPERATIVE';

interface GameState {
  role: Role;
  turn: number; // Global clock (minutes past midnight)
  location: Coordinates; // {x, y, district_id}
  stats: {
    // Shared
    stamina: number;
    // Civilian
    paranoia: number; // 0-100. High = hallucinations.
    willpower: number; // Currency to disbelieve hallucinations.
    // Operative
    suspicion: number; // Heat from local police.
    budget: number; // Used to buy bribes/gear.
  };
  inventory: Item[];
  history: LogEntry[]; // The context window for the LLM
}

interface Item {
  id: string;
  name: string;
  description: string;
  visualPrompt: string; // Used for "Look Closely"
  isClue: boolean;
}

interface NPC {
  id: string;
  name: string;
  archetype: string; // e.g., "Beatnik Poet", "Hardened Sailor"
  isProcedural: boolean;
  traits: string[];
}
```

### State Management
*   **Context API (`GameContext`)**: Holds the `GameState`.
*   **Action Reducers**: `movePlayer`, `updateStats`, `addItem`, `addLog`.
*   **Persistence**: `useEffect` hooks syncing `GameState` to `localStorage`.

## 4. AI Orchestration Strategy

### Narrative Engine (`gemini-flash-lite-latest`)
We use a **ReAct-lite** pattern where the model is given tools/instructions to return structured updates alongside narrative.

**Prompt Structure (Civilian):**
```text
System: You are the Game Master for a noir text adventure set in 1954 San Francisco.
Context: Player is at [Location]. Time is [Time]. Paranoia is [High].
History: [Last 5 turns].
Instruction: Describe the outcome of the player's action.
Constraint: If Paranoia > 80, slightly warp the description to be menacing/unreal.
Output: JSON object { "narrative": string, "statUpdates": object, "detectedIntent": string }
```

### Visual Engine (`gemini-2.5-flash-image`)
**Trigger**: User clicks "Inspect" -> "Look Closer" on an inventory item.
**Prompt**:
```text
Generate a photorealistic, grainy, black and white 1950s surveillance photo of: [Item Description].
The lighting should be harsh flash or dim noir lighting.
High contrast. 1:1 Aspect Ratio.
```

## 5. UI/UX Design System (Tailwind v4)

### Theme: "The Dual Interface"
We use CSS variables scoped to a wrapper div to switch themes instantly.

| Element | Civilian Theme (Day/Paper) | Operative Theme (Night/CRT) |
| :--- | :--- | :--- |
| **Background** | `bg-stone-100` (Manila Folder) | `bg-slate-900` (Dark Room) |
| **Text** | `text-slate-800` (Typewriter Ink) | `text-emerald-400` (Phosphor) |
| **Accent** | `border-red-700` (Stamp Ink) | `border-amber-500` (Warning Light) |
| **Font** | `font-serif` (Courier/Garamond) | `font-mono` (Terminal) |

### Components
1.  **`MainTerminal`**: The scrolling text area.
    *   *Animation*: Character-by-character typing effect.
2.  **`ControlDeck`**:
    *   *Civilian*: A notebook/journal UI.
    *   *Operative*: A tape recorder deck with playful buttons.
3.  **`OverworldMap`**:
    *   SVG Grid.
    *   Nodes light up based on `visited` state.
    *   "Fog of War" obscures unvisited nodes.

## 6. Minigames (Modal Interactions)

### A. The Payphone (Communication)
*   **Input**: Interactive SVG Rotary Dial.
*   **State**: `dialedNumber` string.
*   **Logic**:
    *   If number matches a known contact -> Trigger AI Dialogue.
    *   If unknown -> AI plays "Operator" error message.

### B. The Apartment Buzzer (Access)
*   **Input**: Grid of dirty brass buttons with faded labels.
*   **Mechanic**: Logic puzzle. Labels are partial (e.g., "S...ith"). Player must deduce which button to press based on clues found in `Inventory` (e.g., a matchbook with a name).

### C. The Drive (Transition)
*   **Visual**: SVG Dashboard (Steering wheel, Speedometer).
*   **Mechanic**: Multiple choice dialogue while "driving."
*   **Effect**: Background shifts (CSS animation) to simulate motion. Acts as a loading screen between SF and NYC or districts.

## 7. Implementation Roadmap

### Phase 1: Foundation
1.  Setup `Layout` with Theme Switcher.
2.  Implement `useGemini` hook with proper error handling/retries.
3.  Build the `StatsPanel`.

### Phase 2: The Loop
1.  Create `GameContext` and reducers.
2.  Implement the Narrative/Dialogue renderer.
3.  Build the basic `Inventory` UI.

### Phase 3: World Building
1.  Design the SVG Map.
2.  Implement "Location Nodes" (Hardcoded descriptions for key locations: The Pad, City Lights Bookstore, Vesuvio Cafe).
3.  Connect Location Nodes to AI procedural generation for "in-between" streets.

### Phase 4: Polish
1.  Implement Minigames.
2.  Add "Look Closer" image generation.
3.  Add Sound FX (Typewriter keys, Tape deck clicks).

## 8. Safety & Historical Accuracy
*   **Content Safety**: The AI will be instructed to avoid generating graphic sexual violence or explicit self-harm instructions. The focus is on *psychological* distress and *systemic* abuse (the horror of the situation).
*   **Educational Context**: A "File Cabinet" section (Encyclopedia) will be available in the menu, providing real historical context about MKULTRA, George Hunter White, and the Cold War context, clearly separating fact from game fiction.

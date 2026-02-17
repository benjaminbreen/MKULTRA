# MKULTRA: Midnight Climax

**An AI-powered interactive fiction game set in 1950s San Francisco, based on real CIA history.**

San Francisco, September 1954. The CIA's Operation Midnight Climax is running out of a safehouse on Telegraph Hill — dosing unwitting civilians with LSD and observing them through one-way mirrors. This actually happened. This game lets you experience it from two perspectives.

## Two Playable Roles

### The Civilian
You're an ordinary person — a sailor, a jazz musician, a Beat poet — who wanders into a North Beach bar and accepts a drink from a friendly stranger named Morgan Hall. The drink is laced with LSD. Over the course of one night, you must survive the trip, piece together what's happening to you, find evidence of the conspiracy, and escape.

- **Phases**: THE LURE (the bar) → TRANSITION (the car ride) → THE CLIMAX (the safehouse) → ESCAPE
- **Win condition**: Find the Black Notebook and get out alive
- **Lose conditions**: Stamina hits zero, paranoia or trippiness hits 100, or dawn arrives (time runs out)

### The Operative
You are George Hunter White, the real FBN/CIA agent who ran Operation Midnight Climax. You sit behind the one-way mirror, manage the operation, administer dosages, file reports to Sidney Gottlieb, and try to extract intelligence — all while keeping the budget in line and your own demons at bay.

## How It Works

The game uses **Google Gemini AI** to generate dynamic narrative responses to freeform player input. Type anything — talk to NPCs, search rooms, use items, try to escape — and the AI responds in character, adjusting the story and your stats accordingly.

### Key Features

- **Freeform text input**: No predetermined choices. Type what you want to do and the AI adapts
- **Dynamic NPC conversations**: Talk to bartenders, poets, strangers, and operatives — the AI roleplays each character
- **Stat-reactive narrative**: NPCs notice and react to your visible condition (dilated pupils, trembling hands, paranoia)
- **Procedurally generated characters**: Each civilian playthrough gives you a unique player character with a name, backstory, and personality
- **Interactive map**: Navigate North Beach locations — Vesuvio, City Lights Bookstore, the Black Cat, Chinatown, and more
- **Minigames**: Driving sequences, payphone calls, lockpicking, wiretap monitoring, dosage control
- **Declassified documents**: Discover real historical documents hidden throughout the game
- **LSD trip simulation**: Visual distortions, unreliable narration, and hallucinations that intensify over time
- **SVG-generated portraits**: Procedural character portraits that distort with your mental state
- **AI-generated item images**: Items you discover are visualized with AI image generation

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Google Gemini AI** (gemini-flash-lite for narrative, gemini-2.5-flash for image generation)
- **Tailwind CSS** (via CDN)
- **Vercel** for deployment with serverless API proxy
- **localStorage** for game save persistence

## Project Structure

```
├── api/                    # Vercel serverless functions (API key proxy)
│   ├── narrative.ts        # AI narrative generation endpoint
│   └── visual.ts           # AI image generation endpoint
├── components/             # React components
│   ├── GameInterface.tsx   # Main game loop and text input
│   ├── LocalMap.tsx        # Interactive location map
│   ├── Inventory.tsx       # Item management
│   ├── StatsPanel.tsx      # Player stats display
│   ├── NPCDossier.tsx      # NPC info modals (role-dependent)
│   ├── Typewriter.tsx      # Animated text reveal
│   └── Minigames/          # Driving, Payphone, Lockpick, etc.
├── context/
│   ├── GameContext.tsx      # useReducer-based state management
│   └── SoundContext.tsx     # Audio system
├── hooks/
│   └── useGemini.ts        # AI integration (dual-mode: direct/proxy)
├── utils/                  # Game logic utilities
├── data/
│   └── declassifiedDocuments.ts  # Historical document content
├── constants.ts            # Game configuration, NPCs, events, prompts
├── types.ts                # TypeScript interfaces
└── public/images/          # Location and item photographs
```

## Setup

### Prerequisites
- Node.js 18+
- A [Google Gemini API key](https://aistudio.google.com/apikey)

### Local Development

```bash
# Install dependencies
npm install

# Create .env.local with your API key
echo "VITE_GEMINI_API_KEY=your_gemini_api_key_here" > .env.local

# Start dev server
npm run dev
```

The game will be available at `http://localhost:5173`.

### Vercel Deployment

1. Push to GitHub
2. Import the repo in [Vercel](https://vercel.com)
3. Add `GEMINI_API_KEY` as an environment variable in the Vercel dashboard
4. Deploy — the serverless functions in `api/` will proxy AI requests, keeping your key server-side

## Historical Context

[Operation Midnight Climax](https://en.wikipedia.org/wiki/Operation_Midnight_Climax) was a real CIA operation that ran from 1954 to 1963. It was a sub-project of MKULTRA, the agency's mind control research program. CIA operative George Hunter White set up safehouses in San Francisco and New York where sex workers would lure unwitting men, who were then dosed with LSD and observed through one-way mirrors. The operation was exposed during the Church Committee hearings in 1975 and remains one of the most disturbing chapters in American intelligence history.

This game is a work of historical fiction. While it draws on real events, locations, and people, the gameplay scenarios and dialogue are fictional. It is intended as an exploration of this dark period in history, not an endorsement of any of the actions depicted.

## License

MIT License — see [LICENSE](LICENSE) for details.

## Credits

Created by Benjamin Breen. Built with Claude Code and Google Gemini AI.

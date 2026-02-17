/**
 * Pre-generate all location and item images using Gemini 2.5 Flash.
 * Run: node scripts/generate-images.mjs
 * Requires GEMINI_API_KEY in .env.local
 */

import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// Read API key from .env.local
const envFile = fs.readFileSync(path.join(ROOT, '.env.local'), 'utf-8');
const apiKey = envFile.match(/GEMINI_API_KEY=(.+)/)?.[1]?.trim();
if (!apiKey) { console.error('GEMINI_API_KEY not found in .env.local'); process.exit(1); }

const ai = new GoogleGenAI({ apiKey });

const IMAGES = [
  // --- Locations ---
  {
    file: 'public/images/locations/chinatown.jpg',
    prompt: 'Nighttime photograph of San Francisco Chinatown in 1954. Narrow alley, neon signs glowing in fog, wet cobblestones reflecting red and green light. A few figures in overcoats. Rich color, warm neon against cool fog. Cinematic lighting, shallow depth of field. No text.',
  },
  {
    file: 'public/images/locations/black_cat.jpg',
    prompt: 'Exterior of a small San Francisco bar at night, 1954. Hand-painted sign reading BLACK CAT. Warm amber light spilling through frosted windows, a figure smoking in the doorway. Wet sidewalk reflecting neon. Color photograph, moody, cinematic noir lighting. No text overlay.',
  },
  {
    file: 'public/images/locations/vesuvio.jpg',
    prompt: 'Interior of Vesuvio Cafe, a bohemian bar in San Francisco, 1954. Smoke hanging in warm lamplight, jazz musicians in the corner, beatniks at small tables, neon beer signs casting color. A long wooden bar with bottles glowing amber. Rich color, atmospheric, cinematic. No text overlay.',
  },
  {
    file: 'public/images/locations/city_lights.jpg',
    prompt: 'Interior of City Lights Bookstore, San Francisco, 1954. Floor-to-ceiling shelves of paperbacks, a man in a cardigan stocking shelves, warm golden lamplight, narrow aisles stacked high. Beat poetry broadsides tacked to the walls. Color, warm tones, intimate, softly lit. No text overlay.',
  },
  {
    file: 'public/images/locations/pad.jpg',
    prompt: 'Interior of a lavish 1950s San Francisco apartment used as a CIA safehouse. Toulouse-Lautrec prints on the walls, thick carpet, a portable bar with crystal decanters catching the light, a large ornate mirror. Jazz record player, cigarette smoke curling. Warm amber and deep shadow. Color, cinematic, unsettling elegance. No text overlay.',
  },
  {
    file: 'public/images/locations/telegraph.jpg',
    prompt: 'The Filbert Steps on Telegraph Hill, San Francisco, at night, 1954. Steep wooden stairs disappearing into thick fog, a single street lamp casting a warm amber cone of light, Coit Tower looming above as a dark silhouette. Color, deep blues and warm yellows, eerie, cinematic. No text overlay.',
  },
  {
    file: 'public/images/locations/warehouse.jpg',
    prompt: 'Abandoned shipping warehouse on the San Francisco waterfront at night, 1954. Rusted corrugated walls, broken windows letting in cold moonlight, fog rolling in off the bay. A single bare bulb casting a yellow pool of light over crates and coiled rope. Color, cold blues and warm amber, cinematic noir atmosphere. No text overlay.',
  },

  // --- Civilian Items ---
  {
    file: 'public/images/items/matchbook.jpg',
    prompt: 'Macro photograph of an open 1950s matchbook on a dark lacquered bar surface. "VESUVIO CAFE" printed on the cover. Inside, a phone number scrawled in pencil. Several matches missing. Color, warm bar light, shallow depth of field, intimate. No text overlay.',
  },
  {
    file: 'public/images/items/wallet.jpg',
    prompt: 'A worn brown leather billfold wallet from the 1950s, open on a bar counter. A few crumpled dollar bills visible, the edge of a California driver\'s license peeking out. Color, warm amber lighting, shallow depth of field, cinematic. No text overlay.',
  },
  {
    file: 'public/images/items/morgans_card.jpg',
    prompt: 'A slightly damp 1950s business card on a dark wooden surface. Cream-colored card stock with embossed text reading "MORGAN HALL — Imports & Consulting." Creased, one corner water-damaged. Color, macro photography, shallow depth of field, warm lamplight. No text overlay.',
  },

  // --- Operative Items ---
  {
    file: 'public/images/items/service_pistol.jpg',
    prompt: 'A Colt Detective Special .38 revolver lying on a green desk blotter next to a glass of whiskey, 1954. Snub-nosed, blued steel catching the light. Color, warm tungsten desk lamp, deep shadows, cinematic. No text overlay.',
  },
  {
    file: 'public/images/items/field_notebook.jpg',
    prompt: 'An open spiral-bound field notebook from the 1950s. Pages filled with cramped handwritten notes — subject designations, dosage numbers, behavioral observations. A pen lying across the page. Blue ink on cream paper. Color, overhead shot, warm desk lamp, clinical but intimate. No text overlay.',
  },
  {
    file: 'public/images/items/signal_tuner.jpg',
    prompt: 'A portable 1950s radio receiver with brass dials and a small speaker, sitting on a metal shelf. Vacuum-tube era electronics, military-grade, olive drab casing. A coiled wire leads off-frame. Color, dim overhead light, warm tones on cold metal. No text overlay.',
  },
  {
    file: 'public/images/items/martini_pitcher.jpg',
    prompt: 'A half-full glass martini pitcher on a small table next to an ornate mirror, 1954. Condensation on the glass, clear liquid catching the light. An olive pick resting on the rim. Warm lamplight from behind. Color, cinematic, intimate, shallow depth of field. No text overlay.',
  },
];

async function generateImage(entry) {
  const outPath = path.join(ROOT, entry.file);

  // Skip if already generated
  if (fs.existsSync(outPath)) {
    console.log(`  SKIP ${entry.file} (already exists)`);
    return;
  }

  console.log(`  GEN  ${entry.file} ...`);

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: entry.prompt,
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      const buf = Buffer.from(part.inlineData.data, 'base64');
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, buf);
      console.log(`  OK   ${entry.file} (${(buf.length / 1024).toFixed(0)} KB)`);
      return;
    }
  }

  console.error(`  FAIL ${entry.file} — no image data in response`);
}

async function main() {
  console.log(`Generating ${IMAGES.length} images...\n`);

  // Run sequentially to avoid rate limits
  for (const entry of IMAGES) {
    try {
      await generateImage(entry);
    } catch (err) {
      console.error(`  ERR  ${entry.file}: ${err.message}`);
    }
  }

  console.log('\nDone.');
}

main();

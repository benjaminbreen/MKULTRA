/**
 * Generate street images for outdoor locations.
 * Run: node scripts/generate-streets.mjs
 */
import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const envFile = fs.readFileSync(path.join(ROOT, '.env.local'), 'utf-8');
const apiKey = envFile.match(/GEMINI_API_KEY=(.+)/)?.[1]?.trim();
if (!apiKey) { console.error('GEMINI_API_KEY not found in .env.local'); process.exit(1); }

const ai = new GoogleGenAI({ apiKey });

const IMAGES = [
  {
    file: 'public/images/locations/street_vesuvio.jpg',
    prompt: 'A nighttime street scene on Columbus Avenue in San Francisco North Beach, 1954. Wet pavement reflecting neon bar signs, parked cars from the era, a few figures walking under streetlamps. Fog drifting between buildings. Bohemian neighborhood atmosphere. Color, cinematic, warm neon against cool blue fog, atmospheric. No text overlay.',
  },
  {
    file: 'public/images/locations/street_pad.jpg',
    prompt: 'A quiet residential street on Chestnut Street in San Francisco at night, 1954. An unassuming apartment building entrance, steep hill, distant bay view obscured by fog. A single streetlamp illuminating the sidewalk. Parked sedan. Eerily quiet compared to the bars of North Beach. Color, cinematic, cold tones with warm street lamp, unsettling calm. No text overlay.',
  },
];

async function generateImage(entry) {
  const outPath = path.join(ROOT, entry.file);
  if (fs.existsSync(outPath)) { console.log(`  SKIP ${entry.file}`); return; }
  console.log(`  GEN  ${entry.file} ...`);
  const response = await ai.models.generateContent({ model: 'gemini-2.5-flash-image', contents: entry.prompt });
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      const buf = Buffer.from(part.inlineData.data, 'base64');
      fs.writeFileSync(outPath, buf);
      console.log(`  OK   ${entry.file} (${(buf.length / 1024).toFixed(0)} KB)`);
      return;
    }
  }
  console.error(`  FAIL ${entry.file}`);
}

async function main() {
  console.log(`Generating ${IMAGES.length} street images...\n`);
  for (const entry of IMAGES) {
    try { await generateImage(entry); } catch (err) { console.error(`  ERR  ${entry.file}: ${err.message}`); }
  }
  console.log('\nDone.');
}
main();

import React, { useMemo } from 'react';
import { Role } from '../types';
import { Typewriter } from './Typewriter';
import { pick } from '../utils/pick';

interface BriefingProps {
  role: Role;
  onBegin: () => void;
}

const CIVILIAN_BRIEFINGS = [
  "Dear God... what was in that drink? I came to the Vesuvio to meet a contact, but the faces... they're all melting. I need to get home. I need to remember who I am. But first, I have to get out of this bar without screaming.",
  "My hands are shaking. I can barely hold this pen. Something was in that cigarette — or the drink — or both. The man in the tan suit is still watching me from across the bar. Grinning. The jukebox is playing a song I've never heard but somehow know all the words to. I need air. I need to think. I need to get out of here.",
  "This is wrong. Everything is wrong. The bartender's face is too long. The light fixtures are humming a tune. That man — 'Morgan' — keeps smiling at me like he knows something I don't. I came here for a drink after work. Just one drink. Now the room won't stop spinning and I can feel my heartbeat in my teeth.",
  "Something happened. I don't know what. One minute I was laughing at some joke the big man told — Morgan, he said his name was — and then the walls started breathing. Not metaphorically. Actually breathing. I dropped my glass. Nobody noticed. Or everyone noticed and nobody cared. I have to get out of this bar. I have to remember where I live.",
];

const OPERATIVE_BRIEFINGS = [
  "OPERATION MIDNIGHT CLIMAX. SUBJECT: 'RED'. \n\nSubject has been administered 100 micrograms of LSD-25 via gin fizz. Subject is currently seated at the bar, displaying early signs of disorientation. \n\nOBJECTIVE: Observe psychotomimetic effects. Record all deviant behavior. Ensure subject does not leave the containment zone until effects subside.",
  "OPERATION MIDNIGHT CLIMAX. FIELD REPORT. \n\nAgent 4 confirms dose delivered. Subject 'RED' consumed the prepared cocktail at approximately 23:40. Initial response: pupil dilation, slight tremor in hands, repeated glancing at exit. \n\nOBJECTIVE: Maintain visual contact. Guide subject to safehouse. Do not allow contact with civilian law enforcement.",
  "OPERATION MIDNIGHT CLIMAX. LOG ENTRY 001. \n\nMorgan Hall persona deployed successfully. Subject engaged in extended conversation before accepting the drink. Dosage: 100mcg LSD-25, sublingual via modified gin fizz. Subject now showing classic Stage 1 symptoms. \n\nOBJECTIVE: Escort subject to 225 Chestnut for Phase 2 observation. Budget remaining: $2,500.",
];

export const Briefing: React.FC<BriefingProps> = ({ role, onBegin }) => {
  const isCiv = role === 'CIVILIAN';

  // Roll briefing text once on mount
  const briefingText = useMemo(() =>
    isCiv ? pick(CIVILIAN_BRIEFINGS) : pick(OPERATIVE_BRIEFINGS),
  [isCiv]);

  return (
    <div className={`w-full h-screen flex items-center justify-center p-6 md:p-12 relative overflow-hidden
      ${isCiv ? 'bg-[#f0ece2]' : 'bg-black text-emerald-500'}
    `}>
      {isCiv ? (
        <div className="paper-grain absolute inset-0 pointer-events-none opacity-50" />
      ) : (
        <div className="scanlines pointer-events-none z-10 opacity-30" />
      )}

      <div className={`
        relative z-20 max-w-2xl w-full p-8 md:p-16 shadow-2xl flex flex-col gap-8
        ${isCiv 
          ? 'bg-[#fcfbf9] text-stone-900 rotate-1 border border-stone-300' 
          : 'bg-black border border-emerald-900'}
      `}>
        {/* Header */}
        <div className="border-b-2 border-current pb-4 flex justify-between items-end">
          <div className={`text-sm uppercase tracking-widest opacity-60 ${isCiv ? 'font-midcentury' : 'font-terminal'}`}>
            {isCiv ? 'Diary Entry #1' : 'CIA // EYES ONLY'}
          </div>
          <div className={`text-xs ${isCiv ? 'font-typewriter' : 'font-terminal'}`}>
            SEP 24, 1954
          </div>
        </div>

        {/* Body Text */}
        <div className={`text-lg md:text-xl leading-relaxed min-h-[200px] ${isCiv ? 'font-typewriter' : 'font-terminal'}`}>
          <Typewriter
            speed={4}
            text={briefingText}
          />
        </div>

        {/* Footer / Action */}
        <div className="pt-8 flex justify-end">
          <button 
            onClick={onBegin}
            className={`
              px-8 py-3 text-sm font-bold uppercase tracking-widest transition-all
              ${isCiv 
                ? 'bg-red-900 text-white hover:bg-red-800 font-midcentury rotate-1 hover:rotate-0' 
                : 'border border-emerald-500 text-emerald-500 hover:bg-emerald-900/30 font-terminal hover:shadow-[0_0_15px_rgba(16,185,129,0.4)]'}
            `}
          >
            {isCiv ? 'Try to Stand Up' : 'Begin Recording'}
          </button>
        </div>
        
        {/* Stamp for Civ */}
        {isCiv && (
          <div className="absolute top-10 right-10 w-32 h-32 border-4 border-red-900/20 rounded-full flex items-center justify-center rotate-[-12deg] pointer-events-none">
            <span className="text-red-900/20 font-bold font-midcentury text-xl uppercase">CONFIDENTIAL</span>
          </div>
        )}
      </div>
    </div>
  );
};

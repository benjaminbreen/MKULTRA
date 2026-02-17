import React, { useState, useEffect } from 'react';
import { Role, PlayerBio } from '../types';
import { SVGPortrait } from './SVGPortrait';
import { generateVisualFeatures } from '../utils/characterGenerator';

interface CharacterSelectProps {
  onSelect: (role: Role, bio?: PlayerBio) => void;
}

// --- GENERATOR DATA (1950s Context) ---
const NAMES_MALE = [
  "Arthur", "James", "Robert", "William", "Thomas", "Richard", "Charles", "Frank", "Henry", "Edward",
  "Walter", "Harold", "Joseph", "Paul", "Raymond", "Jack", "Donald", "Kenneth", "George", "David"
];
const NAMES_FEMALE = [
  "Mary", "Patricia", "Linda", "Barbara", "Elizabeth", "Jennifer", "Maria", "Susan", "Margaret", "Dorothy",
  "Nancy", "Karen", "Betty", "Helen", "Sandra", "Carol", "Ruth", "Sharon", "Virginia", "Martha"
];
const SURNAMES = [
  "Smith", "Johnson", "Williams", "Brown", "Jones", "Miller", "Davis", "Garcia", "Rodriguez", "Wilson",
  "Martinez", "Anderson", "Taylor", "Thomas", "Hernandez", "Moore", "Martin", "Jackson", "Thompson", "White",
  "Kowalski", "Sullivan", "O'Malley", "Cohen", "Moretti", "Schmidt", "Dubois", "Tanaka", "Chen"
];

const PROFESSIONS_MALE = [
  "Longshoreman", "Jazz Musician", "Beat Poet", "Insurance Salesman", "Auto Mechanic", 
  "Korean War Veteran", "Short Order Cook", "Junior Architect", "Taxi Driver", 
  "Newspaper Editor", "Private Investigator", "Night Watchman", "Bartender", "Postal Worker"
];

const PROFESSIONS_FEMALE = [
  "Telephone Operator", "Diner Waitress", "School Teacher", "Nurse", "Seamstress", 
  "Secretary", "Jazz Singer", "Librarian", "Department Store Clerk", "Flight Attendant", 
  "Housewife", "Journalist", "Bookkeeper"
];

const PERSONALITIES = [
  "Anxious, Observant, Mild-mannered",
  "Cynical, Hard-edged, Alcoholic",
  "Dreamy, Artistic, Detached",
  "Paranoid, Jittery, Brilliant",
  "Stoic, Resilient, Quiet",
  "Charming, Manipulative, Lost",
  "Bitter, World-weary, Suspicious",
  "Naive, Hopeful, Easily startled",
  "Stern, Disciplined, Cold"
];

const getRandom = <T,>(arr: T[], seed: number): T => arr[seed % arr.length];

const generateBio = (seed: number): PlayerBio => {
  const isMale = seed % 2 === 0;
  const gender = isMale ? 'Male' : 'Female';
  const age = 21 + (seed % 40);
  
  const firstName = isMale ? getRandom(NAMES_MALE, seed) : getRandom(NAMES_FEMALE, seed);
  const surname = getRandom(SURNAMES, seed * 7);

  const profession = isMale 
    ? getRandom(PROFESSIONS_MALE, seed * 3)
    : getRandom(PROFESSIONS_FEMALE, seed * 3);

  const heightInches = isMale ? 66 + (seed % 9) : 60 + (seed % 9);
  const height = `${Math.floor(heightInches / 12)}'${heightInches % 12}"`;
  
  const baseWeight = isMale ? 140 : 100;
  const heightFactor = (heightInches - 60) * 5;
  const variance = (seed % 40) - 20;
  const weight = `${baseWeight + heightFactor + variance} lbs`;

  // Use the utility to get visual features
  const visualFeatures = generateVisualFeatures(seed, gender);

  return {
    name: `${firstName} ${surname}`,
    age,
    gender,
    profession,
    height,
    weight,
    personality: getRandom(PERSONALITIES, seed * 13),
    visualFeatures
  };
};

export const CharacterSelect: React.FC<CharacterSelectProps> = ({ onSelect }) => {
  const [view, setView] = useState<'MAIN' | 'SUBJECT_SELECT'>('MAIN');
  const [candidates, setCandidates] = useState<PlayerBio[]>([]);

  useEffect(() => {
    if (view === 'SUBJECT_SELECT' && candidates.length === 0) {
      const t = Date.now();
      const newCandidates = [
        generateBio(t),
        generateBio(t + 4523),
        generateBio(t + 9812)
      ];
      setCandidates(newCandidates);
    }
  }, [view, candidates]);

  if (view === 'SUBJECT_SELECT') {
    return (
      <div className="w-full h-screen bg-[#e3dfd3] flex flex-col p-8 relative overflow-hidden">
        <div className="paper-grain absolute inset-0 opacity-40 pointer-events-none" />
        
        {/* Header */}
        <div className="relative z-10 text-center mb-8">
          <button 
            onClick={() => setView('MAIN')} 
            className="absolute left-0 top-0 text-stone-600 hover:text-black font-midcentury uppercase tracking-widest text-xs border-b border-transparent hover:border-black transition-all"
          >
            ← Back
          </button>
          <h2 className="text-3xl font-typewriter font-bold text-stone-900">Subject Selection</h2>
          <p className="font-midcentury text-stone-600 uppercase tracking-widest text-sm mt-2">MKULTRA Subproject 68 // Candidate Profiles</p>
        </div>

        {/* Cards */}
        <div className="relative z-10 flex-1 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto w-full items-center">
          {candidates.map((bio, idx) => (
            <button
              key={idx}
              onClick={() => onSelect('CIVILIAN', bio)}
              className="group h-full max-h-[600px] flex flex-col bg-[#f4f1ea] border-2 border-stone-400 shadow-lg hover:shadow-2xl hover:scale-[1.02] hover:border-red-900 transition-all duration-300 relative overflow-hidden text-left"
            >
              <div className="w-full aspect-square border-b-2 border-stone-300 bg-stone-200 relative overflow-hidden">
                {bio.visualFeatures && (
                  <SVGPortrait features={bio.visualFeatures} className="w-full h-full text-stone-900" />
                )}
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-900 text-white text-xs px-2 py-1 font-midcentury uppercase z-20">
                  Select
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col gap-2 relative">
                <div className="font-typewriter text-xs text-stone-500 uppercase tracking-widest">Case File #{2930 + idx}</div>
                <h3 className="font-midcentury font-bold text-2xl text-stone-900 group-hover:text-red-900 transition-colors">
                  {bio.name}
                </h3>
                
                <div className="mt-4 space-y-2 font-typewriter text-sm text-stone-700">
                  <div className="flex justify-between border-b border-stone-300 pb-1 border-dashed">
                    <span className="opacity-60">Profile:</span>
                    <span className="font-bold">{bio.age}y / {bio.gender === 'Male' ? 'M' : 'F'}</span>
                  </div>
                  <div className="flex justify-between border-b border-stone-300 pb-1 border-dashed">
                    <span className="opacity-60">Occupation:</span>
                    <span className="font-bold">{bio.profession}</span>
                  </div>
                  <div className="flex justify-between border-b border-stone-300 pb-1 border-dashed">
                    <span className="opacity-60">Build:</span>
                    <span>{bio.height}, {bio.weight}</span>
                  </div>
                </div>

                <div className="mt-4 flex-1">
                  <span className="text-xs uppercase font-bold text-stone-400">Psych Profile</span>
                  <p className="font-typewriter text-sm mt-1 leading-relaxed opacity-80 italic">
                    "{bio.personality}"
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // --- MAIN VIEW ---
  return (
    <div className="w-full h-screen bg-stone-900 flex flex-col md:flex-row relative">
      <div className="scanlines pointer-events-none z-20 opacity-20" />
      
      <div className="absolute top-4 left-0 w-full z-30 text-center pointer-events-none">
        <h2 className="text-white/50 font-terminal tracking-[0.5em] text-sm uppercase">Select Your Perspective</h2>
      </div>

      <button 
        onClick={() => setView('SUBJECT_SELECT')}
        className="flex-1 relative group overflow-hidden border-b-2 md:border-b-0 md:border-r-2 border-black transition-all hover:flex-[1.2] focus:flex-[1.2]"
      >
        <div className="absolute inset-0 bg-[#e3dfd3] transition-colors group-hover:bg-[#f4f1ea]" />
        <div className="paper-grain absolute inset-0 opacity-40" />
        
        <div className="relative z-10 h-full flex flex-col items-center justify-center p-8 text-stone-900">
          <div className="w-48 h-48 border-4 border-white shadow-xl bg-[#e8e4dc] mb-6 overflow-hidden grayscale contrast-125 group-hover:scale-105 transition-transform duration-500 relative flex items-center justify-center">
             <svg viewBox="0 0 100 120" className="w-full h-full text-stone-600">
               <g strokeLinecap="round" strokeLinejoin="round" opacity="0.4">
                 <path d="M30,30 Q50,15 70,30 Q85,50 80,80 Q50,110 20,80 Q15,50 30,30" fill="#d4c9b8" stroke="currentColor" strokeWidth="1.5" />
                 <path d="M20,20 Q40,5 60,5 Q80,10 85,45 L82,35 Q75,12 55,8 Q35,8 20,18 Z" fill="currentColor" opacity="0.5" />
                 <text x="50" y="70" textAnchor="middle" fontSize="28" fill="currentColor" fontFamily="serif">?</text>
               </g>
             </svg>
          </div>
          
          <h3 className="text-4xl font-typewriter font-bold mb-2 group-hover:text-red-900 transition-colors">The Subject</h3>
          <p className="font-midcentury uppercase tracking-widest text-sm mb-4">Unwitting &bull; Paranoid &bull; Lost</p>
          <div className="mt-8 text-xs font-bold uppercase tracking-widest bg-stone-800 text-stone-100 px-4 py-2">
            Play Survival Mode
          </div>
        </div>
      </button>

      <button 
        onClick={() => onSelect('OPERATIVE')}
        className="flex-1 relative group overflow-hidden bg-black transition-all hover:flex-[1.2] focus:flex-[1.2]"
      >
        <div className="absolute inset-0 bg-black" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(16,185,129,0.1)_1px,transparent_1px)] bg-[size:20px_20px] opacity-20" />
        
        <div className="relative z-10 h-full flex flex-col items-center justify-center p-8 text-emerald-500">
          <div className="w-48 h-48 border border-emerald-900 shadow-[0_0_20px_rgba(16,185,129,0.2)] bg-black mb-6 overflow-hidden relative group-hover:shadow-[0_0_40px_rgba(16,185,129,0.4)] transition-all duration-500">
             <div className="absolute inset-0 border-t-2 border-emerald-500/50 animate-[scan_2s_linear_infinite]" />
             <div className="w-full h-full flex items-center justify-center font-terminal text-6xl opacity-50">?</div>
          </div>
          
          <h3 className="text-4xl font-terminal font-bold mb-2 group-hover:text-emerald-400 text-transparent bg-clip-text bg-gradient-to-b from-emerald-400 to-emerald-900">The Operative</h3>
          <p className="font-terminal uppercase tracking-widest text-xs mb-4">Control &bull; Surveillance &bull; Power</p>
          <div className="mt-8 text-xs font-bold uppercase tracking-widest border border-emerald-500 text-emerald-500 px-4 py-2 group-hover:bg-emerald-900/30">
            Initialize Surveillance
          </div>
        </div>
      </button>
    </div>
  );
};

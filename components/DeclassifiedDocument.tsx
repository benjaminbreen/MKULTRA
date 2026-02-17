import React, { useMemo } from 'react';
import { Item, Role } from '../types';
import { getEffectiveRedaction } from '../utils/documentDiscovery';

interface DeclassifiedDocumentProps {
  item: Item;
  trippiness: number;
  willpower: number;
  role: Role;
  compact?: boolean;
}

// Deterministic hash for consistent reveal ordering
function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

type Segment = { text: string; isRedacted: boolean; isPartial: boolean; isRevealed?: boolean };

// Extract original text that each [REDACTED] block replaced, by aligning anchor text
function extractOriginalTexts(redactedText: string, fullText: string): string[] {
  const parts = redactedText.split('[REDACTED]');
  const originals: string[] = [];
  let fullPos = 0;

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const partIdx = fullText.indexOf(part, fullPos);
    if (partIdx === -1) {
      while (originals.length < parts.length - 1) originals.push('[DECLASSIFIED]');
      break;
    }
    if (i > 0) {
      originals.push(fullText.slice(fullPos, partIdx));
    }
    fullPos = partIdx + part.length;
  }

  return originals;
}

// Interpolate between redacted and full text based on redaction level
function computeDisplayText(
  fullText: string,
  redactedText: string,
  redactionLevel: number
): { segments: Segment[] } {
  if (redactionLevel <= 0) {
    return { segments: [{ text: fullText, isRedacted: false, isPartial: false }] };
  }
  if (redactionLevel >= 100) {
    return { segments: parseRedactedText(redactedText, 100) };
  }

  return { segments: parseRedactedText(redactedText, redactionLevel, fullText) };
}

function parseRedactedText(
  redactedText: string,
  redactionLevel: number,
  fullText?: string
): Segment[] {
  const segments: Segment[] = [];
  const regex = /\[REDACTED\]/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let redactionIndex = 0;

  const originalTexts = fullText ? extractOriginalTexts(redactedText, fullText) : [];

  while ((match = regex.exec(redactedText)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: redactedText.slice(lastIndex, match.index), isRedacted: false, isPartial: false });
    }

    const hash = simpleHash(`redaction-${redactionIndex}`);
    const threshold = hash % 100;
    const invertedLevel = 100 - redactionLevel;

    if (threshold < invertedLevel) {
      // Revealed — show original text with fully-revealed styling
      const original = originalTexts[redactionIndex] || '[DECLASSIFIED]';
      segments.push({ text: original, isRedacted: false, isPartial: false, isRevealed: true });
    } else if (threshold < invertedLevel + 20) {
      segments.push({ text: '[REDACTED]', isRedacted: true, isPartial: true });
    } else {
      segments.push({ text: '[REDACTED]', isRedacted: true, isPartial: false });
    }

    lastIndex = match.index + match[0].length;
    redactionIndex++;
  }

  if (lastIndex < redactedText.length) {
    segments.push({ text: redactedText.slice(lastIndex), isRedacted: false, isPartial: false });
  }

  return segments;
}

export const DeclassifiedDocument: React.FC<DeclassifiedDocumentProps> = ({
  item,
  trippiness,
  willpower,
  role,
  compact = false,
}) => {
  const effectiveRedaction = useMemo(
    () => getEffectiveRedaction(item.redactionLevel ?? 80, trippiness, willpower, role),
    [item.redactionLevel, trippiness, willpower, role]
  );

  const displayData = useMemo(
    () => computeDisplayText(
      item.documentBody ?? '',
      item.documentRedactedBody ?? '',
      effectiveRedaction
    ),
    [item.documentBody, item.documentRedactedBody, effectiveRedaction]
  );

  const isCiv = role === 'CIVILIAN';
  const tripClass = trippiness > 70 ? 'doc-trip-distort-heavy' : trippiness > 40 ? 'doc-trip-distort' : '';

  const classificationColor = {
    'TOP SECRET': 'text-red-700 border-red-700',
    'SECRET': 'text-red-600 border-red-600',
    'CONFIDENTIAL': 'text-amber-700 border-amber-700',
  }[item.classificationLevel ?? 'CONFIDENTIAL'];

  const redactionStatus = effectiveRedaction >= 70
    ? 'HEAVILY REDACTED'
    : effectiveRedaction >= 30
    ? 'PARTIALLY REDACTED'
    : effectiveRedaction > 0
    ? 'LIGHTLY REDACTED'
    : 'FULLY DECLASSIFIED';

  const framingText = isCiv ? item.civilianFraming : item.operativeFraming;

  return (
    <div className={`relative ${compact ? 'text-xs' : ''}`}>
      {/* Framing narrative (not in compact mode) */}
      {!compact && framingText && (
        <p className={`mb-4 italic opacity-80 text-sm leading-relaxed ${isCiv ? 'font-typewriter' : 'font-terminal'}`}>
          {framingText}
        </p>
      )}

      {/* Document container */}
      <div className={`doc-aged-paper relative overflow-hidden ${compact ? 'p-3' : 'p-5 md:p-8'} ${tripClass}`}>
        {/* Paper grain overlay */}
        <div className="paper-grain" />

        {/* Fold crease */}
        <div className="doc-fold-crease" />

        {/* Coffee stain (not in compact) */}
        {!compact && <div className="doc-coffee-stain" style={{ top: '15%', right: '8%' }} />}

        {/* DECLASSIFIED watermark */}
        <div className="doc-declassified-watermark">DECLASSIFIED</div>

        {/* Classification stamp */}
        <div className={`doc-stamp ${classificationColor} ${compact ? 'text-xs top-2 right-2' : 'text-sm top-4 right-6'}`}>
          {item.classificationLevel}
        </div>

        {/* Document content (z-index above overlays) */}
        <div className="relative z-10">
          {/* Header */}
          <div className={`text-center border-b border-stone-400 ${compact ? 'pb-2 mb-2' : 'pb-3 mb-4'}`}>
            <div className="font-midcentury text-[10px] tracking-[0.3em] uppercase text-stone-500">
              Central Intelligence Agency
            </div>
            <div className="font-midcentury text-[9px] tracking-[0.2em] uppercase text-stone-400 mt-0.5">
              Office of Technical Services
            </div>
          </div>

          {/* Metadata block */}
          <div className={`font-typewriter text-stone-700 ${compact ? 'text-[10px] space-y-0.5 mb-2' : 'text-xs space-y-1 mb-4'}`}>
            <div><span className="font-bold">DATE:</span> {item.documentDate}</div>
            <div><span className="font-bold">FROM:</span> {item.documentFrom}</div>
            <div><span className="font-bold">TO:</span> {item.documentTo}</div>
            <div className="border-b border-stone-300 pb-1">
              <span className="font-bold">SUBJECT:</span> {item.documentSubject}
            </div>
          </div>

          {/* Body text */}
          <div className={`font-typewriter text-stone-800 leading-relaxed whitespace-pre-wrap ${compact ? 'text-[10px]' : 'text-xs md:text-sm'}`}>
            {displayData.segments.map((seg, i) => {
              if (seg.isRevealed) {
                return (
                  <span key={i} className="doc-redaction-bar fully-revealed">
                    {seg.text}
                  </span>
                );
              }
              if (seg.isRedacted) {
                return (
                  <span
                    key={i}
                    className={`doc-redaction-bar ${seg.isPartial ? 'partially-revealed' : ''}`}
                    title={seg.isPartial ? 'Use FOCUS to reveal more...' : undefined}
                  >
                    {seg.text}
                  </span>
                );
              }
              return <span key={i}>{seg.text}</span>;
            })}
          </div>

          {/* Redaction status footer */}
          <div className={`mt-4 pt-3 border-t border-stone-300 flex items-center justify-between ${compact ? 'text-[9px]' : 'text-xs'}`}>
            <span className={`font-midcentury uppercase tracking-widest ${
              effectiveRedaction >= 70 ? 'text-red-800' :
              effectiveRedaction >= 30 ? 'text-amber-700' :
              effectiveRedaction > 0 ? 'text-amber-600' :
              'text-green-700'
            }`}>
              {redactionStatus}
            </span>
            {effectiveRedaction > 0 && isCiv && (
              <span className="text-blue-800 opacity-70 italic">
                Use FOCUS to reveal more...
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

import { GameState, Item, Role } from '../types';
import { DOCUMENTS, DISCOVERY_RULES, buildDocumentItem } from '../data/declassifiedDocuments';

// --- MODULE-LEVEL SEARCH COUNTER ---
// Tracks how many times the player has searched at each location.
// Persisted to localStorage so counters survive page refresh.
const STORAGE_KEY = 'mkultra-search-counts';

function loadSearchCounts(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveSearchCounts(counts: Record<string, number>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(counts));
  } catch { /* ignore quota errors */ }
}

let searchCounts: Record<string, number> = loadSearchCounts();

export function incrementSearchCount(nodeId: string): number {
  searchCounts[nodeId] = (searchCounts[nodeId] || 0) + 1;
  saveSearchCounts(searchCounts);
  return searchCounts[nodeId];
}

export function getSearchCount(nodeId: string): number {
  return searchCounts[nodeId] || 0;
}

export function resetSearchCounts(): void {
  searchCounts = {};
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}

// --- MAIN DISCOVERY FUNCTION ---
// Returns the next eligible document Item, or null if none available

export function checkForDocument(state: GameState): Item | null {
  const nodeId = state.location.nodeId;
  if (!nodeId) return null;

  const currentPhase = state.phase;
  const role = state.role;
  const ownedDocIds = new Set(
    state.inventory.filter(i => i.isDocument && i.documentId).map(i => i.documentId)
  );

  // Increment search count for this location
  const count = incrementSearchCount(nodeId);

  // Find all rules matching current location/phase/role, not already owned
  const eligible = DISCOVERY_RULES
    .filter(rule => {
      if (!rule.nodeIds.includes(nodeId)) return false;
      if (!rule.phases.includes(currentPhase)) return false;
      if (!rule.roles.includes(role)) return false;
      if (ownedDocIds.has(rule.documentId)) return false;
      if (rule.requiresSearchCount && count < rule.requiresSearchCount) return false;
      return true;
    })
    .sort((a, b) => a.priority - b.priority);

  if (eligible.length === 0) return null;

  const bestRule = eligible[0];
  const record = DOCUMENTS[bestRule.documentId];
  if (!record) return null;

  return buildDocumentItem(record, role);
}

// --- PEEK FUNCTION (non-mutating) ---
// Same as checkForDocument but does NOT increment the search counter.
// Used by LocalMap to show document entities without consuming a search.

export function peekForDocument(state: GameState): Item | null {
  const nodeId = state.location.nodeId;
  if (!nodeId) return null;

  const currentPhase = state.phase;
  const role = state.role;
  const ownedDocIds = new Set(
    state.inventory.filter(i => i.isDocument && i.documentId).map(i => i.documentId)
  );

  const count = getSearchCount(nodeId);

  const eligible = DISCOVERY_RULES
    .filter(rule => {
      if (!rule.nodeIds.includes(nodeId)) return false;
      if (!rule.phases.includes(currentPhase)) return false;
      if (!rule.roles.includes(role)) return false;
      if (ownedDocIds.has(rule.documentId)) return false;
      if (rule.requiresSearchCount && count < rule.requiresSearchCount) return false;
      return true;
    })
    .sort((a, b) => a.priority - b.priority);

  if (eligible.length === 0) return null;

  const bestRule = eligible[0];
  const record = DOCUMENTS[bestRule.documentId];
  if (!record) return null;

  return buildDocumentItem(record, role);
}

// --- DISCOVERY NARRATIVE ---
// Returns the role-specific framing text for when a document is found

export function getDiscoveryNarrative(documentId: string, role: Role): string {
  const record = DOCUMENTS[documentId];
  if (!record) return 'You find a document.';
  return role === 'CIVILIAN' ? record.civilianFraming : record.operativeFraming;
}

// --- EFFECTIVE REDACTION LEVEL ---
// Computes how much of the document is actually visible, factoring in role, trippiness, and willpower

export function getEffectiveRedaction(
  baseRedaction: number,
  trippiness: number,
  willpower: number,
  role: Role
): number {
  let effective = baseRedaction;

  // High trippiness makes redactions harder to penetrate (adds visual noise)
  if (role === 'CIVILIAN' && trippiness > 50) {
    effective += Math.floor((trippiness - 50) * 0.3);
  }

  // High willpower helps pierce redactions slightly
  if (willpower > 50) {
    effective -= Math.floor((willpower - 50) * 0.15);
  }

  // Operatives always see through some additional redaction
  if (role === 'OPERATIVE') {
    effective -= 10;
  }

  return Math.max(0, Math.min(100, effective));
}

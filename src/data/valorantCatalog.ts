export type ValorantRole = 'Duelist' | 'Initiator' | 'Controller' | 'Sentinel';

export interface ValorantAgentDef {
  id: string;
  name: string;
  role: ValorantRole;
  ultCost: number;
  accent: string;
  shortTag: string;
  icon: string;
}

export interface ValorantMapDef {
  name: string;
  sites: number;
  location: string;
  calloutTag: string;
  accent: string;
  inActivePool: boolean;
  splash: string;
  minimap: string;
}

export const ROLE_META: Record<ValorantRole, { color: string; bg: string; border: string; abbr: string }> = {
  Duelist: { color: '#ff4655', bg: 'rgba(255, 70, 85, 0.14)', border: 'rgba(255, 70, 85, 0.45)', abbr: 'DUE' },
  Initiator: { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(245, 158, 11, 0.45)', abbr: 'INI' },
  Controller: { color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.14)', border: 'rgba(139, 92, 246, 0.45)', abbr: 'CON' },
  Sentinel: { color: '#00f0ff', bg: 'rgba(0, 240, 255, 0.14)', border: 'rgba(0, 240, 255, 0.45)', abbr: 'SEN' },
};

export const VALORANT_AGENTS: ValorantAgentDef[] = [
  // Duelists
  { id: 'jett', name: 'Jett', role: 'Duelist', ultCost: 8, accent: '#38bdf8', shortTag: 'JTT', icon: 'https://media.valorant-api.com/agents/add6443a-41bd-e414-f6ad-e58d267f4e95/displayicon.png' },
  { id: 'raze', name: 'Raze', role: 'Duelist', ultCost: 8, accent: '#f97316', shortTag: 'RAZ', icon: 'https://media.valorant-api.com/agents/f94c3b30-42be-e959-889c-5aa313dba261/displayicon.png' },
  { id: 'reyna', name: 'Reyna', role: 'Duelist', ultCost: 6, accent: '#d946ef', shortTag: 'REY', icon: 'https://media.valorant-api.com/agents/a3bfb853-43b2-7238-a4f1-ad90e9e46bcc/displayicon.png' },
  { id: 'phoenix', name: 'Phoenix', role: 'Duelist', ultCost: 6, accent: '#fb923c', shortTag: 'PHX', icon: 'https://media.valorant-api.com/agents/eb93336a-449b-9c1b-0a54-a891f7921d69/displayicon.png' },
  { id: 'yoru', name: 'Yoru', role: 'Duelist', ultCost: 7, accent: '#3b82f6', shortTag: 'YOR', icon: 'https://media.valorant-api.com/agents/7f94d92c-4234-0a36-9646-3a87eb8b5c89/displayicon.png' },
  { id: 'neon', name: 'Neon', role: 'Duelist', ultCost: 7, accent: '#22d3ee', shortTag: 'NEO', icon: 'https://media.valorant-api.com/agents/bb2a4828-46eb-8cd1-e765-15848195d751/displayicon.png' },
  { id: 'iso', name: 'Iso', role: 'Duelist', ultCost: 7, accent: '#a855f7', shortTag: 'ISO', icon: 'https://media.valorant-api.com/agents/0e38b510-41a8-5780-5e8f-568b2a4f2d6c/displayicon.png' },
  { id: 'waylay', name: 'Waylay', role: 'Duelist', ultCost: 8, accent: '#f43f5e', shortTag: 'WAY', icon: 'https://media.valorant-api.com/agents/df1cb487-4902-002e-5c17-d28e83e78588/displayicon.png' },

  // Initiators
  { id: 'sova', name: 'Sova', role: 'Initiator', ultCost: 8, accent: '#60a5fa', shortTag: 'SOV', icon: 'https://media.valorant-api.com/agents/320b2a48-4d9b-a075-30f1-1f93a9b638fa/displayicon.png' },
  { id: 'breach', name: 'Breach', role: 'Initiator', ultCost: 9, accent: '#ea580c', shortTag: 'BRC', icon: 'https://media.valorant-api.com/agents/5f8d3a7f-467b-97f3-062c-13acf203c006/displayicon.png' },
  { id: 'skye', name: 'Skye', role: 'Initiator', ultCost: 8, accent: '#34d399', shortTag: 'SKY', icon: 'https://media.valorant-api.com/agents/6f2a04ca-43e0-be17-7f36-b3908627744d/displayicon.png' },
  { id: 'kayo', name: 'KAY/O', role: 'Initiator', ultCost: 8, accent: '#6366f1', shortTag: 'KAY', icon: 'https://media.valorant-api.com/agents/601dbbe7-43ce-be57-2a40-4abd24953621/displayicon.png' },
  { id: 'fade', name: 'Fade', role: 'Initiator', ultCost: 8, accent: '#94a3b8', shortTag: 'FAD', icon: 'https://media.valorant-api.com/agents/dade69b4-4f5a-8528-247b-219e5a1facd6/displayicon.png' },
  { id: 'gekko', name: 'Gekko', role: 'Initiator', ultCost: 8, accent: '#a3e635', shortTag: 'GEK', icon: 'https://media.valorant-api.com/agents/e370fa57-4757-3604-3648-499e1f642d3f/displayicon.png' },
  { id: 'tejo', name: 'Tejo', role: 'Initiator', ultCost: 9, accent: '#fbbf24', shortTag: 'TEJ', icon: 'https://media.valorant-api.com/agents/b444168c-4e35-8076-db47-ef9bf368f384/displayicon.png' },

  // Controllers
  { id: 'omen', name: 'Omen', role: 'Controller', ultCost: 7, accent: '#818cf8', shortTag: 'OMN', icon: 'https://media.valorant-api.com/agents/8e253930-4c05-31dd-1b6c-968525494517/displayicon.png' },
  { id: 'brimstone', name: 'Brimstone', role: 'Controller', ultCost: 8, accent: '#f97316', shortTag: 'BRM', icon: 'https://media.valorant-api.com/agents/9f0d8ba9-4140-b941-57d3-a7ad57c6b417/displayicon.png' },
  { id: 'viper', name: 'Viper', role: 'Controller', ultCost: 9, accent: '#22c55e', shortTag: 'VIP', icon: 'https://media.valorant-api.com/agents/707eab51-4836-f488-046a-cda6bf494859/displayicon.png' },
  { id: 'astra', name: 'Astra', role: 'Controller', ultCost: 7, accent: '#c084fc', shortTag: 'AST', icon: 'https://media.valorant-api.com/agents/41fb69c1-4189-7b37-f117-bcaf1e96f1bf/displayicon.png' },
  { id: 'harbor', name: 'Harbor', role: 'Controller', ultCost: 7, accent: '#06b6d4', shortTag: 'HRB', icon: 'https://media.valorant-api.com/agents/95b78ed7-4637-86d9-7e41-71ba8c293152/displayicon.png' },
  { id: 'clove', name: 'Clove', role: 'Controller', ultCost: 8, accent: '#f472b6', shortTag: 'CLV', icon: 'https://media.valorant-api.com/agents/1dbf2edd-4729-0984-3115-daa5eed44993/displayicon.png' },

  // Sentinels
  { id: 'killjoy', name: 'Killjoy', role: 'Sentinel', ultCost: 9, accent: '#facc15', shortTag: 'KJY', icon: 'https://media.valorant-api.com/agents/1e58de9c-4950-5125-93e9-a0aee9f98746/displayicon.png' },
  { id: 'cypher', name: 'Cypher', role: 'Sentinel', ultCost: 6, accent: '#cbd5e1', shortTag: 'CYP', icon: 'https://media.valorant-api.com/agents/117ed9e3-49f3-6512-3ccf-0cada7e3823b/displayicon.png' },
  { id: 'sage', name: 'Sage', role: 'Sentinel', ultCost: 8, accent: '#2dd4bf', shortTag: 'SAG', icon: 'https://media.valorant-api.com/agents/569fdd95-4d10-43ab-ca70-79becc718b46/displayicon.png' },
  { id: 'chamber', name: 'Chamber', role: 'Sentinel', ultCost: 8, accent: '#fbbf24', shortTag: 'CHM', icon: 'https://media.valorant-api.com/agents/22697a3d-45bf-8dd7-4fec-84a9e28c69d7/displayicon.png' },
  { id: 'deadlock', name: 'Deadlock', role: 'Sentinel', ultCost: 7, accent: '#94a3b8', shortTag: 'DLK', icon: 'https://media.valorant-api.com/agents/cc8b64c8-4b25-4ff9-6e7f-37b4da43d235/displayicon.png' },
  { id: 'vyse', name: 'Vyse', role: 'Sentinel', ultCost: 8, accent: '#c084fc', shortTag: 'VYS', icon: 'https://media.valorant-api.com/agents/efba5359-4016-a1e5-7626-b1ae76895940/displayicon.png' },
];

export const VALORANT_MAPS: ValorantMapDef[] = [
  {
    name: 'Ascent',
    sites: 2,
    location: 'Venice, Italy',
    calloutTag: 'A/B Sites · Mid Courtyard & Doors',
    accent: '#38bdf8',
    inActivePool: true,
    splash: 'https://media.valorant-api.com/maps/7eaecc1b-4337-bbf6-6ab9-04b8f06b3319/splash.png',
    minimap: 'https://media.valorant-api.com/maps/7eaecc1b-4337-bbf6-6ab9-04b8f06b3319/displayicon.png',
  },
  {
    name: 'Bind',
    sites: 2,
    location: 'Rabat, Morocco',
    calloutTag: 'A/B Sites · One-Way Teleporters',
    accent: '#f59e0b',
    inActivePool: true,
    splash: 'https://media.valorant-api.com/maps/2c9d57ec-4431-9c5e-2939-8f9ef6dd5cba/splash.png',
    minimap: 'https://media.valorant-api.com/maps/2c9d57ec-4431-9c5e-2939-8f9ef6dd5cba/displayicon.png',
  },
  {
    name: 'Haven',
    sites: 3,
    location: 'Thimphu, Bhutan',
    calloutTag: 'A/B/C 3-Site · Garage Control',
    accent: '#10b981',
    inActivePool: true,
    splash: 'https://media.valorant-api.com/maps/2bee0dc9-4ffe-519b-1cbd-7fbe763a6047/splash.png',
    minimap: 'https://media.valorant-api.com/maps/2bee0dc9-4ffe-519b-1cbd-7fbe763a6047/displayicon.png',
  },
  {
    name: 'Lotus',
    sites: 3,
    location: 'Western Ghats, India',
    calloutTag: 'A/B/C 3-Site · Rotating Stone Doors',
    accent: '#ec4899',
    inActivePool: true,
    splash: 'https://media.valorant-api.com/maps/2fe4ed3a-450a-948b-6d6b-e89a78e680a9/splash.png',
    minimap: 'https://media.valorant-api.com/maps/2fe4ed3a-450a-948b-6d6b-e89a78e680a9/displayicon.png',
  },
  {
    name: 'Split',
    sites: 2,
    location: 'Tokyo, Japan',
    calloutTag: 'A/B Sites · Vertical Ropes & Vents',
    accent: '#ef4444',
    inActivePool: true,
    splash: 'https://media.valorant-api.com/maps/d960549e-485c-e861-8d71-aa9d1aed12a2/splash.png',
    minimap: 'https://media.valorant-api.com/maps/d960549e-485c-e861-8d71-aa9d1aed12a2/displayicon.png',
  },
  {
    name: 'Sunset',
    sites: 2,
    location: 'Los Angeles, USA',
    calloutTag: 'A/B Sites · Mid Top & Market',
    accent: '#fb923c',
    inActivePool: true,
    splash: 'https://media.valorant-api.com/maps/92584fbe-486a-b1b2-9faa-39b0f486b498/splash.png',
    minimap: 'https://media.valorant-api.com/maps/92584fbe-486a-b1b2-9faa-39b0f486b498/displayicon.png',
  },
  {
    name: 'Abyss',
    sites: 2,
    location: 'Jan Mayen, Norway',
    calloutTag: 'A/B Sites · Death Drops & Bridges',
    accent: '#818cf8',
    inActivePool: true,
    splash: 'https://media.valorant-api.com/maps/224b0a95-48b9-f703-1bd8-67aca101a61f/splash.png',
    minimap: 'https://media.valorant-api.com/maps/224b0a95-48b9-f703-1bd8-67aca101a61f/displayicon.png',
  },
  {
    name: 'Pearl',
    sites: 2,
    location: 'Lisbon, Portugal',
    calloutTag: 'A/B Sites · Long A Art & Mid Plaza',
    accent: '#06b6d4',
    inActivePool: true,
    splash: 'https://media.valorant-api.com/maps/fd267378-4d1d-484f-ff52-77821ed10dc2/splash.png',
    minimap: 'https://media.valorant-api.com/maps/fd267378-4d1d-484f-ff52-77821ed10dc2/displayicon.png',
  },
  {
    name: 'Icebox',
    sites: 2,
    location: 'Bennett Island, Russia',
    calloutTag: 'A/B Sites · Ziplines & Verticality',
    accent: '#67e8f9',
    inActivePool: false,
    splash: 'https://media.valorant-api.com/maps/e2ad5c54-4114-a870-9641-8ea21279579a/splash.png',
    minimap: 'https://media.valorant-api.com/maps/e2ad5c54-4114-a870-9641-8ea21279579a/displayicon.png',
  },
  {
    name: 'Breeze',
    sites: 2,
    location: 'Bermuda Triangle',
    calloutTag: 'A/B Sites · Open Island & Long Angles',
    accent: '#2dd4bf',
    inActivePool: false,
    splash: 'https://media.valorant-api.com/maps/2fb9a4fd-47b8-4e7d-a969-74b4046ebd53/splash.png',
    minimap: 'https://media.valorant-api.com/maps/2fb9a4fd-47b8-4e7d-a969-74b4046ebd53/displayicon.png',
  },
  {
    name: 'Fracture',
    sites: 2,
    location: 'Santa Fe, USA',
    calloutTag: 'A/B Sites · H-Shape Dual Spawn Pincer',
    accent: '#facc15',
    inActivePool: false,
    splash: 'https://media.valorant-api.com/maps/b529448b-4d60-346e-e89e-00a4c527a405/splash.png',
    minimap: 'https://media.valorant-api.com/maps/b529448b-4d60-346e-e89e-00a4c527a405/displayicon.png',
  },
  {
    name: 'Corrode',
    sites: 2,
    location: 'Mont-Saint-Michel, France',
    calloutTag: 'A/B Sites · Salt Citadel & Lanes',
    accent: '#a78bfa',
    inActivePool: false,
    splash: 'https://media.valorant-api.com/maps/1c18ab1f-420d-0d8b-71d0-77ad3c439115/splash.png',
    minimap: 'https://media.valorant-api.com/maps/1c18ab1f-420d-0d8b-71d0-77ad3c439115/displayicon.png',
  },
];

export const VALORANT_WEAPONS = [
  'Vandal',
  'Phantom',
  'Operator',
  'Bulldog',
  'Guardian',
  'Spectre',
  'Marshal',
  'Sheriff',
  'Ghost',
  'Classic',
  'Odin',
  'Judge',
];

export const VALORANT_SERVERS = [
  'APAC // Mumbai (IN-1)',
  'APAC // Singapore (SG-1)',
  'APAC // Tokyo (JP-1)',
  'APAC // Hong Kong (HK-1)',
  'EMEA // Frankfurt (DE-1)',
  'EMEA // London (UK-1)',
  'NA // Ashburn (US-E)',
  'NA // Oregon (US-W)',
  'LAN // Stage Local Server',
];

export function getAgentDef(agentName?: string): ValorantAgentDef | undefined {
  if (!agentName) return undefined;
  const clean = agentName.trim().toLowerCase();
  return VALORANT_AGENTS.find(
    (a) => a.name.toLowerCase() === clean || a.id === clean
  );
}

export function getMapDef(mapName?: string): ValorantMapDef {
  const clean = (mapName || 'Ascent').trim().toLowerCase();
  return (
    VALORANT_MAPS.find((m) => m.name.toLowerCase() === clean) || {
      name: mapName || 'Ascent',
      sites: 2,
      location: 'VCT Arena',
      calloutTag: 'Competitive Map',
      accent: '#ff4655',
      inActivePool: true,
      splash: 'https://media.valorant-api.com/maps/7eaecc1b-4337-bbf6-6ab9-04b8f06b3319/splash.png',
      minimap: 'https://media.valorant-api.com/maps/7eaecc1b-4337-bbf6-6ab9-04b8f06b3319/displayicon.png',
    }
  );
}

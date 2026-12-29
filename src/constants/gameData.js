export const XP_LEVEL_TABLE = [
  { level: 1, xp: 0, profBonus: 2 },
  { level: 2, xp: 300, profBonus: 2 },
  { level: 3, xp: 900, profBonus: 2 },
  { level: 4, xp: 2700, profBonus: 2 },
  { level: 5, xp: 6500, profBonus: 3 },
  { level: 6, xp: 14000, profBonus: 3 },
  { level: 7, xp: 23000, profBonus: 3 },
  { level: 8, xp: 34000, profBonus: 3 },
  { level: 9, xp: 48000, profBonus: 4 },
  { level: 10, xp: 64000, profBonus: 4 },
  { level: 11, xp: 85000, profBonus: 4 },
  { level: 12, xp: 100000, profBonus: 4 },
  { level: 13, xp: 120000, profBonus: 5 },
  { level: 14, xp: 140000, profBonus: 5 },
  { level: 15, xp: 165000, profBonus: 5 },
  { level: 16, xp: 195000, profBonus: 5 },
  { level: 17, xp: 225000, profBonus: 6 },
  { level: 18, xp: 265000, profBonus: 6 },
  { level: 19, xp: 305000, profBonus: 6 },
  { level: 20, xp: 355000, profBonus: 6 }
];

export const XP_BUDGET_5E = {
  1: { low: 50, moderate: 75, high: 100 },
  2: { low: 100, moderate: 150, high: 200 },
  3: { low: 150, moderate: 225, high: 400 },
  4: { low: 250, moderate: 375, high: 500 },
  5: { low: 500, moderate: 750, high: 1100 },
  6: { low: 600, moderate: 900, high: 1400 },
  7: { low: 750, moderate: 1100, high: 1700 },
  8: { low: 900, moderate: 1400, high: 2100 },
  9: { low: 1100, moderate: 1600, high: 2400 },
  10: { low: 1200, moderate: 1900, high: 2800 },
  11: { low: 1600, moderate: 2400, high: 3600 },
  12: { low: 2000, moderate: 3000, high: 4500 },
  13: { low: 2200, moderate: 3400, high: 5100 },
  14: { low: 2500, moderate: 3800, high: 5700 },
  15: { low: 2800, moderate: 4300, high: 6400 },
  16: { low: 3200, moderate: 4800, high: 7200 },
  17: { low: 3900, moderate: 5900, high: 8800 },
  18: { low: 4200, moderate: 6300, high: 9500 },
  19: { low: 4900, moderate: 7300, high: 10900 },
  20: { low: 5700, moderate: 8500, high: 12700 }
};

export const CR_TO_XP = {
    "0": 10, "1/8": 25, "1/4": 50, "1/2": 100, "1": 200, "2": 450, "3": 700, "4": 1100,
    "5": 1800, "6": 2300, "7": 2900, "8": 3900, "9": 5000, "10": 5900, "11": 7200, 
    "12": 8400, "13": 10000, "14": 11500, "15": 13000, "16": 15000, "17": 18000, 
    "18": 20000, "19": 22000, "20": 25000, "21": 33000, "22": 41000, "23": 50000, 
    "24": 62000, "25": 75000, "26": 90000, "27": 105000, "28": 120000, "29": 135000, "30": 155000
};

export const CONDITIONS = [
    { id: 'blinded', label: 'Blinded/Cego', color: 'bg-slate-700' },
    { id: 'charmed', label: 'Charmed/Enfeitiçado', color: 'bg-pink-600' },
    { id: 'concentration', label: 'Concentration/Concentração', color: 'bg-indigo-600' },
    { id: 'deafened', label: 'Deafened/Surdo', color: 'bg-stone-500' },
    { id: 'exhaustion', label: 'Exhaustion/Exaustão', color: 'bg-zinc-600' },
    { id: 'frightened', label: 'Frightened/Amedrontado', color: 'bg-purple-600' },
    { id: 'grappled', label: 'Grappled/Agarrado', color: 'bg-orange-500' },
    { id: 'incapacitated', label: 'Incapacitated/Incapacitado', color: 'bg-rose-700' },
    { id: 'invisible', label: 'Invisible/Invisível', color: 'bg-cyan-600' },
    { id: 'paralyzed', label: 'Paralyzed/Paralisado', color: 'bg-teal-600' },
    { id: 'petrified', label: 'Petrified/Petrificado', color: 'bg-stone-700' },
    { id: 'poisoned', label: 'Poisoned/Envenenado', color: 'bg-green-600' },
    { id: 'prone', label: 'Prone/Caído', color: 'bg-amber-700' },
    { id: 'restrained', label: 'Restrained/Impedido', color: 'bg-orange-600' },
    { id: 'stunned', label: 'Stunned/Atordoado', color: 'bg-yellow-500' },
    { id: 'unconscious', label: 'Unconscious/Inconsciente', color: 'bg-gray-800' }
];

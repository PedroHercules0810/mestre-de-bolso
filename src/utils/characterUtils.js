// ============================================================================
// MESTRE DE BOLSO — Motor de Criação e Evolução de Fichas (D&D 5.5e / 2024)
// Suporta: PJs, DMPCs e NPCs • Rolagem 4d6-drop-lowest, Array Padrão e Manual
// Raças e Classes Oficiais + Homebrew • Level-Up completo (Níveis 1 a 20)
// ============================================================================

export const ABILITIES = [
    { key: 'str', pt: 'Força', en: 'Strength', shortPt: 'FOR', shortEn: 'STR' },
    { key: 'dex', pt: 'Destreza', en: 'Dexterity', shortPt: 'DES', shortEn: 'DEX' },
    { key: 'con', pt: 'Constituição', en: 'Constitution', shortPt: 'CON', shortEn: 'CON' },
    { key: 'int', pt: 'Inteligência', en: 'Intelligence', shortPt: 'INT', shortEn: 'INT' },
    { key: 'wis', pt: 'Sabedoria', en: 'Wisdom', shortPt: 'SAB', shortEn: 'WIS' },
    { key: 'cha', pt: 'Carisma', en: 'Charisma', shortPt: 'CAR', shortEn: 'CHA' }
];

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export const CHARACTER_ROLES = [
    { id: 'pc', pt: 'Personagem (PJ)', en: 'Player Character (PC)' },
    { id: 'dmpc', pt: 'DMPC (Mestre)', en: 'DMPC (DM Character)' },
    { id: 'npc', pt: 'NPC Aliado', en: 'Allied NPC' },
    { id: 'villain', pt: 'Vilão / Rival', en: 'Villain / Rival' }
];

export const ALIGNMENTS_LIST = [
    { id: 'Lawful Good', pt: 'Leal e Bom', en: 'Lawful Good' },
    { id: 'Neutral Good', pt: 'Neutro e Bom', en: 'Neutral Good' },
    { id: 'Chaotic Good', pt: 'Caótico e Bom', en: 'Chaotic Good' },
    { id: 'Lawful Neutral', pt: 'Leal e Neutro', en: 'Lawful Neutral' },
    { id: 'Neutral', pt: 'Neutro', en: 'Neutral' },
    { id: 'Chaotic Neutral', pt: 'Caótico e Neutro', en: 'Chaotic Neutral' },
    { id: 'Lawful Evil', pt: 'Leal e Mau', en: 'Lawful Evil' },
    { id: 'Neutral Evil', pt: 'Neutro e Mau', en: 'Neutral Evil' },
    { id: 'Chaotic Evil', pt: 'Caótico e Mau', en: 'Chaotic Evil' },
    { id: 'Unaligned', pt: 'Imparcial', en: 'Unaligned' }
];

export const BACKGROUNDS_DATA = [
    { id: 'acolyte', pt: 'Acólito', en: 'Acolyte', abilities: ['int', 'wis', 'cha'], skills: ['insight', 'religion'], featPt: 'Iniciado em Magia (Clérigo)', featEn: 'Magic Initiate (Cleric)' },
    { id: 'artisan', pt: 'Artesão', en: 'Artisan', abilities: ['str', 'dex', 'int'], skills: ['investigation', 'persuasion'], featPt: 'Artesão (Crafter)', featEn: 'Crafter' },
    { id: 'charlatan', pt: 'Charlatão', en: 'Charlatan', abilities: ['dex', 'con', 'cha'], skills: ['deception', 'sleight_of_hand'], featPt: 'Habilidoso (Skilled)', featEn: 'Skilled' },
    { id: 'criminal', pt: 'Criminoso', en: 'Criminal', abilities: ['dex', 'con', 'int'], skills: ['sleight_of_hand', 'stealth'], featPt: 'Alerta (Alert)', featEn: 'Alert' },
    { id: 'entertainer', pt: 'Artista', en: 'Entertainer', abilities: ['str', 'dex', 'cha'], skills: ['acrobatics', 'performance'], featPt: 'Músico (Musician)', featEn: 'Musician' },
    { id: 'farmer', pt: 'Fazendeiro', en: 'Farmer', abilities: ['str', 'con', 'wis'], skills: ['animal_handling', 'nature'], featPt: 'Vigoroso (Tough)', featEn: 'Tough' },
    { id: 'guard', pt: 'Guarda', en: 'Guard', abilities: ['str', 'int', 'wis'], skills: ['athletics', 'perception'], featPt: 'Alerta (Alert)', featEn: 'Alert' },
    { id: 'guide', pt: 'Guia', en: 'Guide', abilities: ['dex', 'con', 'wis'], skills: ['stealth', 'survival'], featPt: 'Iniciado em Magia (Druida)', featEn: 'Magic Initiate (Druid)' },
    { id: 'hermit', pt: 'Eremita', en: 'Hermit', abilities: ['con', 'wis', 'cha'], skills: ['medicine', 'religion'], featPt: 'Curandeiro (Healer)', featEn: 'Healer' },
    { id: 'merchant', pt: 'Mercador', en: 'Merchant', abilities: ['con', 'int', 'cha'], skills: ['animal_handling', 'persuasion'], featPt: 'Sortudo (Lucky)', featEn: 'Lucky' },
    { id: 'noble', pt: 'Nobre', en: 'Noble', abilities: ['str', 'int', 'cha'], skills: ['history', 'persuasion'], featPt: 'Habilidoso (Skilled)', featEn: 'Skilled' },
    { id: 'sage', pt: 'Sábio', en: 'Sage', abilities: ['con', 'int', 'wis'], skills: ['arcana', 'history'], featPt: 'Iniciado em Magia (Mago)', featEn: 'Magic Initiate (Wizard)' },
    { id: 'sailor', pt: 'Marinheiro', en: 'Sailor', abilities: ['str', 'dex', 'wis'], skills: ['acrobatics', 'perception'], featPt: 'Brigão de Taverna (Tavern Brawler)', featEn: 'Tavern Brawler' },
    { id: 'scribe', pt: 'Escriba', en: 'Scribe', abilities: ['dex', 'int', 'wis'], skills: ['investigation', 'perception'], featPt: 'Habilidoso (Skilled)', featEn: 'Skilled' },
    { id: 'soldier', pt: 'Soldado', en: 'Soldier', abilities: ['str', 'dex', 'con'], skills: ['athletics', 'intimidation'], featPt: 'Atacante Selvagem (Savage Attacker)', featEn: 'Savage Attacker' },
    { id: 'wayfarer', pt: 'Viajante', en: 'Wayfarer', abilities: ['dex', 'wis', 'cha'], skills: ['insight', 'stealth'], featPt: 'Sortudo (Lucky)', featEn: 'Lucky' }
];

export const SKILLS_LIST = [
    { key: 'acrobatics', ability: 'dex', pt: 'Acrobacia', en: 'Acrobatics' },
    { key: 'animal_handling', ability: 'wis', pt: 'Adestrar Animais', en: 'Animal Handling' },
    { key: 'arcana', ability: 'int', pt: 'Arcanismo', en: 'Arcana' },
    { key: 'athletics', ability: 'str', pt: 'Atletismo', en: 'Athletics' },
    { key: 'deception', ability: 'cha', pt: 'Enganação', en: 'Deception' },
    { key: 'history', ability: 'int', pt: 'História', en: 'History' },
    { key: 'insight', ability: 'wis', pt: 'Intuição', en: 'Insight' },
    { key: 'intimidation', ability: 'cha', pt: 'Intimidação', en: 'Intimidation' },
    { key: 'investigation', ability: 'int', pt: 'Investigação', en: 'Investigation' },
    { key: 'medicine', ability: 'wis', pt: 'Medicina', en: 'Medicine' },
    { key: 'nature', ability: 'int', pt: 'Natureza', en: 'Nature' },
    { key: 'perception', ability: 'wis', pt: 'Percepção', en: 'Perception' },
    { key: 'performance', ability: 'cha', pt: 'Atuação', en: 'Performance' },
    { key: 'persuasion', ability: 'cha', pt: 'Persuasão', en: 'Persuasion' },
    { key: 'religion', ability: 'int', pt: 'Religião', en: 'Religion' },
    { key: 'sleight_of_hand', ability: 'dex', pt: 'Prestidigitação', en: 'Sleight of Hand' },
    { key: 'stealth', ability: 'dex', pt: 'Furtividade', en: 'Stealth' },
    { key: 'survival', ability: 'wis', pt: 'Sobrevivência', en: 'Survival' }
];

const ALL_SKILL_KEYS = SKILLS_LIST.map(s => s.key);

export const CLASS_SKILL_RULES = {
    barbarian: { count: 2, allowed: ['animal_handling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'] },
    bard: { count: 3, allowed: ALL_SKILL_KEYS },
    cleric: { count: 2, allowed: ['history', 'insight', 'medicine', 'persuasion', 'religion'] },
    druid: { count: 2, allowed: ['arcana', 'animal_handling', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'] },
    fighter: { count: 2, allowed: ['acrobatics', 'animal_handling', 'athletics', 'history', 'insight', 'intimidation', 'persuasion', 'perception', 'survival'] },
    monk: { count: 2, allowed: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'] },
    paladin: { count: 2, allowed: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'] },
    ranger: { count: 3, allowed: ['animal_handling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'] },
    rogue: { count: 4, allowed: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'persuasion', 'sleight_of_hand', 'stealth'] },
    sorcerer: { count: 2, allowed: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'] },
    warlock: { count: 2, allowed: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'] },
    wizard: { count: 2, allowed: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'nature', 'religion'] }
};

const normalizePlain = (text) =>
    String(text || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

/**
 * Retorna as perícias fixas concedidas pelo Antecedente escolhido.
 */
export const getBackgroundSkills = (backgroundId) => {
    const bg = BACKGROUNDS_DATA.find(b => b.id === backgroundId);
    return bg ? [...bg.skills] : [];
};

/**
 * Retorna { count, allowed } para as escolhas de perícia de uma classe (Oficial ou Homebrew).
 */
export const getClassSkillRules = (classObj) => {
    if (!classObj) {
        return { count: 2, allowed: ALL_SKILL_KEYS };
    }
    if (CLASS_SKILL_RULES[classObj.id]) {
        return {
            count: CLASS_SKILL_RULES[classObj.id].count,
            allowed: [...CLASS_SKILL_RULES[classObj.id].allowed]
        };
    }

    // Parser dinâmico para Classes Homebrew a partir de core.skills
    const raw = `${getLocalizedText(classObj.core?.skills, 'pt')} ${getLocalizedText(classObj.core?.skills, 'en')}`;
    const norm = normalizePlain(raw);

    const numMatch = norm.match(/\b(\d+)\b/);
    const count = numMatch ? Math.max(1, Math.min(8, parseInt(numMatch[1], 10))) : 2;

    if (norm.includes('qualquer') || norm.includes('quaisquer') || norm.includes('any ')) {
        return { count, allowed: [...ALL_SKILL_KEYS] };
    }

    const matched = SKILLS_LIST
        .filter(sk => norm.includes(normalizePlain(sk.pt)) || norm.includes(normalizePlain(sk.en)))
        .map(sk => sk.key);

    return {
        count,
        allowed: matched.length > 0 ? matched : [...ALL_SKILL_KEYS]
    };
};

export const HIT_DIE_INFO = {
    d6: { sides: 6, avg: 4 },
    d8: { sides: 8, avg: 5 },
    d10: { sides: 10, avg: 6 },
    d12: { sides: 12, avg: 7 }
};

export const ASI_LEVELS = [4, 8, 12, 16, 19];

export const getLocalizedText = (val, lang = 'pt') => {
    if (!val) return '';
    if (typeof val === 'string') return val;
    return val[lang] || val.pt || val.en || '';
};

export const getAbilityModifier = (score) => {
    const num = parseInt(score, 10);
    if (Number.isNaN(num)) return 0;
    return Math.floor((num - 10) / 2);
};

export const formatSignedMod = (val) => {
    const n = parseInt(val, 10) || 0;
    return n >= 0 ? `+${n}` : `${n}`;
};

export const getProficiencyBonus = (level) => {
    const safeLvl = Math.max(1, Math.min(20, parseInt(level, 10) || 1));
    return Math.floor((safeLvl - 1) / 4) + 2;
};

/**
 * Rola 4d6 e descarta o menor valor (regra clássica D&D 5e / 5.5e).
 */
export const roll4d6DropLowest = (rng = Math.random) => {
    const rolls = [];
    for (let i = 0; i < 4; i++) {
        rolls.push(Math.floor(rng() * 6) + 1);
    }
    const sorted = [...rolls].sort((a, b) => b - a);
    const kept = sorted.slice(0, 3);
    const dropped = sorted[3];
    const total = kept.reduce((sum, n) => sum + n, 0);
    return { rolls, kept, dropped, total };
};

/**
 * Rola um conjunto completo de 6 atributos (4d6 descarta o menor).
 */
export const rollAbilityScoreSet = (rng = Math.random) => {
    const set = [];
    for (let i = 0; i < 6; i++) {
        set.push({ id: `roll-${i}`, ...roll4d6DropLowest(rng) });
    }
    return set.sort((a, b) => b.total - a.total);
};

/**
 * Extrai as chaves de salvaguardas proficientes a partir do campo core.savingThrows de uma classe.
 */
export const parseClassSavingThrows = (classObj) => {
    if (!classObj?.core?.savingThrows) return [];
    const text = `${getLocalizedText(classObj.core.savingThrows, 'pt')} ${getLocalizedText(classObj.core.savingThrows, 'en')}`.toLowerCase();
    const result = [];
    if (text.includes('força') || text.includes('strength')) result.push('str');
    if (text.includes('destreza') || text.includes('dexterity')) result.push('dex');
    if (text.includes('constituição') || text.includes('constitution')) result.push('con');
    if (text.includes('inteligência') || text.includes('intelligence')) result.push('int');
    if (text.includes('sabedoria') || text.includes('wisdom')) result.push('wis');
    if (text.includes('carisma') || text.includes('charisma')) result.push('cha');
    return result;
};

/**
 * Calcula atributos finais (base + bônus de origem + ASI/evoluções).
 */
export const getFinalAbilityScores = (baseAbilities = {}, originBonuses = {}, levelUpBonuses = {}) => {
    const safeBase = baseAbilities && typeof baseAbilities === 'object' ? baseAbilities : {};
    const safeOrig = originBonuses && typeof originBonuses === 'object' ? originBonuses : {};
    const safeLvl = levelUpBonuses && typeof levelUpBonuses === 'object' ? levelUpBonuses : {};
    const totals = {};
    for (const ab of ABILITIES) {
        const base = Math.max(1, Math.min(30, parseInt(safeBase[ab.key], 10) || 10));
        const orig = parseInt(safeOrig[ab.key], 10) || 0;
        const lvl = parseInt(safeLvl[ab.key], 10) || 0;
        totals[ab.key] = Math.max(1, Math.min(30, base + orig + lvl));
    }
    return totals;
};

/**
 * Calcula o PV Máximo de um personagem no nível atual.
 * Suporta: Dado de Vida (d6-d12), Mod. CON, Tenacidade Anã (+1/nível), Talento Vigoroso (+2/nível) e rolagens de level-up salvas.
 */
export const calculateCharacterMaxHp = ({
    hitDie = 'd8',
    level = 1,
    conScore = 10,
    raceId = '',
    hasToughFeat = false,
    hpRollsByLevel = {}
} = {}) => {
    const info = HIT_DIE_INFO[hitDie] || HIT_DIE_INFO.d8;
    const safeLvl = Math.max(1, Math.min(20, parseInt(level, 10) || 1));
    const conMod = getAbilityModifier(conScore);
    const dwarfBonusPerLevel = raceId === 'dwarf' ? 1 : 0;
    const toughBonusPerLevel = hasToughFeat ? 2 : 0;

    // Nível 1: máximo do dado + CON (mínimo 1)
    let totalHp = Math.max(1, info.sides + conMod) + dwarfBonusPerLevel + toughBonusPerLevel;

    // Níveis 2 até safeLvl
    for (let lvl = 2; lvl <= safeLvl; lvl++) {
        const savedRoll = parseInt(hpRollsByLevel?.[lvl], 10);
        const baseGain = !Number.isNaN(savedRoll) && savedRoll > 0 ? savedRoll : info.avg;
        totalHp += Math.max(1, baseGain + conMod) + dwarfBonusPerLevel + toughBonusPerLevel;
    }

    return Math.max(1, totalHp);
};

/**
 * Calcula a Classe de Armadura sugerida (10 + DES ou Defesa sem Armadura de Bárbaro/Monge).
 */
export const calculateSuggestedAC = ({
    classId = '',
    dexScore = 10,
    conScore = 10,
    wisScore = 10,
    hasShield = false
} = {}) => {
    const dexMod = getAbilityModifier(dexScore);
    const conMod = getAbilityModifier(conScore);
    const wisMod = getAbilityModifier(wisScore);

    let ac = 10 + dexMod;
    if (classId === 'barbarian') {
        ac = Math.max(ac, 10 + dexMod + conMod);
    } else if (classId === 'monk' && !hasShield) {
        ac = Math.max(ac, 10 + dexMod + wisMod);
    }
    if (hasShield) {
        ac += 2;
    }
    return ac;
};

/**
 * Extrai espaços de magia estruturados (ex: { 1: 4, 2: 3, 3: 2 }) a partir da coluna de slots da classe.
 */
export const getSpellSlotsForClassLevel = (classObj, level) => {
    if (!classObj?.levels) return {};
    const safeLvl = Math.max(1, Math.min(20, parseInt(level, 10) || 1));
    const row = classObj.levels.find(l => l.level === safeLvl);
    if (!row?.extra) return {};

    const rawSlots = row.extra.slots || row.extra._auto_slots || row.extra.pactSlots || '';
    if (!rawSlots || rawSlots === '—') return {};

    // Caso Magia de Pacto (ex: "2 (3º)" -> { pact: { count: 2, level: 3 } })
    const pactMatch = String(rawSlots).match(/^(\d+)\s*\((\d+)º?\)$/);
    if (pactMatch) {
        return {
            [`pact_${pactMatch[2]}`]: parseInt(pactMatch[1], 10)
        };
    }

    // Caso slots padrão (ex: "1º:4 · 2º:3 · 3º:2")
    const slots = {};
    const regex = /(\d+)º?\s*:\s*(\d+)/g;
    let match;
    while ((match = regex.exec(String(rawSlots))) !== null) {
        const circle = parseInt(match[1], 10);
        const count = parseInt(match[2], 10);
        if (circle >= 1 && circle <= 9 && count > 0) {
            slots[circle] = count;
        }
    }
    return slots;
};

/**
 * Retorna todas as características de classe desbloqueadas até o nível atual.
 */
export const getUnlockedClassFeatures = (classObj, level) => {
    if (!classObj?.levels) return [];
    const safeLvl = Math.max(1, Math.min(20, parseInt(level, 10) || 1));
    const list = [];
    for (const lvlObj of classObj.levels) {
        if (lvlObj.level <= safeLvl && Array.isArray(lvlObj.features)) {
            for (const feat of lvlObj.features) {
                if (feat && (getLocalizedText(feat.name, 'pt') !== '—')) {
                    list.push({
                        level: lvlObj.level,
                        name: feat.name,
                        desc: feat.desc
                    });
                }
            }
        }
    }
    return list;
};

/**
 * Retorna os traços raciais desbloqueados até o nível atual.
 */
export const getUnlockedRaceTraits = (raceObj, level) => {
    if (!raceObj?.traits) return [];
    const safeLvl = Math.max(1, Math.min(20, parseInt(level, 10) || 1));
    return raceObj.traits.filter(tr => (parseInt(tr.level, 10) || 1) <= safeLvl);
};

/**
 * Une listas de dados oficiais + compêndio homebrew + rascunhos homebrew sem duplicatas de ID.
 */
export const mergeUniqueById = (...lists) => {
    const seen = new Set();
    const merged = [];
    for (const list of lists) {
        if (!Array.isArray(list)) continue;
        for (const item of list) {
            if (!item) continue;
            const key = item.id || item.slug;
            if (!key || seen.has(key)) continue;
            seen.add(key);
            merged.push(item);
        }
    }
    return merged;
};

/**
 * Constrói o objeto completo de uma Ficha de Personagem / DMPC / NPC pronta para persistência.
 */
export const buildCharacterSheet = ({
    id = null,
    name,
    role = 'pc',
    level = 1,
    alignment = 'Neutral Good',
    backgroundId = 'soldier',
    customBackground = '',
    notes = '',
    raceObj,
    lineageName = '',
    classObj,
    subclassName = '',
    abilityMethod = 'standard',
    baseAbilities = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    originBonuses = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    levelUpBonuses = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    skillProficiencies = [],
    savingThrowProficiencies = null,
    ac = null,
    hasShield = false,
    hasToughFeat = false,
    hpRollsByLevel = {},
    equipment = [],
    spells = [],
    feats = [],
    levelHistory = []
} = {}) => {
    const safeLvl = Math.max(1, Math.min(20, parseInt(level, 10) || 1));
    const finalScores = getFinalAbilityScores(baseAbilities, originBonuses, levelUpBonuses);
    const hitDie = classObj?.hitDie || 'd8';
    const maxHp = calculateCharacterMaxHp({
        hitDie,
        level: safeLvl,
        conScore: finalScores.con,
        raceId: raceObj?.id || '',
        hasToughFeat,
        hpRollsByLevel
    });
    const finalAc = ac !== null && ac !== '' && !Number.isNaN(parseInt(ac, 10))
        ? Math.max(1, Math.min(99, parseInt(ac, 10)))
        : calculateSuggestedAC({
            classId: classObj?.id || '',
            dexScore: finalScores.dex,
            conScore: finalScores.con,
            wisScore: finalScores.wis,
            hasShield
        });

    const saves = Array.isArray(savingThrowProficiencies)
        ? savingThrowProficiencies
        : parseClassSavingThrows(classObj);

    const now = new Date().toISOString();
    return {
        id: id || `char-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: (name || '').trim() || 'Aventureiro sem Nome',
        role,
        level: safeLvl,
        alignment,
        backgroundId,
        customBackground: (customBackground || '').trim(),
        notes: (notes || '').trim(),
        raceId: raceObj?.id || 'human',
        raceSnapshot: raceObj || null,
        lineageName: (lineageName || '').trim(),
        classId: classObj?.id || 'fighter',
        classSnapshot: classObj || null,
        subclassName: (subclassName || '').trim() || getLocalizedText(classObj?.core?.subclass, 'pt'),
        abilityMethod,
        baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...(baseAbilities && typeof baseAbilities === 'object' ? baseAbilities : {}) },
        originBonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0, ...(originBonuses && typeof originBonuses === 'object' ? originBonuses : {}) },
        levelUpBonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0, ...(levelUpBonuses && typeof levelUpBonuses === 'object' ? levelUpBonuses : {}) },
        skillProficiencies: Array.from(new Set(Array.isArray(skillProficiencies) ? skillProficiencies.filter(Boolean) : [])),
        savingThrowProficiencies: Array.from(new Set(saves)),
        hitDie,
        hpRollsByLevel: { ...(hpRollsByLevel && typeof hpRollsByLevel === 'object' ? hpRollsByLevel : {}) },
        hasToughFeat: !!hasToughFeat,
        maxHp,
        currentHp: maxHp,
        tempHp: 0,
        ac: finalAc,
        hasShield: !!hasShield,
        speed: raceObj?.speed || '30 ft.',
        darkvision: raceObj?.darkvision || null,
        equipment: Array.isArray(equipment) ? equipment : [],
        spells: Array.isArray(spells) ? spells : [],
        usedSpellSlots: {},
        feats: Array.isArray(feats) ? feats : [],
        levelHistory: Array.isArray(levelHistory) ? levelHistory : [],
        createdAt: now,
        updatedAt: now
    };
};

/**
 * Aplica um Level-Up (+1 nível) em uma ficha pronta (ideal para DMPCs e acompanhamento de campanha!).
 * Recalcula PV máximo, aplica ASI/Talento, atualiza histórico e preserva HP atual proporcionalmente.
 */
export const applyLevelUpToCharacter = (character, {
    hpRollValue = null,        // null -> usa média do dado de vida; número -> usa o valor rolado
    asiIncreases = {},         // ex: { str: 2 } ou { dex: 1, con: 1 }
    newFeat = '',              // nome de talento opcional escolhido em nível de ASI
    note = ''                  // anotação opcional da subida de nível
} = {}) => {
    if (!character) return character;
    const currentLvl = Math.max(1, Math.min(20, parseInt(character.level, 10) || 1));
    if (currentLvl >= 20) return character;

    const nextLevel = currentLvl + 1;
    const hitDie = character.hitDie || character.classSnapshot?.hitDie || 'd8';
    const dieInfo = HIT_DIE_INFO[hitDie] || HIT_DIE_INFO.d8;

    const nextLevelUpBonuses = { ...(character.levelUpBonuses || {}) };
    for (const ab of ABILITIES) {
        const rawInc = parseInt(asiIncreases?.[ab.key], 10) || 0;
        const inc = Math.max(-10, Math.min(10, rawInc));
        if (inc !== 0) {
            nextLevelUpBonuses[ab.key] = Math.max(-20, Math.min(20, (nextLevelUpBonuses[ab.key] || 0) + inc));
        }
    }

    const nextRolls = { ...(character.hpRollsByLevel || {}) };
    const cleanRoll = parseInt(hpRollValue, 10);
    const effectiveDieGain = !Number.isNaN(cleanRoll) && cleanRoll > 0
        ? Math.min(dieInfo.sides, cleanRoll)
        : dieInfo.avg;
    nextRolls[nextLevel] = effectiveDieGain;

    const nextScores = getFinalAbilityScores(
        character.baseAbilities,
        character.originBonuses,
        nextLevelUpBonuses
    );

    const newMaxHp = calculateCharacterMaxHp({
        hitDie,
        level: nextLevel,
        conScore: nextScores.con,
        raceId: character.raceId,
        hasToughFeat: !!character.hasToughFeat,
        hpRollsByLevel: nextRolls
    });

    const prevMax = Math.max(0, parseInt(character.maxHp, 10) || 0);
    const hpDelta = Math.max(1, newMaxHp - prevMax);
    const prevCurrent = parseInt(character.currentHp ?? prevMax, 10);
    const safePrevCurrent = Number.isNaN(prevCurrent) ? prevMax : Math.max(0, prevCurrent);
    const nextCurrentHp = Math.max(0, Math.min(newMaxHp, safePrevCurrent + hpDelta));

    const nextFeats = [...(character.feats || [])];
    if (newFeat && newFeat.trim()) {
        nextFeats.push({ level: nextLevel, name: newFeat.trim() });
    }

    const historyEntry = {
        level: nextLevel,
        hpGain: hpDelta,
        dieValue: effectiveDieGain,
        asi: asiIncreases && Object.values(asiIncreases).some(v => v > 0) ? { ...asiIncreases } : null,
        feat: newFeat?.trim() || null,
        note: note?.trim() || null,
        date: new Date().toISOString()
    };

    return {
        ...character,
        level: nextLevel,
        levelUpBonuses: nextLevelUpBonuses,
        hpRollsByLevel: nextRolls,
        maxHp: newMaxHp,
        currentHp: nextCurrentHp,
        feats: nextFeats,
        levelHistory: [...(character.levelHistory || []), historyEntry],
        updatedAt: new Date().toISOString()
    };
};

import { XP_LEVEL_TABLE } from '../constants/gameData.js';

const MAX_XP = 99999999;

export const clampXp = (value) => {
    const parsed = parseInt(value, 10);
    if (Number.isNaN(parsed) || !Number.isFinite(parsed)) return 0;
    return Math.max(0, Math.min(MAX_XP, parsed));
};

const clampLevel = (value) => {
    const parsed = parseInt(value, 10);
    if (Number.isNaN(parsed) || !Number.isFinite(parsed)) return 1;
    return Math.max(1, Math.min(20, parsed));
};

const makeUniqueId = (prefix) => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return `${prefix}-${crypto.randomUUID()}`;
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

/**
 * Given total XP (and optional current sheet level), computes level progression
 * against the official D&D 5e / 5.5e XP_LEVEL_TABLE (levels 1–20).
 */
export const getLevelInfoFromXp = (xp, currentLevel = null) => {
    const safeXp = clampXp(xp);
    let reachedRow = XP_LEVEL_TABLE[0];

    for (let i = 0; i < XP_LEVEL_TABLE.length; i++) {
        if (safeXp >= XP_LEVEL_TABLE[i].xp) {
            reachedRow = XP_LEVEL_TABLE[i];
        } else {
            break;
        }
    }

    const levelByXp = reachedRow.level;
    const referenceLevel = currentLevel != null ? clampLevel(currentLevel) : levelByXp;
    const currentRow = XP_LEVEL_TABLE[referenceLevel - 1] || XP_LEVEL_TABLE[0];
    const nextRow = referenceLevel < 20 ? XP_LEVEL_TABLE[referenceLevel] : null;

    const currentThreshold = currentRow.xp;
    const nextThreshold = nextRow ? nextRow.xp : null;
    const xpNeededForNext = nextRow ? Math.max(0, nextRow.xp - safeXp) : 0;
    const canLevelUp = currentLevel != null && levelByXp > referenceLevel;

    let progressPercent = 100;
    if (nextRow) {
        const span = Math.max(1, nextRow.xp - currentRow.xp);
        const gainedInTier = Math.max(0, safeXp - currentRow.xp);
        progressPercent = Math.max(0, Math.min(100, Math.round((gainedInTier / span) * 100)));
    }

    return {
        xp: safeXp,
        levelByXp,
        referenceLevel,
        currentThreshold,
        nextLevel: nextRow ? nextRow.level : null,
        nextThreshold,
        xpNeededForNext,
        progressPercent,
        canLevelUp,
        profBonus: currentRow.profBonus
    };
};

export const createCampaignSession = ({ number, title, date = '', summary = '' } = {}, existingSessions = []) => {
    const safeExisting = Array.isArray(existingSessions) ? existingSessions : [];
    const maxNum = safeExisting.reduce((max, s) => {
        const n = parseInt(s?.number, 10);
        return !Number.isNaN(n) && n > max ? n : max;
    }, 0);
    const parsedNum = parseInt(number, 10);
    const safeNum = !Number.isNaN(parsedNum) && parsedNum > 0 ? parsedNum : maxNum + 1;
    const cleanTitle = String(title || '').trim() || `Sessão ${safeNum}`;
    const now = new Date().toISOString();

    return {
        id: makeUniqueId('sess'),
        number: safeNum,
        title: cleanTitle,
        date: String(date || '').trim(),
        summary: String(summary || '').trim(),
        createdAt: now,
        updatedAt: now
    };
};

export const createManualCampaignPlayer = ({
    name = '',
    level = 1,
    xp = 0,
    ac = 12,
    maxHp = 10,
    dexMod = 0
} = {}) => {
    const cleanName = String(name || '').trim() || 'Jogador';
    const safeLevel = clampLevel(level);
    const safeXp = clampXp(xp);
    const parsedAc = parseInt(ac, 10);
    const parsedHp = parseInt(maxHp, 10);
    const parsedDex = parseInt(dexMod, 10);

    return {
        id: makeUniqueId('cplayer'),
        characterId: null,
        name: cleanName,
        level: safeLevel,
        xp: safeXp,
        ac: Number.isNaN(parsedAc) ? 12 : Math.max(1, Math.min(99, parsedAc)),
        maxHp: Number.isNaN(parsedHp) ? 10 : Math.max(1, Math.min(9999, parsedHp)),
        dexMod: Number.isNaN(parsedDex) ? 0 : Math.max(-10, Math.min(20, parsedDex))
    };
};

export const createLinkedCharacterPlayer = (character, initialXp = null) => {
    if (!character || typeof character !== 'object' || !character.id) return null;
    const resolvedXp = initialXp != null ? clampXp(initialXp) : clampXp(character.xp ?? 0);
    return {
        id: makeUniqueId('cplayer'),
        characterId: character.id,
        name: String(character.name || 'Jogador').trim() || 'Jogador',
        level: clampLevel(character.level || 1),
        xp: resolvedXp
    };
};

export const computeCharacterDexMod = (character) => {
    if (!character || typeof character !== 'object') return 0;
    const totalDex = (parseInt(character.baseAbilities?.dex, 10) || 10)
        + (parseInt(character.originBonuses?.dex, 10) || 0)
        + (parseInt(character.levelUpBonuses?.dex, 10) || 0);
    return Math.floor((totalDex - 10) / 2);
};

/**
 * Resolves a campaign's player list by combining live Character Sheet data
 * (for linked characters) with manual campaign player entries.
 */
export const resolveCampaignPlayers = (campaign, characters = []) => {
    const rawPlayers = Array.isArray(campaign?.players) ? campaign.players : [];
    const safeChars = Array.isArray(characters) ? characters : [];
    const charById = new Map();
    for (const c of safeChars) {
        if (c && c.id) charById.set(c.id, c);
    }

    return rawPlayers
        .filter(p => p && typeof p === 'object')
        .map(entry => {
            if (entry.characterId && charById.has(entry.characterId)) {
                const char = charById.get(entry.characterId);
                const level = clampLevel(char.level || 1);
                const xp = clampXp(char.xp != null ? char.xp : (entry.xp ?? 0));
                const maxHp = Math.max(1, parseInt(char.maxHp, 10) || 10);
                const rawCurrentHp = parseInt(char.currentHp ?? maxHp, 10);
                const currentHp = Math.max(0, Math.min(maxHp, Number.isNaN(rawCurrentHp) ? maxHp : rawCurrentHp));

                return {
                    id: entry.id,
                    characterId: char.id,
                    campaignId: campaign?.id || null,
                    name: String(char.name || entry.name || 'Jogador'),
                    level,
                    xp,
                    ac: Math.max(1, parseInt(char.ac, 10) || 10),
                    maxHp,
                    currentHp,
                    dexMod: computeCharacterDexMod(char),
                    role: char.role || 'pc',
                    isSheet: true,
                    sheetMissing: false,
                    xpInfo: getLevelInfoFromXp(xp, level)
                };
            }

            const level = clampLevel(entry.level || 1);
            const xp = clampXp(entry.xp ?? 0);
            const maxHp = Math.max(1, parseInt(entry.maxHp, 10) || 10);
            return {
                id: entry.id,
                characterId: entry.characterId || null,
                campaignId: campaign?.id || null,
                name: String(entry.name || 'Jogador'),
                level,
                xp,
                ac: Math.max(1, parseInt(entry.ac, 10) || 12),
                maxHp,
                currentHp: maxHp,
                dexMod: parseInt(entry.dexMod, 10) || 0,
                role: 'pc',
                isSheet: false,
                sheetMissing: Boolean(entry.characterId),
                xpInfo: getLevelInfoFromXp(xp, level)
            };
        });
};

export const calculateCombatXpSummary = (tracker = []) => {
    const safeTracker = Array.isArray(tracker) ? tracker : [];
    let defeatedXp = 0;
    let totalXp = 0;
    let defeatedCount = 0;
    let totalMonsterCount = 0;

    for (const entity of safeTracker) {
        if (!entity || entity.isPlayer) continue;
        totalMonsterCount += 1;
        const xpVal = clampXp(entity.xp ?? 0);
        totalXp += xpVal;
        const hpVal = parseInt(entity.hp, 10);
        if (!Number.isNaN(hpVal) && hpVal <= 0) {
            defeatedCount += 1;
            defeatedXp += xpVal;
        }
    }

    return {
        defeatedXp,
        totalXp,
        defeatedCount,
        totalMonsterCount
    };
};

/**
 * Calculates per-player XP awards for end-of-combat distribution.
 * Supports modes: 'equal' (split evenly), 'full' (full amount to each), 'custom' (per-recipient manual amount).
 */
export const calculateXpDistribution = ({
    totalXp = 0,
    recipients = [],
    mode = 'equal',
    customAmounts = {}
} = {}) => {
    const safeTotal = clampXp(totalXp);
    const validRecipients = (Array.isArray(recipients) ? recipients : []).filter(r => r && typeof r === 'object');
    if (validRecipients.length === 0) {
        return { awards: [], totalAwarded: 0 };
    }

    const safeCustom = customAmounts && typeof customAmounts === 'object' ? customAmounts : {};
    const equalShare = Math.floor(safeTotal / validRecipients.length);

    let totalAwarded = 0;
    const awards = validRecipients.map(rec => {
        let awardedXp = 0;
        if (mode === 'full') {
            awardedXp = safeTotal;
        } else if (mode === 'custom') {
            awardedXp = clampXp(safeCustom[rec.id] ?? 0);
        } else {
            awardedXp = equalShare;
        }

        const currentXp = clampXp(rec.currentXp ?? rec.xp ?? 0);
        const newXp = clampXp(currentXp + awardedXp);
        const currentLevel = clampLevel(rec.level ?? getLevelInfoFromXp(currentXp).levelByXp);
        const nextInfo = getLevelInfoFromXp(newXp, currentLevel);

        totalAwarded += awardedXp;

        return {
            id: rec.id,
            characterId: rec.characterId || null,
            campaignId: rec.campaignId || null,
            campaignPlayerId: rec.campaignPlayerId || null,
            name: String(rec.name || 'Jogador'),
            currentXp,
            awardedXp,
            newXp,
            currentLevel,
            newLevelByXp: nextInfo.levelByXp,
            leveledUp: nextInfo.canLevelUp
        };
    });

    return { awards, totalAwarded };
};

/**
 * Builds a saved-encounter snapshot from current non-player combatants in the Tracker,
 * enriching each monster from the bestiary catalog when available.
 */
export const buildEncounterSnapshotFromTracker = (tracker = [], monstersCatalog = []) => {
    const safeTracker = Array.isArray(tracker) ? tracker : [];
    const safeCatalog = Array.isArray(monstersCatalog) ? monstersCatalog : [];

    const bySlug = new Map();
    const byName = new Map();
    for (const m of safeCatalog) {
        if (!m || typeof m !== 'object') continue;
        if (m.slug) bySlug.set(String(m.slug).toLowerCase(), m);
        if (m.name) byName.set(String(m.name).toLowerCase(), m);
    }

    const grouped = new Map();
    let totalXP = 0;

    for (const entity of safeTracker) {
        if (!entity || entity.isPlayer) continue;
        const slugKey = entity.monsterSlug ? String(entity.monsterSlug).toLowerCase() : null;
        const origName = String(entity.originalName || entity.name || 'Creature').trim();
        const nameKey = origName.toLowerCase();
        const groupKey = slugKey || nameKey;

        const catalogMatch = (slugKey && bySlug.get(slugKey)) || byName.get(nameKey) || null;
        const monsterXp = clampXp(entity.xp != null ? entity.xp : (catalogMatch?.xp ?? 0));
        totalXP += monsterXp;

        if (grouped.has(groupKey)) {
            grouped.get(groupKey).count += 1;
        } else if (catalogMatch) {
            grouped.set(groupKey, {
                ...catalogMatch,
                xp: monsterXp,
                count: 1,
                isBoss: false
            });
        } else {
            grouped.set(groupKey, {
                slug: slugKey || `combat-${nameKey.replace(/[^a-z0-9]+/g, '-')}`,
                name: origName,
                hit_points: Math.max(1, parseInt(entity.maxHp, 10) || 10),
                armor_class: Math.max(1, parseInt(entity.ac, 10) || 10),
                challenge_rating: entity.challengeRating || '—',
                xp: monsterXp,
                count: 1,
                isBoss: false
            });
        }
    }

    return {
        budget: totalXP,
        totalXP,
        monsters: Array.from(grouped.values()),
        loot: null
    };
};

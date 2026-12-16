// ============================================================================
// MESTRE DE BOLSO — Motor de Backup (Exportação & Importação Seletiva JSON)
// ============================================================================

export const BACKUP_APP_ID = 'mestre-de-bolso';
export const BACKUP_SCHEMA_VERSION = 1;
const MAX_ITEMS_PER_CATEGORY = 2000;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const BACKUP_CATEGORIES = [
    { id: 'homebrewMonsters', keyField: 'slug', pt: 'Monstros Homebrew', en: 'Homebrew Monsters' },
    { id: 'homebrewItems', keyField: 'slug', pt: 'Itens Homebrew', en: 'Homebrew Items' },
    { id: 'homebrewSpells', keyField: 'slug', pt: 'Magias Homebrew', en: 'Homebrew Spells' },
    { id: 'homebrewClasses', keyField: 'id', pt: 'Classes Homebrew', en: 'Homebrew Classes' },
    { id: 'homebrewRaces', keyField: 'id', pt: 'Raças Homebrew', en: 'Homebrew Species' },
    { id: 'characters', keyField: 'id', pt: 'Fichas (PJ / DMPC / NPC)', en: 'Character Sheets' },
    { id: 'campaigns', keyField: 'id', pt: 'Campanhas, Notas & Regras', en: 'Campaigns, Notes & Rules' }
];

const VALID_CATEGORY_IDS = new Set(BACKUP_CATEGORIES.map(c => c.id));

/**
 * Remove recursivamente chaves perigosas (__proto__, constructor, prototype)
 * de qualquer objeto/array desserializado de JSON externo.
 */
export const stripDangerousKeys = (value, depth = 0) => {
    if (depth > 25 || value === null || value === undefined) return value;
    if (Array.isArray(value)) {
        return value.map(item => stripDangerousKeys(item, depth + 1));
    }
    if (typeof value === 'object') {
        const clean = {};
        for (const key of Object.keys(value)) {
            if (DANGEROUS_KEYS.has(key)) continue;
            clean[key] = stripDangerousKeys(value[key], depth + 1);
        }
        return clean;
    }
    return value;
};

const sanitizeRecordArray = (arr) => {
    if (!Array.isArray(arr)) return [];
    return arr
        .filter(item => item && typeof item === 'object' && !Array.isArray(item))
        .slice(0, MAX_ITEMS_PER_CATEGORY)
        .map(item => stripDangerousKeys(item));
};

/**
 * Constrói o JSON de backup contendo apenas as categorias escolhidas pelo DM.
 */
export const createBackupPayload = (sources = {}, selectedCategoryIds = []) => {
    const safeSources = sources && typeof sources === 'object' ? sources : {};
    const selected = Array.isArray(selectedCategoryIds)
        ? selectedCategoryIds.filter(id => VALID_CATEGORY_IDS.has(id))
        : [];

    const data = {};
    const published = {};

    for (const catId of selected) {
        data[catId] = sanitizeRecordArray(safeSources[catId]);
    }

    // Preserva quais classes/raças homebrew também estavam publicadas nos compêndios
    if (selected.includes('homebrewClasses')) {
        published.compendiumClassIds = sanitizeRecordArray(safeSources.compendiumClasses)
            .map(c => c.id)
            .filter(Boolean);
    }
    if (selected.includes('homebrewRaces')) {
        published.compendiumRaceIds = sanitizeRecordArray(safeSources.compendiumRaces)
            .map(r => r.id)
            .filter(Boolean);
    }
    if (selected.includes('homebrewMonsters') && Array.isArray(safeSources.monsters)) {
        const hbSlugs = new Set(data.homebrewMonsters.map(m => m.slug).filter(Boolean));
        published.bestiaryMonsterSlugs = safeSources.monsters
            .filter(m => m && m.slug && hbSlugs.has(m.slug))
            .map(m => m.slug);
    }
    if (selected.includes('homebrewItems') && Array.isArray(safeSources.items)) {
        const hbSlugs = new Set(data.homebrewItems.map(i => i.slug).filter(Boolean));
        published.compendiumItemSlugs = safeSources.items
            .filter(i => i && i.slug && hbSlugs.has(i.slug))
            .map(i => i.slug);
    }
    if (selected.includes('homebrewSpells') && Array.isArray(safeSources.spells)) {
        const hbSlugs = new Set(data.homebrewSpells.map(s => s.slug).filter(Boolean));
        published.grimoireSpellSlugs = safeSources.spells
            .filter(s => s && s.slug && hbSlugs.has(s.slug))
            .map(s => s.slug);
    }

    return {
        app: BACKUP_APP_ID,
        schemaVersion: BACKUP_SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        categories: selected,
        data,
        published
    };
};

/**
 * Faz o parse seguro e valida um arquivo JSON de backup importado pelo usuário.
 */
export const parseAndValidateBackup = (rawJsonText) => {
    if (!rawJsonText || typeof rawJsonText !== 'string') {
        return { ok: false, errorCode: 'empty' };
    }

    let parsed;
    try {
        parsed = JSON.parse(rawJsonText);
    } catch {
        return { ok: false, errorCode: 'invalid_json' };
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, errorCode: 'invalid_structure' };
    }

    const safeParsed = stripDangerousKeys(parsed);
    const dataObj = safeParsed.data && typeof safeParsed.data === 'object' && !Array.isArray(safeParsed.data)
        ? safeParsed.data
        : null;

    if (!dataObj) {
        return { ok: false, errorCode: 'missing_data' };
    }

    if (safeParsed.app && safeParsed.app !== BACKUP_APP_ID) {
        return { ok: false, errorCode: 'wrong_app' };
    }

    const cleanData = {};
    const availableCategories = [];
    let totalItems = 0;

    for (const cat of BACKUP_CATEGORIES) {
        if (Object.prototype.hasOwnProperty.call(dataObj, cat.id) && Array.isArray(dataObj[cat.id])) {
            const list = sanitizeRecordArray(dataObj[cat.id]);
            cleanData[cat.id] = list;
            availableCategories.push({
                id: cat.id,
                count: list.length
            });
            totalItems += list.length;
        }
    }

    if (availableCategories.length === 0) {
        return { ok: false, errorCode: 'no_categories' };
    }

    const rawPublished = safeParsed.published && typeof safeParsed.published === 'object' ? safeParsed.published : {};
    const toStringArray = (val) => (Array.isArray(val) ? val.filter(v => typeof v === 'string' && v.trim()).slice(0, MAX_ITEMS_PER_CATEGORY) : []);

    return {
        ok: true,
        backup: {
            app: BACKUP_APP_ID,
            schemaVersion: parseInt(safeParsed.schemaVersion, 10) || 1,
            exportedAt: typeof safeParsed.exportedAt === 'string' ? safeParsed.exportedAt : null,
            data: cleanData,
            published: {
                compendiumClassIds: toStringArray(rawPublished.compendiumClassIds),
                compendiumRaceIds: toStringArray(rawPublished.compendiumRaceIds),
                bestiaryMonsterSlugs: toStringArray(rawPublished.bestiaryMonsterSlugs),
                compendiumItemSlugs: toStringArray(rawPublished.compendiumItemSlugs),
                grimoireSpellSlugs: toStringArray(rawPublished.grimoireSpellSlugs)
            }
        },
        availableCategories,
        totalItems
    };
};

/**
 * Mescla registros preservando existentes e atualizando colisões pelo campo chave (id ou slug).
 */
export const mergeRecordsByKey = (existingList = [], importedList = [], keyField = 'id') => {
    const safeExisting = Array.isArray(existingList) ? existingList.filter(x => x && typeof x === 'object') : [];
    const safeImported = Array.isArray(importedList) ? importedList.filter(x => x && typeof x === 'object') : [];

    const importedByKey = new Map();
    const importedNoKey = [];

    for (const item of safeImported) {
        const key = item[keyField] || item.id || item.slug;
        if (key) {
            importedByKey.set(String(key), item);
        } else {
            importedNoKey.push(item);
        }
    }

    const merged = [];
    const seenKeys = new Set();

    // Primeiro os importados (atualizam existentes com mesmo ID ou entram no topo)
    for (const [k, item] of importedByKey.entries()) {
        seenKeys.add(k);
        merged.push(item);
    }
    for (const item of importedNoKey) {
        merged.push(item);
    }

    // Depois preserva os registros locais que não foram sobrescritos
    for (const item of safeExisting) {
        const key = item[keyField] || item.id || item.slug;
        if (key && seenKeys.has(String(key))) continue;
        merged.push(item);
    }

    return merged;
};

/**
 * Gera um nome de arquivo limpo e datado para o arquivo de backup JSON.
 */
export const buildBackupFileName = (date = new Date()) => {
    const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `mestre-de-bolso-backup-${yyyy}-${mm}-${dd}.json`;
};

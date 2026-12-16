// ============================================================================
// MESTRE DE BOLSO — Utilitários e Construtor de Raças Homebrew (D&D 5.5e)
// ============================================================================

export const RACE_SIZE_CATEGORIES = [
    { id: 'Medium', pt: 'Médio', en: 'Medium' },
    { id: 'Small', pt: 'Pequeno', en: 'Small' },
    { id: 'Medium or Small', pt: 'Médio ou Pequeno', en: 'Medium or Small' }
];

export const RACE_SPEED_PRESETS = [
    { id: '25 ft.', pt: '7,5m (25 ft.)', en: '25 ft.' },
    { id: '30 ft.', pt: '9m (30 ft.)', en: '30 ft.' },
    { id: '35 ft.', pt: '10,5m (35 ft.)', en: '35 ft.' },
    { id: '40 ft.', pt: '12m (40 ft.)', en: '40 ft.' }
];

export const RACE_DARKVISION_PRESETS = [
    { id: '', pt: 'Nenhuma', en: 'None' },
    { id: '60 ft.', pt: '18m (60 ft.)', en: '60 ft.' },
    { id: '120 ft.', pt: '36m (120 ft.)', en: '120 ft.' }
];

export const createDefaultRaceTraits = (lang = 'pt') => [
    {
        name: lang === 'pt' ? 'Traço Racial Principal' : 'Signature Racial Trait',
        level: 1,
        desc: lang === 'pt'
            ? 'Descreva a habilidade mais marcante desta raça (ex: resistência, bônus em testes ou ação especial).'
            : 'Describe this species’s signature ability (e.g., resistance, check bonus, or special action).'
    }
];

const getDefaultSizeDescription = (sizeCategory, lang = 'pt') => {
    if (sizeCategory === 'Small') {
        return lang === 'pt' ? 'Pequeno (60cm – 1,20m)' : 'Small (about 2–4 ft. tall)';
    }
    if (sizeCategory === 'Medium or Small') {
        return lang === 'pt' ? 'Médio ou Pequeno' : 'Medium or Small';
    }
    return lang === 'pt' ? 'Médio (1,50m – 2,10m)' : 'Medium (about 5–7 ft. tall)';
};

/**
 * Converte o formulário do Criador Homebrew de Raças para o formato unificado
 * de `RACES_DATA`, pronto para preview ao vivo e envio para a aba Raças.
 */
export const buildHomebrewRaceData = (raceForm = {}, existingId = null, slugGenerator = null) => {
    const safeForm = raceForm && typeof raceForm === 'object' ? raceForm : {};
    const cleanName = (safeForm.name || '').trim() || 'Raça Homebrew';
    const id = existingId || (slugGenerator ? slugGenerator('hb-race', cleanName) : `hb-race-${Date.now()}`);
    const tagline = (safeForm.tagline || '').trim() || 'Uma espécie personalizada criada pelo Mestre.';
    const creatureType = (safeForm.creatureType || '').trim() || 'Humanoide';
    const validSizeCat = ['Medium', 'Small', 'Medium or Small'].includes(safeForm.sizeCategory)
        ? safeForm.sizeCategory
        : 'Medium';
    const sizePt = (safeForm.sizeDetail || '').trim() || getDefaultSizeDescription(validSizeCat, 'pt');
    const sizeEn = (safeForm.sizeDetail || '').trim() || getDefaultSizeDescription(validSizeCat, 'en');
    const speed = (safeForm.speed || '').trim() || '30 ft.';
    const darkvision = (safeForm.darkvision || '').trim() || null;
    const lifespan = (safeForm.lifespan || '').trim() || '~100 anos';
    const languages = (safeForm.languages || '').trim() || 'Comum e um idioma adicional';

    const rawTraits = Array.isArray(safeForm.traits) ? safeForm.traits : [];
    const traits = rawTraits
        .filter(tr => tr && ((tr.name || '').trim() || (tr.desc || '').trim()))
        .map((tr, idx) => {
            const tName = (tr.name || '').trim() || `Traço Racial ${idx + 1}`;
            const tDesc = (tr.desc || '').trim() || 'Sem descrição adicional.';
            const lvl = Math.max(1, Math.min(20, parseInt(tr.level, 10) || 1));
            return {
                name: { pt: tName, en: tName },
                level: lvl,
                desc: { pt: tDesc, en: tDesc }
            };
        });

    if (traits.length === 0) {
        traits.push({
            name: { pt: 'Herança Única', en: 'Unique Heritage' },
            level: 1,
            desc: {
                pt: 'Traço racial personalizado definido pelo Mestre.',
                en: 'Custom species trait defined by the DM.'
            }
        });
    }

    const rawLineages = Array.isArray(safeForm.lineages) ? safeForm.lineages : [];
    const lineages = rawLineages
        .filter(lin => lin && ((lin.name || '').trim() || (lin.desc || '').trim()))
        .map((lin, idx) => {
            const lName = (lin.name || '').trim() || `Linhagem ${idx + 1}`;
            const lSummary = (lin.summary || '').trim() || lName;
            const lDesc = (lin.desc || '').trim() || 'Sem descrição adicional.';
            return {
                name: { pt: lName, en: lName },
                summary: { pt: lSummary, en: lSummary },
                desc: { pt: lDesc, en: lDesc }
            };
        });

    return {
        id,
        slug: id,
        isHomebrew: true,
        name: { pt: cleanName, en: cleanName },
        tagline: { pt: tagline, en: tagline },
        creatureType: { pt: creatureType, en: creatureType },
        size: { pt: sizePt, en: sizeEn },
        sizeCategory: validSizeCat,
        speed,
        darkvision,
        lifespan: { pt: lifespan, en: lifespan },
        languages: { pt: languages, en: languages },
        traits,
        lineages,
        homebrew_meta: {
            rawForm: {
                ...safeForm,
                name: cleanName,
                sizeCategory: validSizeCat,
                speed,
                darkvision: darkvision || ''
            }
        }
    };
};

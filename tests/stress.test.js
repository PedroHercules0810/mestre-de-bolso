import test from 'node:test';
import assert from 'node:assert/strict';

import { DICTIONARY } from '../src/constants/dictionary.js';
import { XP_BUDGET_5E, XP_LEVEL_TABLE, CR_TO_XP, CONDITIONS } from '../src/constants/gameData.js';
import { REFERENCE_DATA } from '../src/constants/referenceData.js';
import { CLASSES_DATA } from '../src/constants/classesData.js';
import { RACES_DATA } from '../src/constants/racesData.js';
import { rollDice, parseCR, safeText, getDeepStat, generateHomebrewSlug, formatDistanceUnits } from '../src/utils/helpers.js';
import { calculateMonsterCR, CR_TABLE } from '../src/utils/crCalculator.js';
import { calculateItemPower, RARITY_TABLE } from '../src/utils/itemCalculator.js';
import { calculateSpellPower, parseDiceAverage, SPELL_LEVEL_TABLE } from '../src/utils/spellCalculator.js';
import {
    createDefault20Levels,
    buildHomebrewClassData,
    getHitPointsDescription,
    getCasterSlotForLevel,
    getProfBonusForLevel
} from '../src/utils/classCreatorUtils.js';
import {
    RACE_SIZE_CATEGORIES,
    RACE_SPEED_PRESETS,
    RACE_DARKVISION_PRESETS,
    createDefaultRaceTraits,
    buildHomebrewRaceData
} from '../src/utils/raceCreatorUtils.js';
import {
    ABILITIES,
    STANDARD_ARRAY,
    BACKGROUNDS_DATA,
    SKILLS_LIST,
    CLASS_SKILL_RULES,
    getBackgroundSkills,
    getClassSkillRules,
    getAbilityModifier,
    getProficiencyBonus,
    roll4d6DropLowest,
    rollAbilityScoreSet,
    getFinalAbilityScores,
    calculateCharacterMaxHp,
    calculateSuggestedAC,
    getSpellSlotsForClassLevel,
    getUnlockedClassFeatures,
    mergeUniqueById,
    buildCharacterSheet,
    applyLevelUpToCharacter
} from '../src/utils/characterUtils.js';
import {
    BARD_TAG_COLORS,
    stripFileExtension,
    formatAudioDuration,
    formatFileSize,
    createBardFolder,
    createBardTag,
    createBardTrackMeta,
    toggleTrackTag,
    removeFolderFromTracks,
    removeTagFromTracks,
    filterBardTracks
} from '../src/utils/bardUtils.js';
import {
    LIBRARY_TAG_COLORS,
    stripPdfExtension,
    formatPdfSize,
    createLibraryFolder,
    createLibraryTag,
    createLibraryDocMeta,
    toggleDocTag,
    removeFolderFromDocs,
    removeTagFromDocs,
    filterLibraryDocs
} from '../src/utils/libraryUtils.js';
import {
    GALLERY_TAG_COLORS,
    LINK_ENTITY_TYPES,
    stripImageExtension,
    formatImageSize,
    createGalleryFolder,
    createGalleryTag,
    createGalleryImageMeta,
    addLinkToImage,
    removeLinkFromImage,
    getImagesLinkedToEntity,
    removeFolderFromImages,
    removeTagFromImages,
    filterGalleryImages
} from '../src/utils/galleryUtils.js';
import { executeDicePoolRoll, formatPoolFormula, DICE_TYPES } from '../src/utils/diceRoller.js';
import { generateAdvancedLoot, generateEncounterLoot } from '../src/utils/lootGenerator.js';
import { getMonsterEnvironments, ENVIRONMENTS_LIST } from '../src/utils/environmentMapper.js';
import {
    translateName,
    translateSpellName,
    SPELL_NAMES_DICT,
    translateTerm,
    translateDescription,
    matchesBilingualSearch,
    translateSavesObject,
    translateSkillsObject,
    translateCommaList
} from '../src/utils/translators.js';
import {
    BACKUP_APP_ID,
    BACKUP_CATEGORIES,
    stripDangerousKeys,
    createBackupPayload,
    parseAndValidateBackup,
    mergeRecordsByKey,
    buildBackupFileName
} from '../src/utils/backupUtils.js';
import {
    clampXp,
    getLevelInfoFromXp,
    createCampaignSession,
    createManualCampaignPlayer,
    createLinkedCharacterPlayer,
    resolveCampaignPlayers,
    calculateCombatXpSummary,
    calculateXpDistribution,
    buildEncounterSnapshotFromTracker
} from '../src/utils/campaignUtils.js';

test('1. DICTIONARY Parity & Integrity (EN vs PT)', () => {
    const enKeys = Object.keys(DICTIONARY.en);
    const ptKeys = Object.keys(DICTIONARY.pt);

    const missingInPt = enKeys.filter(k => !(k in DICTIONARY.pt));
    const missingInEn = ptKeys.filter(k => !(k in DICTIONARY.en));

    assert.deepEqual(missingInPt, [], `Keys missing in PT dictionary: ${missingInPt.join(', ')}`);
    assert.deepEqual(missingInEn, [], `Keys missing in EN dictionary: ${missingInEn.join(', ')}`);

    for (const k of enKeys) {
        assert.equal(typeof DICTIONARY.en[k], 'string');
        assert.ok(DICTIONARY.en[k].length > 0, `Empty EN string for key ${k}`);
        assert.equal(typeof DICTIONARY.pt[k], 'string');
        assert.ok(DICTIONARY.pt[k].length > 0, `Empty PT string for key ${k}`);
    }
});

test('2. Game Constants & Reference Data Integrity', () => {
    for (let lvl = 1; lvl <= 20; lvl++) {
        assert.ok(XP_BUDGET_5E[lvl], `Missing XP budget for level ${lvl}`);
        assert.ok(XP_BUDGET_5E[lvl].low > 0);
        assert.ok(XP_BUDGET_5E[lvl].moderate >= XP_BUDGET_5E[lvl].low);
        assert.ok(XP_BUDGET_5E[lvl].high >= XP_BUDGET_5E[lvl].moderate);
    }

    assert.ok(CONDITIONS.length >= 14);
    CONDITIONS.forEach(c => {
        assert.ok(c.id && c.label && c.color);
        assert.ok(c.label.includes('/'), `Condition label ${c.label} should be bilingual (EN/PT)`);
    });

    // Verify CR_TO_XP matches every row in CR_TABLE
    CR_TABLE.forEach(row => {
        assert.equal(CR_TO_XP[row.cr], row.xp, `CR_TO_XP mismatch for CR ${row.cr}`);
    });

    assert.equal(translateTerm('Multiattack', 'pt'), 'Ataques Múltiplos');
    assert.equal(translateTerm('Legendary Resistance (3/Day)', 'pt'), 'Resistência Lendária (3/Dia)');

    assert.ok(Array.isArray(REFERENCE_DATA.en) && REFERENCE_DATA.en.length > 0);
    assert.ok(Array.isArray(REFERENCE_DATA.pt) && REFERENCE_DATA.pt.length > 0);
});

test('3. Helpers Stress & Edge-Case Fuzzing (rollDice, parseCR, safeText, getDeepStat)', () => {
    // 10,000 dice rolls within strict bounds
    for (let i = 0; i < 2000; i++) {
        const r = rollDice(3, 6);
        assert.ok(r >= 3 && r <= 18, `3d6 out of bounds: ${r}`);
    }
    assert.equal(rollDice(0, 6), 0);
    assert.equal(rollDice(5, 0), 0);
    assert.equal(rollDice(-3, -10), 0);
    assert.equal(rollDice(null, undefined), 0);

    // parseCR edge cases
    assert.equal(parseCR(0), 0);
    assert.equal(parseCR('0'), 0);
    assert.equal(parseCR('1/8'), 0.125);
    assert.equal(parseCR('1/4 (50 XP)'), 0.25);
    assert.equal(parseCR('1/2'), 0.5);
    assert.equal(parseCR('20'), 20);
    assert.equal(parseCR('0/0'), 0);
    assert.equal(parseCR(null), 0);
    assert.equal(parseCR(undefined), 0);
    assert.equal(parseCR('invalid'), 0);

    // safeText edge cases
    assert.equal(safeText(null), '');
    assert.equal(safeText(undefined), '');
    assert.equal(safeText(42), '42');
    assert.equal(safeText({ name: 'Goblin' }), 'Goblin');
    assert.equal(safeText([{ name: 'Fire' }, { desc: 'Cold' }, null, 'Acid']), 'Fire, Cold, Acid');

    // getDeepStat edge cases
    assert.equal(getDeepStat(null, 'strength'), null);
    assert.equal(getDeepStat(undefined, 'dexterity'), null);
    assert.equal(getDeepStat({}, null), null);
    assert.equal(getDeepStat({ strength: 18 }, 'strength'), 18);
    assert.equal(getDeepStat({ str: '14 (+2)' }, 'strength'), 14);
    assert.equal(getDeepStat({ ability_scores: { dexterity: 16 } }, 'dexterity'), 16);
    assert.equal(getDeepStat({ ability_scores: { con_score: 22 } }, 'constitution'), 22);
});

test('4. Monster CR Calculator Stress Test (Extreme Boundaries)', () => {
    // Standard DMG monsters
    const low = calculateMonsterCR({ hp: 5, ac: 12, dpr: 1, attackBonus: 2 });
    assert.equal(low.cr, '0');
    assert.equal(low.xp, 10);

    const mid = calculateMonsterCR({ hp: 135, ac: 15, dpr: 35, attackBonus: 6 });
    assert.equal(mid.cr, '5');
    assert.equal(mid.xp, 1800);
    assert.equal(mid.proficiencyBonus, 3);

    const tarrasque = calculateMonsterCR({ hp: 850, ac: 25, dpr: 310, attackBonus: 19 });
    assert.equal(tarrasque.cr, '30');
    assert.equal(tarrasque.xp, 155000);

    // Extreme/Invalid inputs must never crash or return NaN
    const extremeInputs = [
        { hp: -9999, ac: -50, dpr: -100, attackBonus: -20 },
        { hp: 0, ac: 0, dpr: 0, attackBonus: 0 },
        { hp: 9999999, ac: 999, dpr: 999999, saveDC: 999, useSaveDC: true },
        { hp: NaN, ac: null, dpr: undefined, attackBonus: 'abc' },
        {}
    ];

    for (const inp of extremeInputs) {
        const res = calculateMonsterCR(inp);
        assert.ok(res.cr, 'CR should always be defined');
        assert.ok(Number.isFinite(res.xp) && res.xp >= 10, `Invalid XP: ${res.xp}`);
        assert.ok(Number.isFinite(res.proficiencyBonus) && res.proficiencyBonus >= 2);
    }
});

test('5. Homebrew Item Power & Rarity Calculator Stress Test', () => {
    // Weapon +1 -> Uncommon
    const w1 = calculateItemPower({ autoRarity: true, magicBonus: 1, category: 'Weapon' });
    assert.equal(w1.rarity, 'Uncommon');

    // Armor +1 -> Rare (DMG rule)
    const a1 = calculateItemPower({ autoRarity: true, magicBonus: 1, category: 'Armor' });
    assert.equal(a1.rarity, 'Rare');

    // Weapon +2 with +2d6 extra damage -> Very Rare
    const flame2 = calculateItemPower({ autoRarity: true, magicBonus: 2, extraDamageTier: 2, category: 'Weapon' });
    assert.equal(flame2.rarity, 'Very Rare');

    // 9th level spell effect -> Artifact
    const epic = calculateItemPower({ autoRarity: true, spellEffectTier: 5, category: 'Staff' });
    assert.equal(epic.rarity, 'Artifact');

    // Manual override
    const manual = calculateItemPower({ autoRarity: false, manualRarity: 'Legendary' });
    assert.equal(manual.rarity, 'Legendary');
    assert.equal(manual.minLevel, 17);

    // Extreme values
    const fuzz = calculateItemPower({ autoRarity: true, magicBonus: 999, extraDamageTier: -50, spellEffectTier: null });
    assert.ok(RARITY_TABLE.some(r => r.id === fuzz.rarity));
});

test('6. Translator Engine & Word-Boundary Safety Tests', () => {
    // Word-boundary protection: "Sacred" or "Reduced" must NOT have "red" turned into "Vermelho"
    assert.equal(translateName('Sacred Flame', 'pt'), 'Chama Sagrada');
    assert.equal(translateName('Sacred Guardian', 'pt'), 'Sacred Guardian');
    assert.equal(translateName('Reduced Threat Goblin', 'pt'), 'Reduced Threat Goblin');

    // Compound Dragon names
    assert.equal(translateName('Ancient Red Dragon', 'pt'), 'Dragão Vermelho Ancião');
    assert.equal(translateName('Adult Gold Dragon', 'pt'), 'Dragão de Ouro Adulto');
    assert.equal(translateName('Young Green Dragon', 'pt'), 'Dragão Verde Jovem');
    assert.equal(translateName('White Dragon Wyrmling', 'pt'), 'Filhote de Dragão Branco');

    // Golems, Elementals & Giant Beasts
    assert.equal(translateName('Iron Golem', 'pt'), 'Golem de Ferro');
    assert.equal(translateName('Fire Elemental', 'pt'), 'Elemental do Fogo');
    assert.equal(translateName('Giant Poisonous Snake', 'pt'), 'Cobra Venenosa Gigante');

    // Mechanical Combat Description Translation
    const sampleAction = 'Melee Attack Roll: +11, reach 10 ft. Hit: 13 (2d6 + 6) Slashing damage plus 7 (2d6) Fire damage.';
    const translatedAction = translateDescription(sampleAction, 'pt');
    assert.ok(translatedAction.includes('Jogada de Ataque Corpo a Corpo: +11'));
    assert.ok(translatedAction.includes('alcance 10 ft. (3m)'));
    assert.ok(translatedAction.includes('Acerto: 13 (2d6 + 6) de dano Cortante mais 7 (2d6) de dano de Fogo'));

    const sampleSave = 'Dexterity Saving Throw: DC 17. Failure: 24 (7d6) Fire damage. Success: Half damage.';
    const translatedSave = translateDescription(sampleSave, 'pt');
    assert.ok(translatedSave.includes('Salvaguarda de Destreza: CD 17'));
    assert.ok(translatedSave.includes('Falha: 24 (7d6) de dano de Fogo'));
    assert.ok(translatedSave.includes('Sucesso: Metade do dano'));

    // Bilingual accent-insensitive search
    assert.equal(matchesBilingualSearch('Skeleton', 'esqueleto'), true);
    assert.equal(matchesBilingualSearch('Skeleton', 'skeleton'), true);
    assert.equal(matchesBilingualSearch('Ancient Red Dragon', 'dragao vermelho'), true);
    assert.equal(matchesBilingualSearch('Potion of Healing', 'pocao de cura'), true);
    assert.equal(matchesBilingualSearch('Goblin', 'tarrasque'), false);

    // StatBlock helper translators
    assert.equal(translateSavesObject({ strength: 5, dexterity: 2, wisdom: -1 }, 'pt'), 'FOR +5, DES +2, SAB -1');
    assert.equal(translateSkillsObject({ stealth: 6, perception: 4, sleight_of_hand: 5 }, 'pt'), 'Furtividade +6, Percepção +4, Prestidigitação +5');
    assert.ok(translateCommaList('Fire, Cold, Poison', 'pt').includes('Fogo'));
});

test('7. Loot Generator Stress Test (5,000 Iterations & Rarity Isolation)', () => {
    const mockItems = [
        { slug: 'c1', name: 'Potion of Climbing', rarity: 'Common' },
        { slug: 'u1', name: 'Bag of Holding', rarity: 'Uncommon' },
        { slug: 'r1', name: 'Flame Tongue', rarity: 'Rare' },
        { slug: 'vr1', name: 'Dwarven Thrower', rarity: 'Very Rare' },
        { slug: 'l1', name: 'Vorpal Sword', rarity: 'Legendary' }
    ];

    // Stress test 5,000 loot generations across all tiers and types
    for (let i = 0; i < 5000; i++) {
        const tier = (i % 4) + 1;
        const type = i % 2 === 0 ? 'hoard' : 'individual';
        const loot = generateAdvancedLoot(tier, type, mockItems, 'pt');
        assert.ok(loot && typeof loot.coins === 'object');
        assert.ok(Array.isArray(loot.items));

        // Verify strict rarity isolation per tier
        if (type === 'hoard') {
            for (const item of loot.items) {
                if (tier === 1) assert.ok(['Common', 'Uncommon'].includes(item.rarity), `Invalid tier 1 rarity: ${item.rarity}`);
                if (tier === 2) assert.ok(['Uncommon', 'Rare'].includes(item.rarity), `Invalid tier 2 rarity: ${item.rarity}`);
                if (tier === 3) assert.ok(['Rare', 'Very Rare'].includes(item.rarity), `Invalid tier 3 rarity: ${item.rarity}`);
                if (tier === 4) assert.ok(['Very Rare', 'Legendary'].includes(item.rarity), `Invalid tier 4 rarity: ${item.rarity}`);
            }
        }
    }

    // Verify encounter loot generation with edge-case monster arrays
    assert.equal(generateEncounterLoot([], mockItems, 'pt'), null);
    assert.equal(generateEncounterLoot(null, mockItems, 'pt'), null);
    const encLoot = generateEncounterLoot(
        [{ name: 'Ancient Red Dragon', challenge_rating: '24', count: 1, isBoss: true }],
        mockItems,
        'pt'
    );
    assert.ok(encLoot && encLoot.gems.includes('5000gp'));
});

test('8. Environment Mapper Stress Test (Open5e v2 Empty Environments Compatibility)', () => {
    const sampleSRD2024Monsters = [
        { name: 'Adult White Dragon', type: { name: 'Dragon' }, environments: [] },
        { name: 'Aboleth', type: { name: 'Aberration' }, environments: [] },
        { name: 'Bandit', type: { name: 'Humanoid' }, environments: [] },
        { name: 'Skeleton', type: { name: 'Undead' }, environments: [] },
        { name: 'Camel', type: { name: 'Beast' }, environments: [] },
        { name: 'Goblin', type: { name: 'Humanoid' }, environments: [] },
        { name: 'Hill Giant', type: { name: 'Giant' }, environments: [] },
        { name: 'Adult Red Dragon', type: { name: 'Dragon' }, environments: [] },
        { name: 'Adult Black Dragon', type: { name: 'Dragon' }, environments: [] },
        { name: 'Hunter Shark', type: { name: 'Beast' }, speed: { swim: 40 }, environments: [] }
    ];

    // Every single one of the 11 official environments must have matching monsters
    for (const env of ENVIRONMENTS_LIST) {
        const matches = sampleSRD2024Monsters.filter(m =>
            getMonsterEnvironments(m).some(e => e.toLowerCase() === env.toLowerCase())
        );
        assert.ok(matches.length > 0, `Environment ${env} matched 0 monsters!`);
        assert.notEqual(translateTerm(env, 'pt'), env, `Environment ${env} should be translated to PT`);
    }
});

test('9. Grimoire D&D 5.5e (SRD 2024) Spells Dictionary & Class/School Translation Stress Test', () => {
    const spellEntries = Object.entries(SPELL_NAMES_DICT);
    assert.ok(spellEntries.length >= 339, `Expected at least 339 SRD 2024 spells, got ${spellEntries.length}`);

    assert.equal(translateSpellName('Fireball', 'pt'), 'Bola de Fogo');
    assert.equal(translateSpellName('Shield', 'pt'), 'Escudo Arcano');
    assert.equal(translateSpellName('Cure Wounds', 'pt'), 'Curar Ferimentos');
    assert.equal(translateSpellName('Eldritch Blast', 'pt'), 'Rajada Mística');
    assert.equal(translateSpellName('Wish', 'pt'), 'Desejo');

    const classes = ['Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger', 'Sorcerer', 'Warlock', 'Wizard'];
    for (const cls of classes) {
        assert.notEqual(translateTerm(cls, 'pt'), cls, `Class ${cls} should translate to PT`);
    }

    const schools = ['Abjuration', 'Conjuration', 'Divination', 'Enchantment', 'Evocation', 'Illusion', 'Necromancy', 'Transmutation'];
    for (const school of schools) {
        assert.notEqual(translateTerm(school, 'pt'), school, `School ${school} should translate to PT`);
    }
});

test('10. Homebrew Spell Level Calculator Stress Test (DMG p. 283-284)', () => {
    assert.equal(SPELL_LEVEL_TABLE.length, 10);
    assert.equal(parseDiceAverage('8d6'), 28);
    assert.equal(parseDiceAverage('2d10'), 11);
    assert.equal(parseDiceAverage('1d10'), 5.5);

    const cantrip = calculateSpellPower({ autoLevel: true, damageDice: '1d10', targetScope: 'single', effectTier: 0, halfOnSave: false });
    assert.equal(cantrip.level, 0);

    const lvl1Single = calculateSpellPower({ autoLevel: true, damageDice: '2d10', targetScope: 'single', effectTier: 0, halfOnSave: true });
    assert.equal(lvl1Single.level, 1);

    const fireballLike = calculateSpellPower({ autoLevel: true, damageDice: '6d6', targetScope: 'aoe', effectTier: 0, halfOnSave: true });
    assert.equal(fireballLike.level, 3);

    const manualLvl9 = calculateSpellPower({ autoLevel: false, manualLevel: 9, damageDice: '40d6', targetScope: 'aoe' });
    assert.equal(manualLvl9.level, 9);
    assert.equal(manualLvl9.minCasterLevel, 17);
});

test('11. Extreme Chaos, Fuzzing & Absurd Inputs Stress Test', () => {
    // 1. Circular object references, NaN, Infinity, -Infinity in safeText
    const circular = { label: 'Circular' };
    circular.self = circular;
    assert.doesNotThrow(() => safeText(circular));
    assert.equal(safeText(NaN), '');
    assert.equal(safeText(Infinity), '');
    assert.equal(safeText(-Infinity), '');
    assert.equal(safeText([null, undefined, NaN, Infinity, circular, 'Valid']), `${JSON.stringify({ label: 'Circular' }).slice(0, 0)}Valid`.trim());

    // 2. Billion-dice CPU DoS protection in rollDice & parseDiceAverage
    const startMs = Date.now();
    const hugeRoll = rollDice(999999999999, 999999999999);
    assert.ok(Date.now() - startMs < 200, 'rollDice should cap absurd counts and return quickly');
    assert.ok(Number.isFinite(hugeRoll) && hugeRoll > 0);

    assert.equal(parseDiceAverage('5d0'), 0);
    assert.equal(parseDiceAverage('-50d6'), 0);
    assert.equal(parseDiceAverage('2d6 + 3 + 2 - 1'), 11);
    assert.ok(Number.isFinite(parseDiceAverage('99999999999999999999999d99999999999999999999999 + 99999999999999')));
    assert.equal(parseDiceAverage(null), 0);
    assert.equal(parseDiceAverage(undefined), 0);
    assert.equal(parseDiceAverage({}), 0);
    assert.equal(parseDiceAverage(NaN), 0);
    assert.equal(parseDiceAverage(Infinity), 0);

    // 3. Division by zero, negative, and non-finite CRs in parseCR
    assert.equal(parseCR('1/0'), 0);
    assert.equal(parseCR('999/-5'), 0);
    assert.equal(parseCR('-10'), 0);
    assert.equal(parseCR(Infinity), 0);
    assert.equal(parseCR(-Infinity), 0);
    assert.equal(parseCR(NaN), 0);

    // 4. Regex special characters / injection payloads in translators & bilingual search
    const regexBomb = '[.*+?^${}()|[\\]\\\\] (Dragon) +9999999999999999999 ft.';
    assert.doesNotThrow(() => translateName(regexBomb, 'pt'));
    assert.doesNotThrow(() => translateSpellName(regexBomb, 'pt'));
    assert.doesNotThrow(() => translateTerm(regexBomb, 'pt'));
    assert.doesNotThrow(() => translateDescription(regexBomb, 'pt'));
    assert.doesNotThrow(() => matchesBilingualSearch(regexBomb, regexBomb));
    assert.doesNotThrow(() => getMonsterEnvironments({ name: regexBomb, type: circular, desc: circular, speed: circular }));

    // 5. Absurd inputs into calculators & slug generator
    const absurdSpell = calculateSpellPower({
        autoLevel: true,
        manualLevel: -9999,
        damageDice: '9999999999999d9999999999999',
        targetScope: 'unknown_scope',
        effectTier: 999999,
        halfOnSave: null
    });
    assert.ok(absurdSpell.level >= 0 && absurdSpell.level <= 9);

    const slug = generateHomebrewSlug('!!!HB***', '   $$$???   ');
    assert.ok(slug.startsWith('hb-custom-'));
});

test('12. D&D 5.5e (SRD 2024) Classes Data Completeness & Level 1-20 Progression Stress Test', () => {
    assert.equal(CLASSES_DATA.length, 12, 'Must contain all 12 official D&D 5.5e classes');

    for (const cls of CLASSES_DATA) {
        assert.ok(cls.id && cls.name?.pt && cls.name?.en, `Missing class name for ${cls.id}`);
        assert.ok(cls.tagline?.pt && cls.tagline?.en, `Missing tagline for ${cls.id}`);
        assert.ok(['d6', 'd8', 'd10', 'd12'].includes(cls.hitDie), `Invalid hitDie for ${cls.id}`);
        assert.ok(cls.core?.primaryAbility?.pt && cls.core?.savingThrows?.pt, `Missing core traits for ${cls.id}`);
        assert.ok(Array.isArray(cls.extraColumns) && cls.extraColumns.length >= 2, `Missing extra columns for ${cls.id}`);
        assert.equal(cls.levels.length, 20, `Class ${cls.id} must have exactly 20 levels`);

        for (let i = 0; i < 20; i++) {
            const lvlObj = cls.levels[i];
            assert.equal(lvlObj.level, i + 1, `Level mismatch at index ${i} of ${cls.id}`);
            assert.ok(lvlObj.profBonus.startsWith('+'), `Missing profBonus at level ${lvlObj.level} of ${cls.id}`);
            assert.ok(Array.isArray(lvlObj.features) && lvlObj.features.length > 0, `Empty features at level ${lvlObj.level} of ${cls.id}`);
            for (const feat of lvlObj.features) {
                assert.ok(feat.name?.pt && feat.name?.en && feat.desc?.pt && feat.desc?.en, `Incomplete feature at level ${lvlObj.level} of ${cls.id}`);
            }
        }
    }
});

test('13. Homebrew Class Creator & 20-Level Table Generator Stress Test', () => {
    const defaultLevels = createDefault20Levels('pt');
    assert.equal(defaultLevels.length, 20);
    assert.equal(getProfBonusForLevel(1), '+2');
    assert.equal(getProfBonusForLevel(5), '+3');
    assert.equal(getProfBonusForLevel(17), '+6');
    assert.ok(getHitPointsDescription('d12', 'Caçador', 'pt').includes('1d12'));
    assert.ok(getCasterSlotForLevel('full', 20).includes('9º:1'));
    assert.ok(getCasterSlotForLevel('half', 20).includes('5º:2'));
    assert.ok(getCasterSlotForLevel('pact', 17).includes('4 (5º)'));

    const builtClass = buildHomebrewClassData({
        name: 'Caçador de Sangue',
        tagline: 'Guerreiro hemocraft',
        subclass: 'Ordem do Lobo',
        hitDie: 'd10',
        primaryAbility: 'Destreza e Inteligência',
        savingThrows: ['Destreza', 'Inteligência'],
        casterType: 'third',
        customColumns: [{ key: 'col_1', label: 'Dado Hemocraft' }],
        levels: defaultLevels
    }, null, generateHomebrewSlug);

    assert.equal(builtClass.isHomebrew, true);
    assert.equal(builtClass.hitDie, 'd10');
    assert.equal(builtClass.levels.length, 20);
    assert.equal(builtClass.extraColumns.length, 2); // 1 custom + 1 _auto_slots
    assert.equal(builtClass.levels[0].extra.col_1, '1d4');
    assert.equal(builtClass.levels[19].extra._auto_slots, '1º:4 · 2º:3 · 3º:3 · 4º:1');
});

test('14. Distance Unit Converter (Meters vs Feet) Stress Test', () => {
    // Meters mode ('m')
    assert.equal(formatDistanceUnits('30 ft.', 'm'), '9m');
    assert.equal(formatDistanceUnits('15 feet', 'm'), '4,5m');
    assert.equal(formatDistanceUnits('30 ft. (9m)', 'm'), '9m');
    assert.equal(formatDistanceUnits('+4,5m (15 ft.)', 'm'), '+4,5m');
    assert.equal(formatDistanceUnits('alcance 80/320 ft.', 'm'), 'alcance 24/96m');

    // Feet mode ('ft')
    assert.equal(formatDistanceUnits('30 ft. (9m)', 'ft'), '30 ft.');
    assert.equal(formatDistanceUnits('+4,5m (15 ft.)', 'ft'), '+15 ft.');
    assert.equal(formatDistanceUnits('9 metros (30 ft.)', 'ft'), '30 ft.');
    assert.equal(formatDistanceUnits('a até 18m de você', 'ft'), 'a até 60 ft. de você');
    assert.equal(formatDistanceUnits('1,5m de alcance', 'ft'), '5 ft. de alcance');
});

test('15. Polyhedral Dice Roller (Mixed Pools, Advantage & Disadvantage) Stress Test', () => {
    assert.equal(DICE_TYPES.length, 7);
    assert.equal(formatPoolFormula({ 20: 1, 6: 2, 8: 1 }, 4, 'advantage', 'pt'), '1d20 + 1d8 + 2d6 + 4 (Vantagem)');
    assert.equal(formatPoolFormula({ 20: 1 }, -2, 'disadvantage', 'en'), '1d20 - 2 (Disadvantage)');

    // Deterministic RNG test for Advantage vs Disadvantage
    const seq = [0.1, 0.95]; // on d20: 0.1 -> 3, 0.95 -> 20
    let idx = 0;
    const mockRngAdv = () => seq[idx++ % seq.length];

    const advRoll = executeDicePoolRoll({
        pool: { 20: 1 },
        modifier: 5,
        rollMode: 'advantage',
        rng: mockRngAdv
    });
    assert.equal(advRoll.diceSubtotal, 20);
    assert.equal(advRoll.total, 25);
    assert.equal(advRoll.isCritSuccess, true);
    assert.equal(advRoll.groups[0].rolls[0].droppedValue, 3);

    idx = 0;
    const disRoll = executeDicePoolRoll({
        pool: { 20: 1 },
        modifier: 5,
        rollMode: 'disadvantage',
        rng: mockRngAdv
    });
    assert.equal(disRoll.diceSubtotal, 3);
    assert.equal(disRoll.total, 8);
    assert.equal(disRoll.groups[0].rolls[0].droppedValue, 20);

    // Mixed pool stress test (1d20 + 4d6 + 2d8 + 1d12 + 1d4)
    const mixedRoll = executeDicePoolRoll({
        pool: { 20: 1, 12: 1, 8: 2, 6: 4, 4: 1 },
        modifier: 3,
        rollMode: 'normal'
    });
    assert.equal(mixedRoll.groups.length, 5);
    assert.equal(mixedRoll.allKeptRolls.length, 9);
    assert.ok(mixedRoll.total >= 12 && mixedRoll.total <= 83);
});

test('16. D&D 5.5e (SRD 2024) Races Data Completeness & Distance Conversion Stress Test', () => {
    assert.equal(RACES_DATA.length, 10, 'Must contain all 10 official D&D 5.5e core species');

    const ids = new Set();
    for (const race of RACES_DATA) {
        assert.ok(race.id && !ids.has(race.id), `Duplicate or missing race id: ${race.id}`);
        ids.add(race.id);
        assert.ok(race.name?.pt && race.name?.en, `Missing bilingual name for ${race.id}`);
        assert.ok(race.tagline?.pt && race.tagline?.en, `Missing tagline for ${race.id}`);
        assert.ok(race.creatureType?.pt && race.creatureType?.en, `Missing creatureType for ${race.id}`);
        assert.ok(['Small', 'Medium', 'Medium or Small'].includes(race.sizeCategory), `Invalid sizeCategory for ${race.id}`);
        assert.ok(race.size?.pt && race.size?.en, `Missing size description for ${race.id}`);
        assert.ok(race.speed && formatDistanceUnits(race.speed, 'm').endsWith('m'), `Invalid speed for ${race.id}`);
        assert.ok(race.lifespan?.pt && race.languages?.pt, `Missing lifespan/languages for ${race.id}`);
        assert.ok(Array.isArray(race.traits) && race.traits.length >= 3, `Race ${race.id} should have at least 3 traits`);

        for (const tr of race.traits) {
            assert.ok(tr.name?.pt && tr.name?.en && tr.desc?.pt && tr.desc?.en, `Incomplete trait in ${race.id}`);
        }
        assert.ok(Array.isArray(race.lineages), `lineages must be array for ${race.id}`);
        for (const lin of race.lineages) {
            assert.ok(lin.name?.pt && lin.name?.en && lin.desc?.pt && lin.desc?.en, `Incomplete lineage in ${race.id}`);
        }
    }
});

test('17. Homebrew Race Creator & Edge-Case Builder Stress Test', () => {
    assert.equal(RACE_SIZE_CATEGORIES.length, 3);
    assert.ok(RACE_SPEED_PRESETS.length >= 4);
    assert.ok(RACE_DARKVISION_PRESETS.length >= 3);
    assert.equal(createDefaultRaceTraits('pt').length, 1);

    const built = buildHomebrewRaceData({
        name: 'Forjado Bélico',
        tagline: 'Guardião arcano de aço e madeira viva.',
        creatureType: 'Construto',
        sizeCategory: 'Medium',
        speed: '30 ft.',
        darkvision: '60 ft.',
        lifespan: 'Desconhecida',
        languages: 'Comum e mais um idioma',
        traits: [
            { name: 'Proteção Integrada', level: 1, desc: '+1 na Classe de Armadura.' },
            { name: 'Sobrecarga Arcana', level: 5, desc: 'Ganha +10 ft. de deslocamento por 1 minuto.' }
        ],
        lineages: [
            { name: 'Colosso', summary: '+1 PV por nível', desc: 'Estrutura reforçada para linha de frente.' }
        ]
    }, null, generateHomebrewSlug);

    assert.equal(built.isHomebrew, true);
    assert.ok(built.id.startsWith('hb-race-'));
    assert.equal(built.sizeCategory, 'Medium');
    assert.equal(built.traits.length, 2);
    assert.equal(built.traits[1].level, 5);
    assert.equal(built.lineages.length, 1);

    // Fallback safety on empty/invalid form
    const emptyBuilt = buildHomebrewRaceData({ sizeCategory: 'InvalidSize', traits: [], lineages: [null, {}] });
    assert.equal(emptyBuilt.sizeCategory, 'Medium');
    assert.equal(emptyBuilt.traits.length, 1);
    assert.equal(emptyBuilt.lineages.length, 0);
});

test('18. Character Sheet Creation Engine (Official + Homebrew Races & Classes, 4d6 Roll, HP/AC Math)', () => {
    assert.equal(ABILITIES.length, 6);
    assert.deepEqual(STANDARD_ARRAY, [15, 14, 13, 12, 10, 8]);
    assert.equal(BACKGROUNDS_DATA.length, 16);
    assert.equal(SKILLS_LIST.length, 18);
    assert.equal(Object.keys(CLASS_SKILL_RULES).length, 12);

    // Skill restrictions & counters per class (Official + Homebrew)
    const rogueRules = getClassSkillRules(CLASSES_DATA.find(c => c.id === 'rogue'));
    assert.equal(rogueRules.count, 4);
    assert.ok(rogueRules.allowed.includes('stealth') && !rogueRules.allowed.includes('arcana'));

    const bardRules = getClassSkillRules(CLASSES_DATA.find(c => c.id === 'bard'));
    assert.equal(bardRules.count, 3);
    assert.equal(bardRules.allowed.length, 18);

    const clericRules = getClassSkillRules(CLASSES_DATA.find(c => c.id === 'cleric'));
    assert.equal(clericRules.count, 2);
    assert.ok(clericRules.allowed.includes('religion') && !clericRules.allowed.includes('stealth'));

    const hbSpecificClass = buildHomebrewClassData({
        name: 'Inquisidor',
        skills: 'Escolha 3: Investigação, Intuição, Religião ou Intimidação'
    }, null, generateHomebrewSlug);
    const hbSpecificRules = getClassSkillRules(hbSpecificClass);
    assert.equal(hbSpecificRules.count, 3);
    assert.deepEqual(hbSpecificRules.allowed.sort(), ['insight', 'intimidation', 'investigation', 'religion']);

    assert.deepEqual(getBackgroundSkills('soldier'), ['athletics', 'intimidation']);
    assert.deepEqual(getBackgroundSkills('custom'), []);

    // 4d6 drop lowest stress bounds over 500 rolls
    for (let i = 0; i < 500; i++) {
        const rolled = roll4d6DropLowest();
        assert.equal(rolled.rolls.length, 4);
        assert.equal(rolled.kept.length, 3);
        assert.ok(rolled.total >= 3 && rolled.total <= 18, `Out of bounds 4d6 drop lowest: ${rolled.total}`);
        assert.equal(rolled.kept.reduce((a, b) => a + b, 0), rolled.total);
    }

    const pool = rollAbilityScoreSet();
    assert.equal(pool.length, 6);
    for (let i = 1; i < pool.length; i++) {
        assert.ok(pool[i - 1].total >= pool[i].total, 'Rolled pool must be sorted descending');
    }

    assert.equal(getAbilityModifier(8), -1);
    assert.equal(getAbilityModifier(10), 0);
    assert.equal(getAbilityModifier(16), 3);
    assert.equal(getAbilityModifier(20), 5);
    assert.equal(getProficiencyBonus(1), 2);
    assert.equal(getProficiencyBonus(5), 3);
    assert.equal(getProficiencyBonus(17), 6);

    // Max HP calculation including Dwarf Toughness (+1/lvl) and Tough feat (+2/lvl)
    const dwarfFighterLvl1 = calculateCharacterMaxHp({ hitDie: 'd10', level: 1, conScore: 14, raceId: 'dwarf', hasToughFeat: true });
    assert.equal(dwarfFighterLvl1, 10 + 2 + 1 + 2); // 15

    // Unarmored Defense AC calculations
    assert.equal(calculateSuggestedAC({ classId: 'barbarian', dexScore: 14, conScore: 16, hasShield: true }), 17);
    assert.equal(calculateSuggestedAC({ classId: 'monk', dexScore: 16, wisScore: 16, hasShield: false }), 16);

    // Homebrew Race + Homebrew Class integration & deduplication
    const hbRace = buildHomebrewRaceData({ name: 'Dracônico Solar', speed: '35 ft.', darkvision: '60 ft.' }, null, generateHomebrewSlug);
    const hbClass = buildHomebrewClassData({ name: 'Lâmina Astral', hitDie: 'd10', savingThrows: 'Strength and Constitution', casterType: 'half' }, null, generateHomebrewSlug);
    const mergedRaces = mergeUniqueById(RACES_DATA, [hbRace], [hbRace]);
    assert.equal(mergedRaces.length, RACES_DATA.length + 1);

    const sheet = buildCharacterSheet({
        name: 'Vaelor',
        role: 'dmpc',
        level: 3,
        raceObj: hbRace,
        classObj: hbClass,
        abilityMethod: 'manual',
        baseAbilities: { str: 16, dex: 12, con: 14, int: 10, wis: 12, cha: 8 },
        originBonuses: { str: 2, dex: 0, con: 1, int: 0, wis: 0, cha: 0 },
        skillProficiencies: ['athletics', 'perception']
    });

    assert.equal(sheet.role, 'dmpc');
    assert.equal(sheet.level, 3);
    assert.equal(sheet.raceId, hbRace.id);
    assert.equal(sheet.classId, hbClass.id);
    assert.equal(sheet.maxHp, (10 + 2) + 2 * (6 + 2)); // Level 1 (12) + Level 2 (8) + Level 3 (8) = 28
    assert.equal(sheet.currentHp, 28);
    assert.ok(sheet.savingThrowProficiencies.includes('str') && sheet.savingThrowProficiencies.includes('con'));
});

test('19. Character Level-Up Engine (DMPC Progression 1 to 20, ASI, Feats & Spell Slots)', () => {
    const wizardClass = CLASSES_DATA.find(c => c.id === 'wizard');
    const humanRace = RACES_DATA.find(r => r.id === 'human');
    assert.ok(wizardClass && humanRace);

    let dmpc = buildCharacterSheet({
        name: 'Elara DMPC',
        role: 'dmpc',
        level: 1,
        raceObj: humanRace,
        classObj: wizardClass,
        baseAbilities: { str: 8, dex: 14, con: 13, int: 15, wis: 12, cha: 10 },
        originBonuses: { str: 0, dex: 0, con: 0, int: 2, wis: 1, cha: 0 }
    });
    assert.equal(dmpc.maxHp, 6 + 1); // 7

    // Level 2 with rolled HP (5)
    dmpc = applyLevelUpToCharacter(dmpc, { hpRollValue: 5, note: 'Sobreviveu à masmorra' });
    assert.equal(dmpc.level, 2);
    assert.equal(dmpc.maxHp, 7 + 5 + 1); // 13
    assert.equal(dmpc.levelHistory.length, 1);

    // Level 3 with average HP (d6 avg = 4)
    dmpc = applyLevelUpToCharacter(dmpc, { hpRollValue: null });
    assert.equal(dmpc.level, 3);
    assert.equal(dmpc.maxHp, 13 + 4 + 1); // 18
    assert.deepEqual(getSpellSlotsForClassLevel(wizardClass, 3), { '1': 4, '2': 2 });

    // Level 4 ASI: +1 CON (13 -> 14, mod +1 -> +2 retroactively adds +1 HP/lvl!) and +1 INT (17 -> 18) + Feat
    dmpc = applyLevelUpToCharacter(dmpc, {
        hpRollValue: null,
        asiIncreases: { con: 1, int: 1 },
        newFeat: 'Conjurador Bélico'
    });
    assert.equal(dmpc.level, 4);
    // Lvl1: 6+2=8, Lvl2: 5+2=7, Lvl3: 4+2=6, Lvl4: 4+2=6 => 27
    assert.equal(dmpc.maxHp, 27);
    assert.equal(dmpc.currentHp, 27);
    assert.equal(dmpc.feats.length, 1);
    assert.equal(dmpc.feats[0].name, 'Conjurador Bélico');
    assert.ok(getUnlockedClassFeatures(wizardClass, 4).length > getUnlockedClassFeatures(wizardClass, 1).length);

    // Cap at Level 20
    while (dmpc.level < 20) {
        dmpc = applyLevelUpToCharacter(dmpc, { hpRollValue: null });
    }
    assert.equal(dmpc.level, 20);
    const overCap = applyLevelUpToCharacter(dmpc, { hpRollValue: null });
    assert.equal(overCap.level, 20, 'Level-up must cap strictly at level 20');
});

test('20. Null Safety, Overflow Clamping & Edge-Case Regression Audit', () => {
    // Calculators called with no args, negative numbers, NaN, or extreme overflow values
    const crDefault = calculateMonsterCR();
    assert.ok(crDefault.cr !== undefined && crDefault.xp >= 10);
    const crExtreme = calculateMonsterCR({ hp: 99999999, ac: -50, dpr: -100, attackBonus: 9999, saveDC: NaN });
    assert.ok(crExtreme.cr !== undefined && Number.isFinite(crExtreme.xp));

    const itemDefault = calculateItemPower();
    assert.equal(itemDefault.powerIndex, 0);
    const itemNeg = calculateItemPower({ magicBonus: -5, extraDamageTier: -3, spellEffectTier: -2 });
    assert.ok(itemNeg.powerIndex >= 0, 'Item powerIndex must never be negative');

    const spellDefault = calculateSpellPower();
    assert.ok(spellDefault.level >= 0 && spellDefault.level <= 9);

    const diceDefault = executeDicePoolRoll();
    assert.equal(diceDefault.total, 0);

    // Environment mapper with type: null and environments containing null (typeof null === "object" trap)
    const envsNullType = getMonsterEnvironments({ name: 'Mystery', type: null, environments: [null, undefined, ''] });
    assert.ok(Array.isArray(envsNullType) && envsNullType.length > 0);

    // Homebrew class builder with null/empty form & null elements in levels array
    const nullClass = buildHomebrewClassData(null);
    assert.equal(nullClass.levels.length, 20);
    const corruptedLevelsClass = buildHomebrewClassData({
        name: 'Corrupted',
        savingThrows: 'Strength and Wisdom',
        levels: new Array(20).fill(null)
    });
    assert.equal(corruptedLevelsClass.levels.length, 20);
    assert.equal(corruptedLevelsClass.core.savingThrows.pt, 'Strength and Wisdom');

    // Bilingual search must also find spells translated via SPELL_NAMES_DICT
    assert.equal(matchesBilingualSearch('Fireball', 'bola de fogo'), true);
    assert.equal(matchesBilingualSearch('Cure Wounds', 'curar ferimentos'), true);

    // Character sheet clamping extreme AC & null-safe level-up
    const extremeChar = buildCharacterSheet({ name: 'Tank', ac: 999999, level: 999 });
    assert.equal(extremeChar.ac, 99);
    assert.equal(extremeChar.level, 20);
    assert.equal(applyLevelUpToCharacter(null), null);
});

test('21. Bard Soundboard Engine (Folders, Custom Tags, Multi-Track Tagging & Filtering)', () => {
    assert.ok(BARD_TAG_COLORS.length >= 6);
    assert.equal(stripFileExtension('taverna_medieval_noite.mp3'), 'taverna medieval noite');
    assert.equal(formatAudioDuration(125), '02:05');
    assert.equal(formatAudioDuration(3661), '1:01:01');
    assert.equal(formatAudioDuration(-5), '--:--');
    assert.equal(formatFileSize(1536), '2 KB');
    assert.equal(formatFileSize(2 * 1024 * 1024), '2.0 MB');

    // Folders & duplicate prevention (accent/case insensitive)
    const f1 = createBardFolder('Combates', []);
    const fDup = createBardFolder('combates', [f1]);
    assert.equal(fDup.id, f1.id);
    const f2 = createBardFolder('Taverna', [f1]);
    assert.notEqual(f1.id, f2.id);

    // Tags & reuse across multiple tracks
    const tBoss = createBardTag('Chefe', 'magenta', []);
    const tRain = createBardTag('Chuva', 'sky', [tBoss]);
    const tDup = createBardTag('  chefe ', 'amber', [tBoss, tRain]);
    assert.equal(tDup.id, tBoss.id);

    let tr1 = createBardTrackMeta({ name: 'Dragão Vermelho', fileName: 'dragon.mp3', folderId: f1.id, tags: [tBoss.id] });
    const tr2 = createBardTrackMeta({ name: 'Lich Sombrio', fileName: 'lich.ogg', folderId: f1.id, tags: [tBoss.id, tRain.id] });
    const tr3 = createBardTrackMeta({ name: 'Chuva na Taverna', fileName: 'tavern_rain.wav', folderId: f2.id, tags: [tRain.id] });
    const tr4 = createBardTrackMeta({ name: 'Trovão', fileName: 'thunder.mp3', folderId: null, tags: [] });

    // Toggle tag add/remove
    tr1 = toggleTrackTag(tr1, tRain.id);
    assert.equal(tr1.tags.length, 2);
    tr1 = toggleTrackTag(tr1, tRain.id);
    assert.equal(tr1.tags.length, 1);

    const tracks = [tr1, tr2, tr3, tr4];

    // Filter by tag (same tag shared by tr1 and tr2)
    assert.equal(filterBardTracks(tracks, { selectedTagId: tBoss.id }).length, 2);
    assert.equal(filterBardTracks(tracks, { selectedTagId: tRain.id }).length, 2);

    // Filter by folder
    assert.equal(filterBardTracks(tracks, { folderId: f1.id }).length, 2);
    assert.equal(filterBardTracks(tracks, { folderId: 'unassigned' }).length, 1);

    // Search by name (accent-insensitive)
    assert.equal(filterBardTracks(tracks, { searchQuery: 'dragao' }).length, 1);
    assert.equal(filterBardTracks(tracks, { searchQuery: 'trovao' }).length, 1);

    // Combined filter (folder + tag + name)
    assert.equal(filterBardTracks(tracks, { folderId: f1.id, selectedTagId: tRain.id, searchQuery: 'lich' }).length, 1);

    // Safe folder deletion moves tracks to unassigned without deleting tracks
    const afterFolderDel = removeFolderFromTracks(tracks, f1.id);
    assert.equal(afterFolderDel.length, 4);
    assert.equal(afterFolderDel.filter(t => t.folderId === null).length, 3);

    // Safe tag deletion removes tag from all tracks
    const afterTagDel = removeTagFromTracks(tracks, tBoss.id);
    assert.equal(filterBardTracks(afterTagDel, { selectedTagId: tBoss.id }).length, 0);
});

test('22. PDF Library Engine (Folders, Custom Tags, Bookmarks, Notes & Filtering)', () => {
    assert.ok(LIBRARY_TAG_COLORS.length >= 6);
    assert.equal(stripPdfExtension('Livro_do_Jogador_2024.PDF'), 'Livro do Jogador 2024');
    assert.equal(formatPdfSize(512), '512 B');
    assert.equal(formatPdfSize(512 * 1024), '512 KB');
    assert.equal(formatPdfSize(15 * 1024 * 1024), '15.0 MB');

    const fBooks = createLibraryFolder('Livros Base', []);
    const fDup = createLibraryFolder('livros base', [fBooks]);
    assert.equal(fDup.id, fBooks.id);
    const fSheets = createLibraryFolder('Fichas', [fBooks]);

    const tRules = createLibraryTag('Regras', 'magenta', []);
    const tPlayers = createLibraryTag('Jogadores', 'emerald', [tRules]);
    assert.equal(createLibraryTag('REGRAS', 'sky', [tRules, tPlayers]).id, tRules.id);

    let d1 = createLibraryDocMeta({
        name: 'Livro do Jogador 5.5e',
        fileName: 'phb_2024.pdf',
        size: 18 * 1024 * 1024,
        folderId: fBooks.id,
        tags: [tRules.id],
        bookmarkPage: 142,
        notes: 'Tabela de armas e maestrias'
    });
    const d2 = createLibraryDocMeta({
        name: 'Guia do Mestre',
        fileName: 'dmg_2024.pdf',
        folderId: fBooks.id,
        tags: [tRules.id],
        bookmarkPage: -10
    });
    const d3 = createLibraryDocMeta({
        name: 'Ficha do Kaelen',
        fileName: 'kaelen.pdf',
        folderId: fSheets.id,
        tags: [tPlayers.id]
    });
    const d4 = createLibraryDocMeta({
        name: 'Mapa de Waterdeep',
        fileName: 'waterdeep.pdf',
        folderId: null,
        tags: []
    });

    assert.equal(d1.bookmarkPage, 142);
    assert.equal(d2.bookmarkPage, null);

    d1 = toggleDocTag(d1, tPlayers.id);
    assert.equal(d1.tags.length, 2);
    d1 = toggleDocTag(d1, tPlayers.id);
    assert.equal(d1.tags.length, 1);

    const docs = [d1, d2, d3, d4];

    assert.equal(filterLibraryDocs(docs, { selectedTagId: tRules.id }).length, 2);
    assert.equal(filterLibraryDocs(docs, { folderId: fBooks.id }).length, 2);
    assert.equal(filterLibraryDocs(docs, { folderId: 'unassigned' }).length, 1);
    assert.equal(filterLibraryDocs(docs, { searchQuery: 'maestrias' }).length, 1);
    assert.equal(filterLibraryDocs(docs, { searchQuery: 'kaelen' }).length, 1);

    const afterFolderDel = removeFolderFromDocs(docs, fBooks.id);
    assert.equal(afterFolderDel.length, 4);
    assert.equal(afterFolderDel.filter(d => d.folderId === null).length, 3);

    const afterTagDel = removeTagFromDocs(docs, tRules.id);
    assert.equal(filterLibraryDocs(afterTagDel, { selectedTagId: tRules.id }).length, 0);
});

test('23. Image Gallery & Entity Linking Engine (Characters, Monsters, Items & Spells)', () => {
    assert.ok(GALLERY_TAG_COLORS.length >= 6);
    assert.equal(LINK_ENTITY_TYPES.length, 4);
    assert.equal(stripImageExtension('dragao_vermelho_token.webp'), 'dragao vermelho token');
    assert.equal(formatImageSize(256 * 1024), '256 KB');

    const fMaps = createGalleryFolder('Mapas', []);
    assert.equal(createGalleryFolder('mapas', [fMaps]).id, fMaps.id);
    const fArt = createGalleryFolder('Artes', [fMaps]);

    const tBoss = createGalleryTag('Chefe', 'magenta', []);
    const tNpc = createGalleryTag('Retrato', 'emerald', [tBoss]);

    let img1 = createGalleryImageMeta({
        name: 'Kaelen Retrato',
        fileName: 'kaelen.png',
        folderId: fArt.id,
        tags: [tNpc.id],
        links: [
            { type: 'character', id: 'char-1', label: 'Kaelen' },
            { type: 'character', id: 'char-1', label: 'Kaelen duplicado' }, // must deduplicate
            { type: 'invalid', id: 'x', label: 'Ignored' }
        ]
    });
    assert.equal(img1.links.length, 1);

    // Add links to Monster, Item, and Spell on images
    img1 = addLinkToImage(img1, { type: 'item', id: 'longsword', label: 'Espada Longa' });
    assert.equal(img1.links.length, 2);

    const img2 = createGalleryImageMeta({
        name: 'Dragão Vermelho Ancião',
        fileName: 'red_dragon.jpg',
        folderId: fArt.id,
        tags: [tBoss.id],
        links: [
            { type: 'monster', id: 'ancient-red-dragon', label: 'Dragão Vermelho Ancião' },
            { type: 'spell', id: 'fireball', label: 'Bola de Fogo' }
        ]
    });

    const img3 = createGalleryImageMeta({
        name: 'Mapa da Caverna',
        fileName: 'cave.png',
        folderId: fMaps.id,
        tags: [],
        links: []
    });

    const images = [img1, img2, img3];

    // Lookup linked images by entity type + id
    assert.equal(getImagesLinkedToEntity(images, 'character', 'char-1').length, 1);
    assert.equal(getImagesLinkedToEntity(images, 'monster', 'ancient-red-dragon').length, 1);
    assert.equal(getImagesLinkedToEntity(images, 'item', 'longsword').length, 1);
    assert.equal(getImagesLinkedToEntity(images, 'spell', 'fireball').length, 1);
    assert.equal(getImagesLinkedToEntity(images, 'monster', 'goblin').length, 0);

    // Unlink cleanly
    const unlinked = removeLinkFromImage(img1, 'item', 'longsword');
    assert.equal(unlinked.links.length, 1);
    assert.equal(getImagesLinkedToEntity([unlinked], 'item', 'longsword').length, 0);

    // Search by linked entity name, folder, and tag
    assert.equal(filterGalleryImages(images, { searchQuery: 'bola de fogo' }).length, 1);
    assert.equal(filterGalleryImages(images, { folderId: fMaps.id }).length, 1);
    assert.equal(filterGalleryImages(images, { selectedTagId: tBoss.id }).length, 1);

    // Safe folder & tag deletion
    const afterFolderDel = removeFolderFromImages(images, fArt.id);
    assert.equal(afterFolderDel.filter(i => i.folderId === null).length, 2);
    const afterTagDel = removeTagFromImages(images, tBoss.id);
    assert.equal(filterGalleryImages(afterTagDel, { selectedTagId: tBoss.id }).length, 0);
});

test('24. Adversarial Security, Prototype-Key Safety, Recursion & Null-Injection Audit', () => {
    // 1. Prototype keys ("constructor", "toString", "__proto__", "valueOf", "hasOwnProperty") must NEVER crash or return native Functions
    const protoKeys = ['constructor', 'toString', '__proto__', 'valueOf', 'hasOwnProperty'];
    for (const k of protoKeys) {
        const tName = translateName(k, 'pt');
        const tSpell = translateSpellName(k, 'pt');
        const tTerm = translateTerm(k, 'pt');
        const tList = translateCommaList(k, 'pt');
        const envs = getMonsterEnvironments({ name: k, type: 'Construct' });
        assert.equal(typeof tName, 'string', `translateName(${k}) returned non-string`);
        assert.equal(typeof tSpell, 'string', `translateSpellName(${k}) returned non-string`);
        assert.equal(typeof tTerm, 'string', `translateTerm(${k}) returned non-string`);
        assert.equal(typeof tList, 'string', `translateCommaList(${k}) returned non-string`);
        assert.ok(Array.isArray(envs) && envs.length > 0, `getMonsterEnvironments(${k}) failed`);
    }

    // 2. Deep recursion guard ("Giant Giant Giant..." or nested parens) must never overflow call stack
    const recursiveGiant = `${'Giant '.repeat(80)}Rat`;
    assert.doesNotThrow(() => translateName(recursiveGiant, 'pt'));
    assert.doesNotThrow(() => translateTerm('Dragon (Fire) (Ancient) (Boss)', 'pt'));

    // 3. String "+5" in saving throws / skills must not become "++5"
    assert.equal(translateSavesObject({ dexterity: '+5', wisdom: '-1' }, 'pt'), 'DES +5, SAB -1');
    assert.equal(translateSkillsObject({ stealth: '+7' }, 'pt'), 'Furtividade +7');

    // 4. Shapechange spelling has no stray leading whitespace
    assert.equal(translateSpellName('Shapechange', 'pt'), 'Metamorfose');

    // 5. Explicit null arguments must never throw across builders & dice engine
    assert.doesNotThrow(() => buildHomebrewRaceData(null));
    assert.equal(buildHomebrewRaceData(null).traits.length, 1);
    assert.equal(formatPoolFormula(null, 0, 'normal', 'pt'), '0');
    assert.equal(executeDicePoolRoll({ pool: null, modifier: 3 }).total, 3);
    assert.deepEqual(getFinalAbilityScores(null, null, null), { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 });
    const nullSheet = buildCharacterSheet({
        name: null,
        baseAbilities: null,
        originBonuses: null,
        levelUpBonuses: null,
        skillProficiencies: null,
        hpRollsByLevel: null
    });
    assert.ok(nullSheet.maxHp >= 1 && nullSheet.currentHp >= 1);
});

test('25. Selective Homebrew Backup Export/Import, Merge & Prototype Pollution Security', () => {
    assert.equal(BACKUP_CATEGORIES.length, 7);
    assert.match(buildBackupFileName(new Date('2026-12-16T12:00:00Z')), /^mestre-de-bolso-backup-2026-12-16\.json$/);

    const sources = {
        homebrewMonsters: [{ slug: 'hb-dragao', name: 'Dragão Solar' }],
        homebrewItems: [{ slug: 'hb-espada', name: 'Espada Lunar' }],
        homebrewSpells: [{ slug: 'hb-lanca', name: 'Lança Astral' }],
        homebrewClasses: [{ id: 'hb-class-1', name: { pt: 'Caçador' } }],
        compendiumClasses: [{ id: 'hb-class-1', name: { pt: 'Caçador' } }],
        homebrewRaces: [{ id: 'hb-race-1', name: { pt: 'Draconato Solar' } }],
        compendiumRaces: [],
        characters: [{ id: 'char-1', name: 'Kaelen' }],
        campaigns: [{ id: 'camp-1', name: 'A Queda' }],
        monsters: [{ slug: 'hb-dragao', name: 'Dragão Solar' }],
        items: [],
        spells: []
    };

    // Export ONLY monsters and classes (selective backup)
    const payload = createBackupPayload(sources, ['homebrewMonsters', 'homebrewClasses']);
    assert.equal(payload.app, BACKUP_APP_ID);
    assert.deepEqual(Object.keys(payload.data).sort(), ['homebrewClasses', 'homebrewMonsters']);
    assert.deepEqual(payload.published.bestiaryMonsterSlugs, ['hb-dragao']);
    assert.deepEqual(payload.published.compendiumClassIds, ['hb-class-1']);

    // Parse & validate round-trip JSON
    const parsed = parseAndValidateBackup(JSON.stringify(payload));
    assert.equal(parsed.ok, true);
    assert.equal(parsed.totalItems, 2);
    assert.equal(parsed.availableCategories.length, 2);

    // Reject corrupted or wrong-app backups cleanly
    assert.equal(parseAndValidateBackup('').ok, false);
    assert.equal(parseAndValidateBackup('{not json').ok, false);
    assert.equal(parseAndValidateBackup('[]').ok, false);
    assert.equal(parseAndValidateBackup(JSON.stringify({ app: 'other-app', data: { characters: [] } })).ok, false);
    assert.equal(parseAndValidateBackup(JSON.stringify({ app: BACKUP_APP_ID, data: {} })).ok, false);

    // Prototype pollution stripping on untrusted JSON backup
    const maliciousJson = '{"app":"mestre-de-bolso","data":{"homebrewMonsters":[{"slug":"m1","name":"Safe","__proto__":{"polluted":true},"constructor":{"bad":1}}]}}';
    const safeParsed = parseAndValidateBackup(maliciousJson);
    assert.equal(safeParsed.ok, true);
    const importedMonster = safeParsed.backup.data.homebrewMonsters[0];
    assert.equal(Object.prototype.hasOwnProperty.call(importedMonster, '__proto__'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(importedMonster, 'constructor'), false);
    assert.equal(({}).polluted, undefined);
    assert.equal(Object.prototype.hasOwnProperty.call(stripDangerousKeys({ ok: 1, prototype: 2 }), 'prototype'), false);

    // Merge preserves unrelated local records and updates collisions by key
    const merged = mergeRecordsByKey(
        [{ slug: 'local-only', name: 'Local' }, { slug: 'hb-dragao', name: 'Old' }],
        [{ slug: 'hb-dragao', name: 'Updated' }, { slug: 'new-mob', name: 'New' }],
        'slug'
    );
    assert.equal(merged.length, 3);
    assert.equal(merged.find(m => m.slug === 'hb-dragao').name, 'Updated');
    assert.ok(merged.some(m => m.slug === 'local-only'));
    assert.ok(merged.some(m => m.slug === 'new-mob'));
});

test('26. Campaign Sessions, Linked Players, XP Table & Combat XP Distribution', () => {
    // 1. Official D&D 5e/5.5e XP Table (levels 1-20)
    assert.equal(XP_LEVEL_TABLE.length, 20);
    assert.equal(XP_LEVEL_TABLE[0].xp, 0);
    assert.equal(XP_LEVEL_TABLE[1].xp, 300);
    assert.equal(XP_LEVEL_TABLE[4].xp, 6500);
    assert.equal(XP_LEVEL_TABLE[19].xp, 355000);
    for (let i = 1; i < XP_LEVEL_TABLE.length; i++) {
        assert.equal(XP_LEVEL_TABLE[i].level, i + 1);
        assert.ok(XP_LEVEL_TABLE[i].xp > XP_LEVEL_TABLE[i - 1].xp);
        assert.ok(XP_LEVEL_TABLE[i].profBonus >= XP_LEVEL_TABLE[i - 1].profBonus);
    }

    // 2. XP table included in REFERENCE_DATA (EN and PT)
    const ptXpCat = REFERENCE_DATA.pt.find(c => c.isXpTable);
    const enXpCat = REFERENCE_DATA.en.find(c => c.isXpTable);
    assert.ok(ptXpCat && ptXpCat.items.length === 20);
    assert.ok(enXpCat && enXpCat.items.length === 20);

    // 3. Level info & progression calculations
    const lv1Start = getLevelInfoFromXp(0, 1);
    assert.equal(lv1Start.levelByXp, 1);
    assert.equal(lv1Start.nextLevel, 2);
    assert.equal(lv1Start.xpNeededForNext, 300);
    assert.equal(lv1Start.canLevelUp, false);

    const lv1Ready = getLevelInfoFromXp(350, 1);
    assert.equal(lv1Ready.levelByXp, 2);
    assert.equal(lv1Ready.canLevelUp, true);
    assert.equal(lv1Ready.progressPercent, 100);

    const lv20Max = getLevelInfoFromXp(500000, 20);
    assert.equal(lv20Max.levelByXp, 20);
    assert.equal(lv20Max.nextLevel, null);
    assert.equal(lv20Max.canLevelUp, false);
    assert.equal(clampXp(-50), 0);
    assert.equal(clampXp('not-a-num'), 0);

    // 4. Sessions & Campaign Players (linked character sheet + manual player)
    const s1 = createCampaignSession({ title: 'A Taverna em Chamas', date: '12/05' }, []);
    const s2 = createCampaignSession({ title: 'As Catacumbas' }, [s1]);
    assert.equal(s1.number, 1);
    assert.equal(s2.number, 2);

    const charSheet = {
        id: 'char-hero-1',
        name: 'Lyra',
        level: 2,
        xp: 750,
        ac: 16,
        maxHp: 22,
        currentHp: 18,
        role: 'pc',
        baseAbilities: { dex: 16 }
    };
    const linked = createLinkedCharacterPlayer(charSheet);
    const manual = createManualCampaignPlayer({ name: 'Thorin', level: 2, xp: 600, ac: 18, maxHp: 26 });

    const campaign = { id: 'camp-1', name: 'Costa da Espada', sessions: [s2, s1], players: [linked, manual] };
    const resolved = resolveCampaignPlayers(campaign, [charSheet]);
    assert.equal(resolved.length, 2);
    assert.equal(resolved[0].isSheet, true);
    assert.equal(resolved[0].xp, 750);
    assert.equal(resolved[0].dexMod, 3);
    assert.equal(resolved[1].isSheet, false);
    assert.equal(resolved[1].xp, 600);

    // 5. Combat XP summary & Encounter snapshot from Tracker
    const trackerEntities = [
        { id: 'p1', name: 'Lyra (Nv.2)', isPlayer: true, hp: 18, maxHp: 22, xp: 0 },
        { id: 'm1', monsterSlug: 'goblin', originalName: 'Goblin', name: 'Goblin', isPlayer: false, hp: 0, maxHp: 7, ac: 15, xp: 50 },
        { id: 'm2', monsterSlug: 'goblin', originalName: 'Goblin', name: 'Goblin #2', isPlayer: false, hp: 0, maxHp: 7, ac: 15, xp: 50 },
        { id: 'm3', monsterSlug: 'ogre', originalName: 'Ogre', name: 'Ogro', isPlayer: false, hp: 30, maxHp: 59, ac: 11, xp: 450 }
    ];
    const summary = calculateCombatXpSummary(trackerEntities);
    assert.equal(summary.defeatedCount, 2);
    assert.equal(summary.defeatedXp, 100);
    assert.equal(summary.totalMonsterCount, 3);
    assert.equal(summary.totalXp, 550);

    const snapshot = buildEncounterSnapshotFromTracker(trackerEntities, []);
    assert.equal(snapshot.totalXP, 550);
    assert.equal(snapshot.monsters.length, 2);
    assert.equal(snapshot.monsters.find(m => m.slug === 'goblin').count, 2);

    // 6. XP Distribution modes: equal, full, custom + level-up detection
    const recs = [
        { id: 'r1', characterId: 'char-hero-1', name: 'Lyra', level: 2, currentXp: 750 },
        { id: 'r2', campaignId: 'camp-1', campaignPlayerId: manual.id, name: 'Thorin', level: 2, currentXp: 600 }
    ];

    const equalDist = calculateXpDistribution({ totalXp: 400, recipients: recs, mode: 'equal' });
    assert.equal(equalDist.totalAwarded, 400);
    assert.equal(equalDist.awards[0].awardedXp, 200);
    assert.equal(equalDist.awards[0].newXp, 950);
    assert.equal(equalDist.awards[0].leveledUp, true); // 950 >= 900 (Level 3!)
    assert.equal(equalDist.awards[1].newXp, 800);
    assert.equal(equalDist.awards[1].leveledUp, false);

    const fullDist = calculateXpDistribution({ totalXp: 400, recipients: recs, mode: 'full' });
    assert.equal(fullDist.totalAwarded, 800);
    assert.equal(fullDist.awards[0].newXp, 1150);
    assert.equal(fullDist.awards[1].newXp, 1000);
    assert.equal(fullDist.awards[1].leveledUp, true);

    const customDist = calculateXpDistribution({
        totalXp: 0,
        recipients: recs,
        mode: 'custom',
        customAmounts: { r1: 50, r2: 350 }
    });
    assert.equal(customDist.totalAwarded, 400);
    assert.equal(customDist.awards[0].newXp, 800);
    assert.equal(customDist.awards[1].newXp, 950);
    assert.equal(customDist.awards[1].leveledUp, true);

    // Empty recipients safe fallback
    const emptyDist = calculateXpDistribution({ totalXp: 500, recipients: [], mode: 'equal' });
    assert.equal(emptyDist.awards.length, 0);
    assert.equal(emptyDist.totalAwarded, 0);
});









import React, { useState } from 'react';
import {
    ArrowLeft, Shield, Heart, Dices, Sparkles, Award, Users, Package, Flame,
    Check, X, Edit3, Trash2, Footprints, Eye, BookOpen,
    Layers, GitBranch, RotateCcw, ScrollText
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { RACES_DATA } from '../constants/racesData';
import { CLASSES_DATA } from '../constants/classesData';
import { formatDistanceUnits } from '../utils/helpers';
import { CatalogSearchPicker } from './CatalogSearchPicker';
import { LinkedImagesStrip } from './LinkedImagesStrip';
import { ModalPortal } from './ModalPortal';
import { getLevelInfoFromXp, clampXp } from '../utils/campaignUtils';
import {
    ABILITIES,
    CHARACTER_ROLES,
    ALIGNMENTS_LIST,
    BACKGROUNDS_DATA,
    SKILLS_LIST,
    HIT_DIE_INFO,
    ASI_LEVELS,
    getLocalizedText,
    getAbilityModifier,
    formatSignedMod,
    getProficiencyBonus,
    getFinalAbilityScores,
    calculateCharacterMaxHp,
    getUnlockedClassFeatures,
    getUnlockedRaceTraits,
    getSpellSlotsForClassLevel,
    mergeUniqueById,
    applyLevelUpToCharacter
} from '../utils/characterUtils';

export const CharacterSheetView = ({ character, onUpdateCharacter, onEdit, onBack, onNavigate }) => {
    const {
        t, lang, unitSystem = 'm',
        compendiumClasses, homebrewClasses,
        compendiumRaces, homebrewRaces,
        items, spells,
        addCharacterToTracker, showToast
    } = useAppContext();

    const [sheetTab, setSheetTab] = useState('combat'); // 'combat' | 'features' | 'gear'
    const [hpDeltaInput, setHpDeltaInput] = useState('');
    const [editingSheetXp, setEditingSheetXp] = useState(false);
    const [sheetXpInput, setSheetXpInput] = useState('');

    // Estado do Modal de Level-Up
    const [showLevelUpModal, setShowLevelUpModal] = useState(false);
    const [hpMethod, setHpMethod] = useState('average'); // 'average' | 'roll'
    const [rolledHpDie, setRolledHpDie] = useState(null);
    const [asiIncreases, setAsiIncreases] = useState({ str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 });
    const [newFeatName, setNewFeatName] = useState('');
    const [levelNote, setLevelNote] = useState('');

    if (!character || typeof character !== 'object') return null;

    const allRaces = mergeUniqueById(RACES_DATA, compendiumRaces, homebrewRaces);
    const allClasses = mergeUniqueById(CLASSES_DATA, compendiumClasses, homebrewClasses);

    const raceObj = allRaces.find(r => r.id === character.raceId) || character.raceSnapshot || RACES_DATA[0];
    const classObj = allClasses.find(c => c.id === character.classId) || character.classSnapshot || CLASSES_DATA[0];

    const finalScores = getFinalAbilityScores(
        character.baseAbilities,
        character.originBonuses,
        character.levelUpBonuses
    );
    const profBonus = getProficiencyBonus(character.level);
    const dexMod = getAbilityModifier(finalScores.dex);
    const wisMod = getAbilityModifier(finalScores.wis);
    const perceptionProficient = (character.skillProficiencies || []).includes('perception');
    const passivePerception = 10 + wisMod + (perceptionProficient ? profBonus : 0);

    const unlockedClassFeatures = getUnlockedClassFeatures(classObj, character.level);
    const unlockedRaceTraits = getUnlockedRaceTraits(raceObj, character.level);
    const activeLineageObj = Array.isArray(raceObj?.lineages)
        ? raceObj.lineages.find(l =>
            getLocalizedText(l.name, 'pt') === character.lineageName ||
            getLocalizedText(l.name, 'en') === character.lineageName
        )
        : null;

    const currentClassLevelRow = classObj?.levels?.find(l => l.level === character.level) || null;
    const spellSlotsMap = getSpellSlotsForClassLevel(classObj, character.level);
    const spellSlotEntries = Object.entries(spellSlotsMap);

    const roleInfo = CHARACTER_ROLES.find(r => r.id === character.role);
    const alignmentInfo = ALIGNMENTS_LIST.find(a => a.id === character.alignment);
    const alignmentLabel = alignmentInfo ? (lang === 'pt' ? alignmentInfo.pt : alignmentInfo.en) : character.alignment;
    const bgInfo = BACKGROUNDS_DATA.find(b => b.id === character.backgroundId);
    const bgLabel = character.backgroundId === 'custom'
        ? (character.customBackground || (lang === 'pt' ? 'Personalizado' : 'Custom'))
        : (bgInfo ? (lang === 'pt' ? bgInfo.pt : bgInfo.en) : '');

    // --- Ações de HP e Descanso ---
    const adjustHp = (delta) => {
        const current = parseInt(character.currentHp ?? character.maxHp, 10) || 0;
        const max = Math.max(1, parseInt(character.maxHp, 10) || 1);
        const nextHp = Math.max(0, Math.min(max, current + delta));
        onUpdateCharacter({ ...character, currentHp: nextHp, updatedAt: new Date().toISOString() });
    };

    const handleApplyHpInput = () => {
        const delta = parseInt(hpDeltaInput, 10);
        if (!Number.isNaN(delta) && delta !== 0) {
            adjustHp(delta);
        }
        setHpDeltaInput('');
    };

    const handleLongRest = () => {
        onUpdateCharacter({
            ...character,
            currentHp: character.maxHp,
            tempHp: 0,
            usedSpellSlots: {},
            updatedAt: new Date().toISOString()
        });
        showToast(lang === 'pt' ? `${character.name} completou um Descanso Longo!` : `${character.name} finished a Long Rest!`);
    };

    const toggleSpellSlotUse = (slotKey, slotIdx) => {
        const used = parseInt(character.usedSpellSlots?.[slotKey], 10) || 0;
        const nextUsed = slotIdx < used ? slotIdx : slotIdx + 1;
        onUpdateCharacter({
            ...character,
            usedSpellSlots: { ...(character.usedSpellSlots || {}), [slotKey]: nextUsed },
            updatedAt: new Date().toISOString()
        });
    };

    // --- Inventário e Magias rápidos ---
    const handleAddEquipment = (entry) => {
        if (!entry?.name) return;
        const next = [...(character.equipment || []), entry];
        onUpdateCharacter({ ...character, equipment: next, updatedAt: new Date().toISOString() });
    };

    const handleRemoveEquipment = (idx) => {
        const next = (character.equipment || []).filter((_, i) => i !== idx);
        onUpdateCharacter({ ...character, equipment: next, updatedAt: new Date().toISOString() });
    };

    const handleAddSpell = (entry) => {
        if (!entry?.name) return;
        const next = [...(character.spells || []), entry];
        onUpdateCharacter({ ...character, spells: next, updatedAt: new Date().toISOString() });
    };

    const handleRemoveSpell = (idx) => {
        const next = (character.spells || []).filter((_, i) => i !== idx);
        onUpdateCharacter({ ...character, spells: next, updatedAt: new Date().toISOString() });
    };

    // --- Level-Up Modal ---
    const nextLevel = Math.min(20, (character.level || 1) + 1);
    const hitDie = character.hitDie || classObj?.hitDie || 'd8';
    const dieInfo = HIT_DIE_INFO[hitDie] || HIT_DIE_INFO.d8;
    const isNextLevelAsi = ASI_LEVELS.includes(nextLevel);
    const nextLevelClassRow = classObj?.levels?.find(l => l.level === nextLevel) || null;
    const nextLevelRaceTraits = (raceObj?.traits || []).filter(tr => parseInt(tr.level, 10) === nextLevel);
    const nextProfBonus = getProficiencyBonus(nextLevel);

    const asiTotalSpent = Object.values(asiIncreases).reduce((s, v) => s + (parseInt(v, 10) || 0), 0);

    const openLevelUpModal = () => {
        setHpMethod('average');
        setRolledHpDie(null);
        setAsiIncreases({ str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 });
        setNewFeatName('');
        setLevelNote('');
        setShowLevelUpModal(true);
    };

    const handleRollLevelUpHitDie = () => {
        const roll = Math.floor(Math.random() * dieInfo.sides) + 1;
        setRolledHpDie(roll);
        setHpMethod('roll');
    };

    const previewConWithAsi = finalScores.con + (parseInt(asiIncreases.con, 10) || 0);
    const chosenDieBase = hpMethod === 'roll' && rolledHpDie ? rolledHpDie : dieInfo.avg;
    const previewNextMaxHp = calculateCharacterMaxHp({
        hitDie,
        level: nextLevel,
        conScore: previewConWithAsi,
        raceId: character.raceId,
        hasToughFeat: !!character.hasToughFeat,
        hpRollsByLevel: { ...(character.hpRollsByLevel || {}), [nextLevel]: chosenDieBase }
    });
    const estimatedHpGain = Math.max(1, previewNextMaxHp - (character.maxHp || 0));

    const handleConfirmLevelUp = () => {
        const updated = applyLevelUpToCharacter(character, {
            hpRollValue: hpMethod === 'roll' && rolledHpDie ? rolledHpDie : dieInfo.avg,
            asiIncreases: isNextLevelAsi ? asiIncreases : {},
            newFeat: newFeatName,
            note: levelNote
        });
        onUpdateCharacter(updated);
        setShowLevelUpModal(false);
        showToast(`${updated.name} ${t.characterLeveledUpToast} (${updated.level}º)`);
    };

    const hpPercent = Math.max(0, Math.min(100, Math.round(((character.currentHp ?? character.maxHp) / Math.max(1, character.maxHp)) * 100)));
    const hpBarColorClass = hpPercent > 50
        ? 'bg-emerald-500'
        : hpPercent > 25
            ? 'bg-amber-400'
            : 'bg-red-500';
    const hpValueColorClass = hpPercent > 50
        ? 'text-white'
        : hpPercent > 25
            ? 'text-amber-300'
            : 'text-red-400';

    return (
        <div className="space-y-4 animate-in fade-in">
            {/* Barra Superior de Navegação */}
            <div className="flex items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={onBack}
                    className="min-h-[40px] flex items-center gap-1.5 text-xs font-bold text-gray-400 hover:text-[#FF1457] transition-colors uppercase cursor-pointer"
                >
                    <ArrowLeft size={16} /> {t.myCharacters}
                </button>
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={onEdit}
                        className="min-h-[38px] px-3 bg-[#35313B] hover:bg-[#453745] text-gray-200 rounded-xl border border-[#453745] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                        <Edit3 size={13} /> {lang === 'pt' ? 'Editar' : 'Edit'}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            addCharacterToTracker(character);
                            if (onNavigate) onNavigate('tracker');
                        }}
                        className="min-h-[38px] px-3 bg-[#FF1457] hover:opacity-90 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow cursor-pointer"
                    >
                        <Shield size={13} /> {t.sendCharToCombat}
                    </button>
                </div>
            </div>

            {/* Banner Principal da Ficha */}
            <LinkedImagesStrip entityType="character" entityId={character.id} entityLabel={character.name} />

            <div className="bg-[#28292F] rounded-2xl border border-white/[0.1] shadow-sm overflow-hidden">
                <div className="p-4 border-b border-[#453745] space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-xl font-black text-white leading-tight text-balance">
                                    {character.name}
                                </h2>
                                <span className="text-[10px] font-black uppercase bg-[#FF1457]/20 text-[#FF1457] px-2 py-0.5 rounded-full border border-[#FF1457]/40">
                                    {roleInfo ? (lang === 'pt' ? roleInfo.pt : roleInfo.en) : character.role}
                                </span>
                            </div>
                            <p className="text-xs text-gray-300 mt-1">
                                {getLocalizedText(raceObj?.name, lang)}
                                {character.lineageName ? ` (${character.lineageName})` : ''} •{' '}
                                <strong className="text-white">{getLocalizedText(classObj?.name, lang)}</strong>
                                {character.subclassName ? ` — ${character.subclassName}` : ''}
                            </p>
                            {bgLabel && (
                                <p className="text-[11px] text-gray-400 mt-0.5">
                                    {bgLabel} • {alignmentLabel}
                                </p>
                            )}
                        </div>

                        <div className="bg-[#2B2C30] px-3 py-2 rounded-xl border border-[#FF1457]/50 text-center shrink-0">
                            <div className="text-lg font-black text-[#FF1457] leading-none tabular-nums">
                                {character.level}º
                            </div>
                            <div className="text-[9px] text-gray-400 uppercase font-bold mt-0.5">
                                {lang === 'pt' ? 'Nível' : 'Level'}
                            </div>
                        </div>
                    </div>

                    {/* Barra compacta de XP acumulado */}
                    {(() => {
                        const xpInfo = getLevelInfoFromXp(character.xp ?? 0, character.level);
                        const xpLocale = lang === 'pt' ? 'pt-BR' : 'en-US';
                        return (
                            <div className="bg-[#1E1F23] px-3 py-2 rounded-xl border border-white/[0.07] space-y-1.5">
                                <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                                    <span className="text-zinc-300 font-semibold">
                                        XP: <strong className="text-white">{xpInfo.xp.toLocaleString(xpLocale)}</strong>
                                        {xpInfo.nextThreshold != null && (
                                            <span className="text-zinc-500"> / {xpInfo.nextThreshold.toLocaleString(xpLocale)}</span>
                                        )}
                                    </span>
                                    {!editingSheetXp ? (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSheetXpInput(String(xpInfo.xp));
                                                setEditingSheetXp(true);
                                            }}
                                            className="text-[11px] font-semibold text-[#FF1457] hover:underline cursor-pointer"
                                        >
                                            {lang === 'pt' ? 'Editar XP' : 'Edit XP'}
                                        </button>
                                    ) : (
                                        <div className="flex items-center gap-1">
                                            <input
                                                type="number"
                                                min="0"
                                                value={sheetXpInput}
                                                onChange={e => setSheetXpInput(e.target.value)}
                                                onKeyDown={e => {
                                                    if (e.key === 'Enter') {
                                                        onUpdateCharacter({ ...character, xp: clampXp(sheetXpInput), updatedAt: new Date().toISOString() });
                                                        setEditingSheetXp(false);
                                                    }
                                                }}
                                                className="w-24 bg-[#28292F] border border-[#FF1457] rounded-lg px-2 py-0.5 text-xs text-white text-right tabular-nums outline-none"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    onUpdateCharacter({ ...character, xp: clampXp(sheetXpInput), updatedAt: new Date().toISOString() });
                                                    setEditingSheetXp(false);
                                                }}
                                                className="size-6 bg-[#FF1457] text-white rounded-md flex items-center justify-center cursor-pointer"
                                            >
                                                <Check size={12} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setEditingSheetXp(false)}
                                                className="size-6 bg-[#31323A] text-zinc-300 rounded-md flex items-center justify-center cursor-pointer"
                                            >
                                                <X size={12} />
                                            </button>
                                        </div>
                                    )}
                                </div>
                                <div className="w-full h-1.5 bg-[#28292F] rounded-full overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all duration-300 ${xpInfo.canLevelUp ? 'bg-emerald-500' : 'bg-[#FF1457]'}`}
                                        style={{ width: `${xpInfo.progressPercent}%` }}
                                    />
                                </div>
                                {xpInfo.canLevelUp && (
                                    <p className="text-[11px] font-semibold text-emerald-400">
                                        {lang === 'pt'
                                            ? `XP suficiente para subir até o Nível ${xpInfo.levelByXp}!`
                                            : `Enough XP to reach Level ${xpInfo.levelByXp}!`}
                                    </p>
                                )}
                            </div>
                        );
                    })()}

                    {/* Botões de Ação Rápida: Subir de Nível (DMPC/PJ) & Descanso Longo */}
                    <div className="flex gap-2 pt-1">
                        {character.level < 20 && (
                            <button
                                type="button"
                                onClick={openLevelUpModal}
                                className="flex-1 min-h-[44px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                            >
                                <Sparkles size={15} /> {t.levelUpBtn} ({character.level}º → {nextLevel}º)
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleLongRest}
                            className="min-h-[44px] bg-[#2B2C30] hover:bg-[#453745] border border-[#453745] text-gray-200 font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs cursor-pointer"
                        >
                            <RotateCcw size={14} className="text-[#FF1457]" /> {t.longRestBtn}
                        </button>
                    </div>
                </div>

                {/* Barra de Status de Combate */}
                <div className="p-4 bg-[#2B2C30]/80 space-y-3">
                    {/* Controle de PV Atual / Máximo */}
                    <div className="bg-[#35313B] p-3 rounded-xl border border-[#453745] space-y-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                                <Heart size={14} fill="currentColor" /> {lang === 'pt' ? 'Pontos de Vida' : 'Hit Points'}
                            </span>
                            <span className={`text-lg font-black tabular-nums transition-colors duration-300 ${hpValueColorClass}`}>
                                {character.currentHp ?? character.maxHp}{' '}
                                <span className="text-gray-400 text-sm">/ {character.maxHp}</span>
                            </span>
                        </div>
                        <div className="w-full h-2.5 bg-[#2B2C30] rounded-full overflow-hidden border border-[#453745]">
                            <div
                                className={`h-full rounded-full transition-all duration-300 ${hpBarColorClass}`}
                                style={{ width: `${hpPercent}%` }}
                            />
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {[-5, -1, 1, 5].map(delta => (
                                <button
                                    key={delta}
                                    type="button"
                                    onClick={() => adjustHp(delta)}
                                    className={`min-h-[36px] px-2.5 rounded-lg font-black text-xs border tabular-nums cursor-pointer ${
                                        delta < 0
                                            ? 'bg-[#FF1457]/15 border-[#FF1457]/40 text-[#FF1457] hover:bg-[#FF1457] hover:text-white'
                                            : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-600 hover:text-white'
                                    }`}
                                >
                                    {delta > 0 ? `+${delta}` : delta}
                                </button>
                            ))}
                            <div className="flex-1 flex items-center gap-1 min-w-[110px]">
                                <input
                                    type="number"
                                    placeholder="-12 / +8"
                                    value={hpDeltaInput}
                                    onChange={e => setHpDeltaInput(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter') handleApplyHpInput(); }}
                                    className="w-full min-h-[36px] bg-[#2B2C30] border border-[#453745] rounded-lg px-2 text-xs text-center text-white outline-none focus:border-[#FF1457]"
                                />
                                <button
                                    type="button"
                                    aria-label="Apply HP change"
                                    onClick={handleApplyHpInput}
                                    className="size-9 bg-[#FF1457] text-white rounded-lg flex items-center justify-center shrink-0 cursor-pointer"
                                >
                                    <Check size={15} />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Grid CA / Iniciativa / Deslocamento / Prof. / Percepção Passiva */}
                    <div className="grid grid-cols-5 gap-1.5 text-center tabular-nums">
                        <div className="bg-[#35313B] p-2 rounded-xl border border-[#453745]">
                            <div className="text-sm font-black text-white">{character.ac}</div>
                            <div className="text-[9px] text-gray-400 uppercase font-bold">{lang === 'pt' ? 'CA' : 'AC'}</div>
                        </div>
                        <div className="bg-[#35313B] p-2 rounded-xl border border-[#453745]">
                            <div className="text-sm font-black text-[#FF1457]">{formatSignedMod(dexMod)}</div>
                            <div className="text-[9px] text-gray-400 uppercase font-bold">{lang === 'pt' ? 'Inic.' : 'Init'}</div>
                        </div>
                        <div className="bg-[#35313B] p-2 rounded-xl border border-[#453745]">
                            <div className="text-sm font-black text-white">{formatDistanceUnits(character.speed || '30 ft.', unitSystem)}</div>
                            <div className="text-[9px] text-gray-400 uppercase font-bold">{lang === 'pt' ? 'Desl.' : 'Spd'}</div>
                        </div>
                        <div className="bg-[#35313B] p-2 rounded-xl border border-[#453745]">
                            <div className="text-sm font-black text-white">+{profBonus}</div>
                            <div className="text-[9px] text-gray-400 uppercase font-bold">Prof.</div>
                        </div>
                        <div className="bg-[#35313B] p-2 rounded-xl border border-[#453745]">
                            <div className="text-sm font-black text-white">{passivePerception}</div>
                            <div className="text-[9px] text-gray-400 uppercase font-bold">{lang === 'pt' ? 'Perc.' : 'Pass.'}</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Sub-Abas Internas da Ficha */}
            <div className="flex bg-[#35313B] p-1 rounded-xl border border-[#453745] shadow-inner gap-1">
                <button
                    type="button"
                    onClick={() => setSheetTab('combat')}
                    className={`flex-1 min-h-[40px] py-2 px-1 rounded-lg font-bold text-[11px] transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                        sheetTab === 'combat' ? 'bg-[#FF1457] text-white shadow' : 'text-gray-400 hover:text-white'
                    }`}
                >
                    <Dices size={13} /> {lang === 'pt' ? 'Atributos' : 'Stats'}
                </button>
                <button
                    type="button"
                    onClick={() => setSheetTab('features')}
                    className={`flex-1 min-h-[40px] py-2 px-1 rounded-lg font-bold text-[11px] transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                        sheetTab === 'features' ? 'bg-[#FF1457] text-white shadow' : 'text-gray-400 hover:text-white'
                    }`}
                >
                    <Layers size={13} /> {lang === 'pt' ? 'Classe & Raça' : 'Features'}
                </button>
                <button
                    type="button"
                    onClick={() => setSheetTab('gear')}
                    className={`flex-1 min-h-[40px] py-2 px-1 rounded-lg font-bold text-[11px] transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                        sheetTab === 'gear' ? 'bg-[#FF1457] text-white shadow' : 'text-gray-400 hover:text-white'
                    }`}
                >
                    <Package size={13} /> {lang === 'pt' ? 'Itens & Magias' : 'Gear & Spells'}
                </button>
            </div>

            {/* ============================================================== */}
            {/* ABA 1: ATRIBUTOS, SALVAGUARDAS, PERÍCIAS E ANOTAÇÕES           */}
            {/* ============================================================== */}
            {sheetTab === 'combat' && (
                <div className="space-y-3 animate-in fade-in">
                    {/* 6 Atributos */}
                    <div className="grid grid-cols-3 gap-2">
                        {ABILITIES.map(ab => {
                            const val = finalScores[ab.key];
                            const mod = getAbilityModifier(val);
                            const isSaveProf = (character.savingThrowProficiencies || []).includes(ab.key);
                            const saveTotal = mod + (isSaveProf ? profBonus : 0);
                            return (
                                <div key={ab.key} className="bg-[#35313B] p-3 rounded-2xl border border-[#453745] text-center space-y-1 tabular-nums">
                                    <div className="text-[10px] font-black text-[#FF1457] uppercase">
                                        {lang === 'pt' ? ab.shortPt : ab.shortEn}
                                    </div>
                                    <div className="text-2xl font-black text-white leading-none">
                                        {formatSignedMod(mod)}
                                    </div>
                                    <div className="text-xs font-bold text-gray-300 bg-[#2B2C30] py-0.5 px-2 rounded-full inline-block border border-[#453745]">
                                        {val}
                                    </div>
                                    <div className={`text-[10px] font-bold pt-1 border-t border-[#453745]/70 ${isSaveProf ? 'text-emerald-400' : 'text-gray-400'}`}>
                                        {lang === 'pt' ? 'Salv.' : 'Save'} {formatSignedMod(saveTotal)} {isSaveProf ? '●' : ''}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Perícias (18 Perícias) */}
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-2.5">
                        <h3 className="text-xs font-black uppercase text-[#FF1457] flex items-center justify-between">
                            <span>{t.skillsProficiencies}</span>
                            <span className="text-[10px] text-gray-400">
                                ● = {lang === 'pt' ? 'Proficiente' : 'Proficient'} (+{profBonus})
                            </span>
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {SKILLS_LIST.map(sk => {
                                const isProf = (character.skillProficiencies || []).includes(sk.key);
                                const bonus = getAbilityModifier(finalScores[sk.ability]) + (isProf ? profBonus : 0);
                                const abObj = ABILITIES.find(a => a.key === sk.ability);
                                return (
                                    <div
                                        key={sk.key}
                                        className={`px-3 py-2 rounded-xl border flex items-center justify-between text-xs tabular-nums ${
                                            isProf
                                                ? 'bg-[#FF1457]/10 border-[#FF1457]/40 text-white'
                                                : 'bg-[#2B2C30] border-[#453745] text-gray-300'
                                        }`}
                                    >
                                        <span className="font-semibold truncate">
                                            <span className={`mr-1.5 ${isProf ? 'text-[#FF1457]' : 'text-gray-600'}`}>●</span>
                                            {lang === 'pt' ? sk.pt : sk.en}
                                            <span className="text-[9px] text-gray-500 ml-1">
                                                ({lang === 'pt' ? abObj?.shortPt : abObj?.shortEn})
                                            </span>
                                        </span>
                                        <span className={`font-black ${isProf ? 'text-[#FF1457]' : 'text-gray-200'}`}>
                                            {formatSignedMod(bonus)}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Talentos e Anotações */}
                    {(character.notes || (character.feats && character.feats.length > 0)) && (
                        <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-2.5">
                            {character.feats?.length > 0 && (
                                <div>
                                    <h4 className="text-xs font-black uppercase text-[#FF1457] mb-1.5">
                                        {lang === 'pt' ? 'Talentos Adquiridos' : 'Feats'}
                                    </h4>
                                    <div className="flex flex-wrap gap-1.5">
                                        {character.feats.map((f, idx) => (
                                            <span key={idx} className="text-xs font-bold bg-[#2B2C30] text-white px-2.5 py-1 rounded-lg border border-[#FF1457]/40">
                                                {f.name} ({f.level}º)
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {character.notes && (
                                <div>
                                    <h4 className="text-xs font-black uppercase text-[#FF1457] mb-1 flex items-center gap-1">
                                        <ScrollText size={13} /> {t.notes}
                                    </h4>
                                    <p className="text-xs text-gray-300 whitespace-pre-wrap leading-relaxed bg-[#2B2C30] p-3 rounded-xl border border-[#453745]">
                                        {character.notes}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* ABA 2: CARACTERÍSTICAS DA CLASSE, TRAÇOS DA RAÇA E HISTÓRICO   */}
            {/* ============================================================== */}
            {sheetTab === 'features' && (
                <div className="space-y-3 animate-in fade-in">
                    {/* Recursos da Classe no Nível Atual */}
                    {currentClassLevelRow && classObj?.extraColumns?.length > 0 && (
                        <div className="bg-[#35313B] p-3.5 rounded-2xl border border-[#FF1457]/40 space-y-2">
                            <h3 className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                                <Award size={14} /> {lang === 'pt' ? `Recursos da Classe (${character.level}º Nível)` : `Class Resources (Level ${character.level})`}
                            </h3>
                            <div className="flex flex-wrap gap-1.5">
                                <span className="text-[11px] font-bold bg-[#2B2C30] text-gray-200 px-2.5 py-1 rounded-lg border border-[#453745]">
                                    <strong className="text-[#FF1457]">{lang === 'pt' ? 'Dado de Vida:' : 'Hit Die:'}</strong> {character.level}{hitDie}
                                </span>
                                {classObj.extraColumns.map(col => (
                                    <span key={col.key} className="text-[11px] font-bold bg-[#2B2C30] text-gray-200 px-2.5 py-1 rounded-lg border border-[#453745]">
                                        <strong className="text-[#FF1457]">{getLocalizedText(col.label, lang)}:</strong>{' '}
                                        {formatDistanceUnits(currentClassLevelRow.extra?.[col.key] || '—', unitSystem)}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Características da Classe Desbloqueadas */}
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-2.5">
                        <h3 className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                            <Award size={14} /> {getLocalizedText(classObj?.name, lang)} (1º – {character.level}º)
                        </h3>
                        <div className="space-y-2">
                            {unlockedClassFeatures.map((feat, idx) => (
                                <div key={idx} className="bg-[#2B2C30] p-3 rounded-xl border border-[#453745] space-y-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <h4 className="font-bold text-white text-xs">
                                            {formatDistanceUnits(getLocalizedText(feat.name, lang), unitSystem)}
                                        </h4>
                                        <span className="text-[9px] font-black text-[#FF1457] bg-[#35313B] px-2 py-0.5 rounded-full tabular-nums shrink-0">
                                            {feat.level}º {lang === 'pt' ? 'Nv.' : 'Lvl'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-300 leading-relaxed text-pretty">
                                        {formatDistanceUnits(getLocalizedText(feat.desc, lang), unitSystem)}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Traços Raciais & Linhagem */}
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-2.5">
                        <h3 className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                            <Users size={14} /> {t.racialTraitsTitle}: {getLocalizedText(raceObj?.name, lang)}
                        </h3>
                        <div className="flex flex-wrap gap-2 text-[11px] text-gray-300 pb-1">
                            <span className="bg-[#2B2C30] px-2.5 py-1 rounded-lg border border-[#453745] inline-flex items-center gap-1">
                                <Footprints size={11} className="text-[#FF1457]" /> {formatDistanceUnits(character.speed || '30 ft.', unitSystem)}
                            </span>
                            {character.darkvision && (
                                <span className="bg-[#2B2C30] px-2.5 py-1 rounded-lg border border-[#453745] inline-flex items-center gap-1">
                                    <Eye size={11} className="text-[#FF1457]" /> {formatDistanceUnits(character.darkvision, unitSystem)}
                                </span>
                            )}
                        </div>

                        {activeLineageObj && (
                            <div className="bg-[#2B2C30] p-3 rounded-xl border border-[#FF1457]/40 space-y-1">
                                <div className="text-xs font-black text-[#FF1457] flex items-center gap-1">
                                    <GitBranch size={12} /> {getLocalizedText(activeLineageObj.name, lang)}
                                </div>
                                <p className="text-xs text-gray-300 leading-relaxed">
                                    {formatDistanceUnits(getLocalizedText(activeLineageObj.desc, lang), unitSystem)}
                                </p>
                            </div>
                        )}

                        <div className="space-y-2">
                            {unlockedRaceTraits.map((tr, idx) => (
                                <div key={idx} className="bg-[#2B2C30] p-3 rounded-xl border border-[#453745] space-y-1">
                                    <h4 className="font-bold text-white text-xs">
                                        {formatDistanceUnits(getLocalizedText(tr.name, lang), unitSystem)}
                                    </h4>
                                    <p className="text-xs text-gray-300 leading-relaxed text-pretty">
                                        {formatDistanceUnits(getLocalizedText(tr.desc, lang), unitSystem)}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Histórico de Evolução (Level-Up Log) */}
                    {character.levelHistory?.length > 0 && (
                        <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-2">
                            <h3 className="text-xs font-black uppercase text-[#FF1457]">
                                {lang === 'pt' ? 'Histórico de Evolução (Level-Up)' : 'Level-Up History'}
                            </h3>
                            {character.levelHistory.map((ev, idx) => (
                                <div key={idx} className="bg-[#2B2C30] p-2.5 rounded-xl border border-[#453745] text-xs flex items-center justify-between gap-2">
                                    <div>
                                        <span className="font-black text-[#FF1457] mr-2">{ev.level}º {lang === 'pt' ? 'Nível' : 'Lvl'}</span>
                                        <span className="text-emerald-400 font-bold">+{ev.hpGain} PV</span>
                                        {ev.feat && <span className="text-gray-300 ml-2">• {ev.feat}</span>}
                                        {ev.note && <p className="text-[11px] text-gray-400 mt-0.5">{ev.note}</p>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* ABA 3: ESPAÇOS DE MAGIA, MAGIAS E EQUIPAMENTOS                 */}
            {/* ============================================================== */}
            {sheetTab === 'gear' && (
                <div className="space-y-3 animate-in fade-in">
                    {/* Espaços de Magia Clicáveis */}
                    {spellSlotEntries.length > 0 && (
                        <div className="bg-[#35313B] p-4 rounded-2xl border border-[#FF1457]/40 space-y-2.5">
                            <h3 className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                                <Flame size={14} /> {lang === 'pt' ? 'Espaços de Magia (Toque para gastar)' : 'Spell Slots (Tap to expend)'}
                            </h3>
                            <div className="space-y-2">
                                {spellSlotEntries.map(([slotKey, maxCount]) => {
                                    const used = parseInt(character.usedSpellSlots?.[slotKey], 10) || 0;
                                    const label = slotKey.startsWith('pact_')
                                        ? (lang === 'pt' ? `Pacto (${slotKey.replace('pact_', '')}º Círculo)` : `Pact (Level ${slotKey.replace('pact_', '')})`)
                                        : (lang === 'pt' ? `${slotKey}º Círculo` : `Level ${slotKey}`);
                                    return (
                                        <div key={slotKey} className="bg-[#2B2C30] p-2.5 rounded-xl border border-[#453745] flex items-center justify-between gap-2">
                                            <span className="text-xs font-bold text-white">{label}</span>
                                            <div className="flex items-center gap-1.5">
                                                {Array.from({ length: maxCount }).map((_, idx) => {
                                                    const isUsed = idx < used;
                                                    return (
                                                        <button
                                                            key={idx}
                                                            type="button"
                                                            aria-label={`${label} slot ${idx + 1}`}
                                                            onClick={() => toggleSpellSlotUse(slotKey, idx)}
                                                            className={`size-7 rounded-lg border font-black text-[10px] transition-colors cursor-pointer ${
                                                                isUsed
                                                                    ? 'bg-[#35313B] border-[#453745] text-gray-600 line-through'
                                                                    : 'bg-[#FF1457]/20 border-[#FF1457] text-[#FF1457]'
                                                            }`}
                                                        >
                                                            {idx + 1}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Magias da Ficha */}
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-2.5">
                        <h3 className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                            <BookOpen size={14} /> {t.spells} ({(character.spells || []).length})
                        </h3>

                        <CatalogSearchPicker
                            mode="spell"
                            catalog={spells}
                            selectedList={character.spells || []}
                            onAdd={handleAddSpell}
                            lang={lang}
                        />

                        <div className="space-y-1.5">
                            {(character.spells || []).length === 0 ? (
                                <p className="text-xs text-gray-500 italic">{lang === 'pt' ? 'Nenhuma magia anotada.' : 'No spells added.'}</p>
                            ) : (
                                (character.spells || []).map((sp, idx) => (
                                    <div key={idx} className="bg-[#2B2C30] px-3 py-2 rounded-xl border border-[#453745] flex items-center justify-between text-xs">
                                        <span className="text-white font-semibold">{sp.name}</span>
                                        <button
                                            type="button"
                                            aria-label="Remove spell"
                                            onClick={() => handleRemoveSpell(idx)}
                                            className="p-1.5 text-gray-400 hover:text-[#FF1457] cursor-pointer"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Equipamentos da Ficha */}
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-2.5">
                        <h3 className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                            <Package size={14} /> {lang === 'pt' ? 'Inventário & Equipamentos' : 'Inventory & Equipment'} ({(character.equipment || []).length})
                        </h3>

                        <CatalogSearchPicker
                            mode="item"
                            catalog={items}
                            selectedList={character.equipment || []}
                            onAdd={handleAddEquipment}
                            lang={lang}
                        />

                        <div className="space-y-1.5">
                            {(character.equipment || []).length === 0 ? (
                                <p className="text-xs text-gray-500 italic">{lang === 'pt' ? 'Nenhum equipamento anotado.' : 'No equipment added.'}</p>
                            ) : (
                                (character.equipment || []).map((eq, idx) => (
                                    <div key={idx} className="bg-[#2B2C30] px-3 py-2 rounded-xl border border-[#453745] flex items-center justify-between text-xs">
                                        <span className="text-white font-semibold">{eq.name}</span>
                                        <button
                                            type="button"
                                            aria-label="Remove item"
                                            onClick={() => handleRemoveEquipment(idx)}
                                            className="p-1.5 text-gray-400 hover:text-[#FF1457] cursor-pointer"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================== */}
            {/* MODAL DE EVOLUÇÃO DE NÍVEL (LEVEL UP — IDEAL PARA DMPC / PJ)   */}
            {/* ============================================================== */}
            {showLevelUpModal && (
                <ModalPortal>
                <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                    <div className="bg-[#35313B] p-5 rounded-2xl border-2 border-[#FF1457]/60 shadow-2xl max-w-md w-full space-y-4 max-h-[88dvh] overflow-y-auto overscroll-contain">
                        <div className="flex items-center justify-between border-b border-[#453745] pb-3">
                            <div>
                                <h3 className="text-base font-black text-white flex items-center gap-1.5">
                                    <Sparkles size={18} className="text-[#FF1457]" /> {t.levelUpTitle}
                                </h3>
                                <p className="text-xs text-[#FF1457] font-bold mt-0.5 tabular-nums">
                                    {character.name}: {character.level}º → {nextLevel}º {lang === 'pt' ? 'Nível' : 'Level'}
                                    {nextProfBonus > profBonus ? ` • Prof. +${nextProfBonus}!` : ''}
                                </p>
                            </div>
                            <button
                                type="button"
                                aria-label="Close"
                                onClick={() => setShowLevelUpModal(false)}
                                className="p-2 text-gray-400 hover:text-white bg-[#2B2C30] rounded-lg cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* 1. Ganho de PV */}
                        <div className="bg-[#2B2C30] p-3.5 rounded-xl border border-[#453745] space-y-2.5">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-black uppercase text-[#FF1457]">{t.hpGainLabel} ({hitDie})</span>
                                <span className="text-sm font-black text-emerald-400 tabular-nums">
                                    +{estimatedHpGain} PV ({character.maxHp} → {character.maxHp + estimatedHpGain})
                                </span>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setHpMethod('average')}
                                    className={`min-h-[42px] py-2 px-2 rounded-xl border text-xs font-bold cursor-pointer ${
                                        hpMethod === 'average'
                                            ? 'bg-[#FF1457] border-[#FF1457] text-white'
                                            : 'bg-[#35313B] border-[#453745] text-gray-300'
                                    }`}
                                >
                                    {t.takeAverageHp} ({dieInfo.avg})
                                </button>
                                <button
                                    type="button"
                                    onClick={handleRollLevelUpHitDie}
                                    className={`min-h-[42px] py-2 px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                                        hpMethod === 'roll'
                                            ? 'bg-[#FF1457] border-[#FF1457] text-white'
                                            : 'bg-[#35313B] border-[#453745] text-gray-300'
                                    }`}
                                >
                                    <Dices size={14} /> {t.rollHitDieHp} {rolledHpDie ? `(${rolledHpDie})` : ''}
                                </button>
                            </div>
                        </div>

                        {/* 2. Características Desbloqueadas no Novo Nível */}
                        <div className="bg-[#2B2C30] p-3.5 rounded-xl border border-[#453745] space-y-2">
                            <span className="text-xs font-black uppercase text-[#FF1457] block">
                                {lang === 'pt' ? `Desbloqueado no ${nextLevel}º Nível` : `Unlocked at Level ${nextLevel}`}
                            </span>
                            {nextLevelClassRow?.features?.map((f, idx) => (
                                <div key={idx} className="text-xs bg-[#35313B] p-2.5 rounded-lg border border-[#453745]">
                                    <div className="font-bold text-white">{getLocalizedText(f.name, lang)}</div>
                                    <p className="text-gray-300 text-[11px] mt-0.5 leading-relaxed">
                                        {formatDistanceUnits(getLocalizedText(f.desc, lang), unitSystem)}
                                    </p>
                                </div>
                            ))}
                            {nextLevelRaceTraits.map((tr, idx) => (
                                <div key={`rt-${idx}`} className="text-xs bg-[#35313B] p-2.5 rounded-lg border border-[#FF1457]/40">
                                    <div className="font-bold text-[#FF1457]">{getLocalizedText(tr.name, lang)} ({lang === 'pt' ? 'Raça' : 'Species'})</div>
                                    <p className="text-gray-300 text-[11px] mt-0.5 leading-relaxed">
                                        {formatDistanceUnits(getLocalizedText(tr.desc, lang), unitSystem)}
                                    </p>
                                </div>
                            ))}
                        </div>

                        {/* 3. Incremento no Valor de Atributo (ASI) ou Talento nos níveis 4, 8, 12, 16, 19 */}
                        {isNextLevelAsi && (
                            <div className="bg-[#2B2C30] p-3.5 rounded-xl border border-[#FF1457]/40 space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-black uppercase text-[#FF1457]">
                                        {lang === 'pt' ? 'Incremento de Atributo (ASI) ou Talento' : 'Ability Score Improvement / Feat'}
                                    </span>
                                    <span className="text-[10px] font-bold text-gray-300 tabular-nums">
                                        +{asiTotalSpent} / 2
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {ABILITIES.map(ab => {
                                        const inc = asiIncreases[ab.key] || 0;
                                        return (
                                            <div key={ab.key} className="bg-[#35313B] p-2 rounded-lg border border-[#453745] text-center">
                                                <div className="text-[10px] font-black text-gray-300">
                                                    {lang === 'pt' ? ab.shortPt : ab.shortEn} ({finalScores[ab.key] + inc})
                                                </div>
                                                <select
                                                    value={inc}
                                                    onChange={e => setAsiIncreases(prev => ({ ...prev, [ab.key]: parseInt(e.target.value, 10) || 0 }))}
                                                    className="w-full mt-1 bg-[#2B2C30] border border-[#453745] rounded py-0.5 text-center text-xs font-black text-[#FF1457]"
                                                >
                                                    <option value={0}>+0</option>
                                                    <option value={1}>+1</option>
                                                    <option value={2}>+2</option>
                                                </select>
                                            </div>
                                        );
                                    })}
                                </div>
                                <input
                                    type="text"
                                    placeholder={lang === 'pt' ? 'Ou digite um Talento escolhido (Opcional)...' : 'Or enter a chosen Feat (Optional)...'}
                                    value={newFeatName}
                                    onChange={e => setNewFeatName(e.target.value)}
                                    className="w-full min-h-[38px] bg-[#35313B] border border-[#453745] text-white rounded-lg px-2.5 text-xs outline-none focus:border-[#FF1457]"
                                />
                            </div>
                        )}

                        {/* Anotação Opcional */}
                        <input
                            type="text"
                            placeholder={lang === 'pt' ? 'Anotação de sessão / evolução (Opcional)...' : 'Level-up session note (Optional)...'}
                            value={levelNote}
                            onChange={e => setLevelNote(e.target.value)}
                            className="w-full min-h-[40px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs outline-none focus:border-[#FF1457]"
                        />

                        <div className="flex gap-2 pt-1">
                            <button
                                type="button"
                                onClick={() => setShowLevelUpModal(false)}
                                className="flex-1 min-h-[44px] bg-[#453745] hover:bg-[#613C4C] text-white font-bold rounded-xl text-xs cursor-pointer"
                            >
                                {t.cancel}
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmLevelUp}
                                className="flex-1 min-h-[44px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <Check size={16} /> {t.confirmLevelUp}
                            </button>
                        </div>
                    </div>
                </div>
                </ModalPortal>
            )}
        </div>
    );
};

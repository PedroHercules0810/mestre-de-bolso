import React, { useState } from 'react';
import {
    User, Users, Award, Dices, Sparkles, Check, ArrowLeft, ArrowRight,
    Plus, Minus, Trash2, Shield, Heart, Footprints, Eye, Package, Flame,
    RotateCcw, BookOpen, Lock
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { RACES_DATA } from '../constants/racesData';
import { CLASSES_DATA } from '../constants/classesData';
import { formatDistanceUnits } from '../utils/helpers';
import { CatalogSearchPicker } from './CatalogSearchPicker';
import {
    ABILITIES,
    STANDARD_ARRAY,
    CHARACTER_ROLES,
    ALIGNMENTS_LIST,
    BACKGROUNDS_DATA,
    SKILLS_LIST,
    getBackgroundSkills,
    getClassSkillRules,
    getLocalizedText,
    getAbilityModifier,
    formatSignedMod,
    getProficiencyBonus,
    roll4d6DropLowest,
    rollAbilityScoreSet,
    getFinalAbilityScores,
    calculateCharacterMaxHp,
    calculateSuggestedAC,
    mergeUniqueById,
    buildCharacterSheet
} from '../utils/characterUtils';

const createInitialWizardState = (editingChar, allRaces, allClasses) => {
    if (editingChar) {
        return {
            name: editingChar.name || '',
            role: editingChar.role || 'pc',
            level: editingChar.level || 1,
            alignment: editingChar.alignment || 'Neutral Good',
            backgroundId: editingChar.backgroundId || 'soldier',
            customBackground: editingChar.customBackground || '',
            notes: editingChar.notes || '',
            raceId: editingChar.raceId || allRaces[0]?.id || 'human',
            lineageName: editingChar.lineageName || '',
            classId: editingChar.classId || allClasses[0]?.id || 'fighter',
            subclassName: editingChar.subclassName || '',
            abilityMethod: editingChar.abilityMethod || 'manual',
            baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...(editingChar.baseAbilities || {}) },
            originBonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0, ...(editingChar.originBonuses || {}) },
            levelUpBonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0, ...(editingChar.levelUpBonuses || {}) },
            skillProficiencies: Array.isArray(editingChar.skillProficiencies) ? [...editingChar.skillProficiencies] : [],
            hasShield: !!editingChar.hasShield,
            hasToughFeat: !!editingChar.hasToughFeat,
            manualAc: editingChar.ac ? String(editingChar.ac) : '',
            hpRollsByLevel: { ...(editingChar.hpRollsByLevel || {}) },
            equipment: Array.isArray(editingChar.equipment) ? [...editingChar.equipment] : [],
            spells: Array.isArray(editingChar.spells) ? [...editingChar.spells] : [],
            feats: Array.isArray(editingChar.feats) ? [...editingChar.feats] : [],
            levelHistory: Array.isArray(editingChar.levelHistory) ? [...editingChar.levelHistory] : []
        };
    }

    return {
        name: '',
        role: 'pc',
        level: 1,
        alignment: 'Neutral Good',
        backgroundId: 'soldier',
        customBackground: '',
        notes: '',
        raceId: allRaces[0]?.id || 'human',
        lineageName: '',
        classId: allClasses[0]?.id || 'fighter',
        subclassName: '',
        abilityMethod: 'roll',
        baseAbilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
        originBonuses: { str: 2, dex: 0, con: 1, int: 0, wis: 0, cha: 0 },
        levelUpBonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
        skillProficiencies: ['athletics', 'intimidation'],
        hasShield: false,
        hasToughFeat: false,
        manualAc: '',
        hpRollsByLevel: {},
        equipment: [],
        spells: [],
        feats: [],
        levelHistory: []
    };
};

export const CharacterWizard = ({ editingChar = null, onSave, onCancel }) => {
    const {
        t, lang, unitSystem = 'm',
        compendiumClasses, homebrewClasses,
        compendiumRaces, homebrewRaces,
        items, spells
    } = useAppContext();

    const allRaces = mergeUniqueById(RACES_DATA, compendiumRaces, homebrewRaces);
    const allClasses = mergeUniqueById(CLASSES_DATA, compendiumClasses, homebrewClasses);

    const [step, setStep] = useState(0); // 0..4
    const [form, setForm] = useState(() => createInitialWizardState(editingChar, allRaces, allClasses));
    const [errorMsg, setErrorMsg] = useState('');

    // Estado auxiliar para Rolagem 4d6 descarta o menor
    const [rolledPool, setRolledPool] = useState([]);
    const [rolledAssignments, setRolledAssignments] = useState({}); // { str: rollId, ... }
    const [singleRollLog, setSingleRollLog] = useState({}); // { str: { rolls, dropped, total } }

    // Estado auxiliar para Array Padrão
    const [arrayAssignments, setArrayAssignments] = useState({
        str: '15', dex: '14', con: '13', int: '12', wis: '10', cha: '8'
    });

    const selectedRace = allRaces.find(r => r.id === form.raceId) || allRaces[0];
    const selectedClass = allClasses.find(c => c.id === form.classId) || allClasses[0];
    const selectedBackground = BACKGROUNDS_DATA.find(b => b.id === form.backgroundId) || null;
    const bgSkills = getBackgroundSkills(form.backgroundId);
    const classSkillRules = getClassSkillRules(selectedClass);
    const classPickedSkills = form.skillProficiencies.filter(
        k => !bgSkills.includes(k) && classSkillRules.allowed.includes(k)
    );
    const remainingSkillPicks = Math.max(0, classSkillRules.count - classPickedSkills.length);

    const finalScores = getFinalAbilityScores(form.baseAbilities, form.originBonuses, form.levelUpBonuses);
    const profBonus = getProficiencyBonus(form.level);
    const previewMaxHp = calculateCharacterMaxHp({
        hitDie: selectedClass?.hitDie || 'd8',
        level: form.level,
        conScore: finalScores.con,
        raceId: selectedRace?.id || '',
        hasToughFeat: form.hasToughFeat,
        hpRollsByLevel: form.hpRollsByLevel
    });
    const suggestedAc = calculateSuggestedAC({
        classId: selectedClass?.id || '',
        dexScore: finalScores.dex,
        conScore: finalScores.con,
        wisScore: finalScores.wis,
        hasShield: form.hasShield
    });
    const effectiveAc = form.manualAc !== '' && !Number.isNaN(parseInt(form.manualAc, 10))
        ? Math.max(1, Math.min(99, parseInt(form.manualAc, 10)))
        : suggestedAc;

    const totalOriginPoints = Object.values(form.originBonuses).reduce((s, v) => s + (parseInt(v, 10) || 0), 0);

    const STEPS = [
        { id: 0, label: t.stepIdentity, icon: User },
        { id: 1, label: t.stepRace, icon: Users },
        { id: 2, label: t.stepClass, icon: Award },
        { id: 3, label: t.stepAbilities, icon: Dices },
        { id: 4, label: t.stepReview, icon: Sparkles }
    ];

    const updateField = (key, value) => {
        setErrorMsg('');
        setForm(prev => ({ ...prev, [key]: value }));
    };

    const handleSelectBackground = (bgId) => {
        const bg = BACKGROUNDS_DATA.find(b => b.id === bgId);
        const newBgSkills = bg ? bg.skills : [];
        setForm(prev => {
            const prevBgSkills = getBackgroundSkills(prev.backgroundId);
            const clsObj = allClasses.find(c => c.id === prev.classId) || allClasses[0];
            const rules = getClassSkillRules(clsObj);
            // Preserva escolhas da classe que não colidam com o novo antecedente
            const keptClassPicks = prev.skillProficiencies
                .filter(k => !prevBgSkills.includes(k) && !newBgSkills.includes(k) && rules.allowed.includes(k))
                .slice(0, rules.count);
            const nextSkills = Array.from(new Set([...newBgSkills, ...keptClassPicks]));
            const nextTough = bg?.id === 'farmer' ? true : prev.hasToughFeat;
            return {
                ...prev,
                backgroundId: bgId,
                skillProficiencies: nextSkills,
                hasToughFeat: nextTough
            };
        });
    };

    const handleSelectRace = (race) => {
        if (!race) return;
        const firstLineage = Array.isArray(race.lineages) && race.lineages.length > 0
            ? getLocalizedText(race.lineages[0].name, lang)
            : '';
        setForm(prev => ({
            ...prev,
            raceId: race.id,
            lineageName: firstLineage
        }));
    };

    const handleSelectClass = (cls) => {
        if (!cls) return;
        const rules = getClassSkillRules(cls);
        setForm(prev => {
            const currentBgSkills = getBackgroundSkills(prev.backgroundId);
            // Mantém perícias do antecedente + escolhas anteriores ainda válidas dentro do limite da nova classe
            const validClassPicks = prev.skillProficiencies
                .filter(k => !currentBgSkills.includes(k) && rules.allowed.includes(k))
                .slice(0, rules.count);
            return {
                ...prev,
                classId: cls.id,
                subclassName: getLocalizedText(cls.core?.subclass, lang),
                skillProficiencies: Array.from(new Set([...currentBgSkills, ...validClassPicks]))
            };
        });
    };

    const toggleSkill = (skillKey) => {
        // Perícias concedidas pelo Antecedente são fixas
        if (bgSkills.includes(skillKey)) return;
        // Perícias fora da lista da classe ficam bloqueadas
        if (!classSkillRules.allowed.includes(skillKey)) return;

        setForm(prev => {
            const exists = prev.skillProficiencies.includes(skillKey);
            if (exists) {
                return {
                    ...prev,
                    skillProficiencies: prev.skillProficiencies.filter(s => s !== skillKey)
                };
            }
            const currentClassPicks = prev.skillProficiencies.filter(
                k => !bgSkills.includes(k) && classSkillRules.allowed.includes(k)
            );
            if (currentClassPicks.length >= classSkillRules.count) {
                return prev;
            }
            return {
                ...prev,
                skillProficiencies: [...prev.skillProficiencies, skillKey]
            };
        });
    };

    // --- Handlers de Atributos (Fase 4) ---
    const handleRollFullPool = () => {
        const newPool = rollAbilityScoreSet();
        setRolledPool(newPool);
        // Auto-atribui os 6 resultados na ordem padrão para agilizar, mas o usuário pode trocar livremente
        const autoMap = {};
        const nextBase = { ...form.baseAbilities };
        ABILITIES.forEach((ab, idx) => {
            autoMap[ab.key] = newPool[idx].id;
            nextBase[ab.key] = newPool[idx].total;
        });
        setRolledAssignments(autoMap);
        setSingleRollLog({});
        updateField('baseAbilities', nextBase);
    };

    const handleAssignRolledScore = (abilityKey, rollId) => {
        const entry = rolledPool.find(r => r.id === rollId);
        if (!entry) return;
        setRolledAssignments(prev => {
            const next = { ...prev };
            // Se outro atributo já usava essa rolagem, faz swap automático
            const otherKey = Object.keys(next).find(k => k !== abilityKey && next[k] === rollId);
            const prevRollForThis = next[abilityKey];
            next[abilityKey] = rollId;
            if (otherKey && prevRollForThis) {
                next[otherKey] = prevRollForThis;
            }
            const nextBase = { ...form.baseAbilities };
            Object.entries(next).forEach(([k, rId]) => {
                const found = rolledPool.find(r => r.id === rId);
                if (found) nextBase[k] = found.total;
            });
            updateField('baseAbilities', nextBase);
            return next;
        });
    };

    const handleRollSingleAbility = (abilityKey) => {
        const res = roll4d6DropLowest();
        setSingleRollLog(prev => ({ ...prev, [abilityKey]: res }));
        setForm(prev => ({
            ...prev,
            baseAbilities: { ...prev.baseAbilities, [abilityKey]: res.total }
        }));
    };

    const handleApplyStandardArrayMode = () => {
        const defaultMap = { str: '15', dex: '14', con: '13', int: '12', wis: '10', cha: '8' };
        setArrayAssignments(defaultMap);
        setForm(prev => ({
            ...prev,
            abilityMethod: 'standard',
            baseAbilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 }
        }));
    };

    const handleAssignStandardArray = (abilityKey, valStr) => {
        setArrayAssignments(prev => {
            const next = { ...prev };
            const otherKey = Object.keys(next).find(k => k !== abilityKey && next[k] === valStr);
            const prevVal = next[abilityKey];
            next[abilityKey] = valStr;
            if (otherKey && prevVal) {
                next[otherKey] = prevVal;
            }
            const nextBase = {};
            for (const ab of ABILITIES) {
                nextBase[ab.key] = parseInt(next[ab.key], 10) || 10;
            }
            updateField('baseAbilities', nextBase);
            return next;
        });
    };

    const handleManualScoreChange = (abilityKey, nextVal) => {
        const clamped = Math.max(1, Math.min(30, parseInt(nextVal, 10) || 1));
        setForm(prev => ({
            ...prev,
            baseAbilities: { ...prev.baseAbilities, [abilityKey]: clamped }
        }));
    };

    const handleOriginBonusChange = (abilityKey, val) => {
        setForm(prev => ({
            ...prev,
            originBonuses: { ...prev.originBonuses, [abilityKey]: parseInt(val, 10) || 0 }
        }));
    };

    // --- Handlers de Equipamentos & Magias (Fase 5) ---
    const handleAddEquipEntry = (entry) => {
        if (!entry?.name) return;
        updateField('equipment', [...form.equipment, entry]);
    };

    const handleAddSpellEntry = (entry) => {
        if (!entry?.name) return;
        updateField('spells', [...form.spells, entry]);
    };

    const handleNextStep = () => {
        if (step === 0 && !form.name.trim()) {
            setErrorMsg(lang === 'pt' ? 'Informe o nome do personagem ou NPC antes de avançar.' : 'Please enter a character or NPC name before continuing.');
            return;
        }
        setErrorMsg('');
        setStep(s => Math.min(4, s + 1));
    };

    const handleFinish = (e) => {
        if (e) e.preventDefault();
        if (!form.name.trim()) {
            setStep(0);
            setErrorMsg(lang === 'pt' ? 'Informe o nome do personagem ou NPC.' : 'Please enter a name.');
            return;
        }

        const sheet = buildCharacterSheet({
            id: editingChar?.id || null,
            name: form.name,
            role: form.role,
            level: form.level,
            alignment: form.alignment,
            backgroundId: form.backgroundId,
            customBackground: form.customBackground,
            notes: form.notes,
            raceObj: selectedRace,
            lineageName: form.lineageName,
            classObj: selectedClass,
            subclassName: form.subclassName,
            abilityMethod: form.abilityMethod,
            baseAbilities: form.baseAbilities,
            originBonuses: form.originBonuses,
            levelUpBonuses: form.levelUpBonuses,
            skillProficiencies: form.skillProficiencies,
            ac: effectiveAc,
            hasShield: form.hasShield,
            hasToughFeat: form.hasToughFeat,
            hpRollsByLevel: form.hpRollsByLevel,
            equipment: form.equipment,
            spells: form.spells,
            feats: form.feats,
            levelHistory: form.levelHistory
        });

        // Preserva HP atual / slots gastos ao editar uma ficha existente
        if (editingChar) {
            const prevHp = parseInt(editingChar.currentHp ?? sheet.maxHp, 10);
            sheet.currentHp = Math.max(0, Math.min(sheet.maxHp, Number.isNaN(prevHp) ? sheet.maxHp : prevHp));
            sheet.tempHp = Math.max(0, parseInt(editingChar.tempHp, 10) || 0);
            sheet.usedSpellSlots = editingChar.usedSpellSlots && typeof editingChar.usedSpellSlots === 'object' ? { ...editingChar.usedSpellSlots } : {};
            sheet.createdAt = editingChar.createdAt || sheet.createdAt;
        }

        onSave(sheet);
    };

    return (
        <div className="space-y-4 animate-in fade-in">
            {/* Cabeçalho do Wizard */}
            <div className="flex items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={onCancel}
                    className="min-h-[40px] flex items-center gap-1.5 text-xs font-bold text-gray-400 hover:text-[#FF1457] transition-colors uppercase cursor-pointer"
                >
                    <ArrowLeft size={16} /> {t.cancel}
                </button>
                <span className="text-xs font-black uppercase text-[#FF1457]">
                    {editingChar ? t.editCharacter : t.newCharacter} ({step + 1}/5)
                </span>
            </div>

            {/* Barra de Fases de Criação (5 Etapas Clicáveis) */}
            <div className="bg-[#35313B] p-2 rounded-2xl border border-[#453745] shadow-md">
                <div className="grid grid-cols-5 gap-1">
                    {STEPS.map(st => {
                        const Icon = st.icon;
                        const isActive = step === st.id;
                        const isPast = step > st.id;
                        return (
                            <button
                                key={st.id}
                                type="button"
                                onClick={() => setStep(st.id)}
                                className={`min-h-[48px] py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer border ${
                                    isActive
                                        ? 'bg-[#FF1457] border-[#FF1457] text-white shadow'
                                        : isPast
                                            ? 'bg-[#2B2C30] border-[#FF1457]/40 text-[#FF1457]'
                                            : 'bg-[#2B2C30]/60 border-transparent text-gray-400 hover:text-white'
                                }`}
                            >
                                <Icon size={14} />
                                <span className="text-[9px] font-black uppercase leading-none truncate max-w-full">
                                    {st.label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {errorMsg && (
                <div className="bg-[#FF1457]/15 border border-[#FF1457] text-white text-xs font-bold p-3 rounded-xl">
                    {errorMsg}
                </div>
            )}

            {/* ============================================================== */}
            {/* FASE 1: IDENTIDADE, TIPO (PJ / DMPC / NPC) E ANTECEDENTE        */}
            {/* ============================================================== */}
            {step === 0 && (
                <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-4">
                    <h3 className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                        <User size={15} /> 1. {t.stepIdentity}
                    </h3>

                    <div>
                        <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.characterName} *</label>
                        <input
                            type="text"
                            placeholder={lang === 'pt' ? 'Ex: Kaelen, o Guardião de Ferro' : 'e.g., Kaelen the Iron Warden'}
                            value={form.name}
                            onChange={e => updateField('name', e.target.value)}
                            className="w-full min-h-[44px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl p-3 text-sm font-bold outline-none focus:border-[#FF1457]"
                        />
                    </div>

                    <div>
                        <label className="text-xs text-gray-400 font-semibold mb-1.5 block">{t.characterRole}</label>
                        <div className="grid grid-cols-2 gap-2">
                            {CHARACTER_ROLES.map(r => {
                                const active = form.role === r.id;
                                return (
                                    <button
                                        key={r.id}
                                        type="button"
                                        onClick={() => updateField('role', r.id)}
                                        className={`min-h-[44px] py-2 px-3 rounded-xl font-bold text-xs border transition-colors cursor-pointer ${
                                            active
                                                ? 'bg-[#FF1457]/20 border-[#FF1457] text-[#FF1457]'
                                                : 'bg-[#2B2C30] border-[#453745] text-gray-300 hover:text-white'
                                        }`}
                                    >
                                        {lang === 'pt' ? r.pt : r.en}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.startingLevel}</label>
                            <div className="flex items-center bg-[#2B2C30] rounded-xl p-1 border border-[#453745]">
                                <button
                                    type="button"
                                    aria-label="Decrease level"
                                    onClick={() => updateField('level', Math.max(1, form.level - 1))}
                                    className="size-10 flex items-center justify-center text-gray-300 hover:text-[#FF1457] cursor-pointer"
                                >
                                    <Minus size={15} />
                                </button>
                                <span className="flex-1 text-center font-black text-base text-white tabular-nums">
                                    {form.level}º
                                </span>
                                <button
                                    type="button"
                                    aria-label="Increase level"
                                    onClick={() => updateField('level', Math.min(20, form.level + 1))}
                                    className="size-10 flex items-center justify-center text-gray-300 hover:text-[#FF1457] cursor-pointer"
                                >
                                    <Plus size={15} />
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.alignment}</label>
                            <select
                                value={form.alignment}
                                onChange={e => updateField('alignment', e.target.value)}
                                className="w-full min-h-[48px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-2.5 text-xs font-bold outline-none focus:border-[#FF1457]"
                            >
                                {ALIGNMENTS_LIST.map(al => (
                                    <option key={al.id} value={al.id}>{lang === 'pt' ? al.pt : al.en}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.backgroundLabel}</label>
                        <select
                            value={form.backgroundId}
                            onChange={e => handleSelectBackground(e.target.value)}
                            className="w-full min-h-[44px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl p-2.5 text-xs font-bold outline-none focus:border-[#FF1457]"
                        >
                            {BACKGROUNDS_DATA.map(bg => (
                                <option key={bg.id} value={bg.id}>
                                    {lang === 'pt' ? `${bg.pt} — ${bg.featPt}` : `${bg.en} — ${bg.featEn}`}
                                </option>
                            ))}
                            <option value="custom">{lang === 'pt' ? 'Personalizado / Homebrew' : 'Custom / Homebrew'}</option>
                        </select>
                        {form.backgroundId === 'custom' ? (
                            <input
                                type="text"
                                placeholder={lang === 'pt' ? 'Nome do antecedente personalizado...' : 'Custom background name...'}
                                value={form.customBackground}
                                onChange={e => updateField('customBackground', e.target.value)}
                                className="w-full mt-2 min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl p-2.5 text-xs outline-none focus:border-[#FF1457]"
                            />
                        ) : selectedBackground && (
                            <p className="text-[11px] text-gray-400 mt-1.5 bg-[#2B2C30] p-2.5 rounded-xl border border-[#453745]">
                                <strong className="text-[#FF1457]">{lang === 'pt' ? 'Talento de Origem:' : 'Origin Feat:'}</strong>{' '}
                                {lang === 'pt' ? selectedBackground.featPt : selectedBackground.featEn}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="text-xs text-gray-400 font-semibold mb-1 block">
                            {lang === 'pt' ? 'História, Aparência ou Papel na Campanha (Opcional)' : 'Backstory, Appearance, or Campaign Role (Optional)'}
                        </label>
                        <textarea
                            rows={3}
                            placeholder={lang === 'pt' ? 'Personalidade, objetivos, vínculos ou ganchos narrativos...' : 'Personality, goals, bonds, or plot hooks...'}
                            value={form.notes}
                            onChange={e => updateField('notes', e.target.value)}
                            className="w-full bg-[#2B2C30] border border-[#453745] text-gray-200 rounded-xl p-3 text-xs outline-none focus:border-[#FF1457] leading-relaxed"
                        />
                    </div>
                </div>
            )}

            {/* ============================================================== */}
            {/* FASE 2: ESCOLHA DA RAÇA / ESPÉCIE (OFICIAIS + HOMEBREW)        */}
            {/* ============================================================== */}
            {step === 1 && (
                <div className="space-y-3">
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                                <Users size={15} /> 2. {lang === 'pt' ? 'Escolha a Raça (Oficiais & Homebrew)' : 'Choose Species (Official & Homebrew)'}
                            </h3>
                            <span className="text-[10px] font-bold text-gray-400 tabular-nums">{allRaces.length}</span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {allRaces.map(race => {
                                const active = race.id === form.raceId;
                                return (
                                    <button
                                        key={race.id}
                                        type="button"
                                        onClick={() => handleSelectRace(race)}
                                        className={`min-h-[52px] p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                                            active
                                                ? 'bg-[#FF1457] border-[#FF1457] text-white'
                                                : 'bg-[#1E1F23] border-white/[0.08] text-gray-300 hover:border-white/20 hover:text-white'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-1 w-full">
                                            <span className="font-bold text-xs truncate">
                                                {getLocalizedText(race.name, lang)}
                                            </span>
                                            {race.isHomebrew && (
                                                <span className="text-[8px] font-black bg-[#FF1457] text-white px-1 rounded shrink-0">
                                                    HB
                                                </span>
                                            )}
                                        </div>
                                        <span className={`text-[10px] font-semibold tabular-nums ${active ? 'text-white/85' : 'text-gray-400'}`}>
                                            {formatDistanceUnits(race.speed, unitSystem)}
                                            {race.darkvision ? ` • ${lang === 'pt' ? 'Esc.' : 'DV'} ${formatDistanceUnits(race.darkvision, unitSystem)}` : ''}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Detalhes & Seleção de Linhagem da Raça Selecionada */}
                    {selectedRace && (
                        <div className="bg-[#35313B] p-4 rounded-2xl border border-[#FF1457]/40 space-y-3">
                            <div className="flex items-start justify-between gap-2 border-b border-[#453745] pb-2">
                                <div>
                                    <h4 className="font-black text-white text-base">
                                        {getLocalizedText(selectedRace.name, lang)}
                                    </h4>
                                    <p className="text-xs text-gray-300 mt-0.5 text-pretty">
                                        {getLocalizedText(selectedRace.tagline, lang)}
                                    </p>
                                </div>
                                <div className="text-right text-[10px] font-bold text-[#FF1457] shrink-0 tabular-nums">
                                    <div><Footprints size={11} className="inline mr-0.5" /> {formatDistanceUnits(selectedRace.speed, unitSystem)}</div>
                                    {selectedRace.darkvision && (
                                        <div><Eye size={11} className="inline mr-0.5" /> {formatDistanceUnits(selectedRace.darkvision, unitSystem)}</div>
                                    )}
                                </div>
                            </div>

                            {Array.isArray(selectedRace.lineages) && selectedRace.lineages.length > 0 && (
                                <div>
                                    <label className="text-xs text-[#FF1457] font-bold uppercase mb-1.5 block">
                                        {t.lineagesTitle}
                                    </label>
                                    <div className="space-y-1.5">
                                        {selectedRace.lineages.map((lin, idx) => {
                                            const linTitle = getLocalizedText(lin.name, lang);
                                            const active = form.lineageName === linTitle;
                                            return (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => updateField('lineageName', linTitle)}
                                                    className={`w-full min-h-[44px] p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                                                        active
                                                            ? 'bg-[#FF1457]/20 border-[#FF1457] text-white'
                                                            : 'bg-[#2B2C30] border-[#453745] text-gray-300 hover:border-[#FF1457]/40'
                                                    }`}
                                                >
                                                    <div className="font-bold text-xs">{linTitle}</div>
                                                    {lin.summary && (
                                                        <div className="text-[10px] text-[#FF1457] mt-0.5">
                                                            {formatDistanceUnits(getLocalizedText(lin.summary, lang), unitSystem)}
                                                        </div>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <span className="text-[10px] font-bold uppercase text-gray-400">
                                    {t.racialTraitsTitle} ({(selectedRace.traits || []).length})
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                    {(selectedRace.traits || []).map((tr, i) => (
                                        <span key={i} className="text-[10px] font-bold bg-[#2B2C30] text-gray-200 px-2.5 py-1 rounded-lg border border-[#453745]">
                                            {getLocalizedText(tr.name, lang)}
                                            {tr.level > 1 ? ` (${tr.level}º)` : ''}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* FASE 3: ESCOLHA DA CLASSE (OFICIAIS + HOMEBREW) & PERÍCIAS      */}
            {/* ============================================================== */}
            {step === 2 && (
                <div className="space-y-3">
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                                <Award size={15} /> 3. {lang === 'pt' ? 'Escolha a Classe (Oficiais & Homebrew)' : 'Choose Class (Official & Homebrew)'}
                            </h3>
                            <span className="text-[10px] font-bold text-gray-400 tabular-nums">{allClasses.length}</span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {allClasses.map(cls => {
                                const active = cls.id === form.classId;
                                return (
                                    <button
                                        key={cls.id}
                                        type="button"
                                        onClick={() => handleSelectClass(cls)}
                                        className={`min-h-[52px] p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                                            active
                                                ? 'bg-[#FF1457] border-[#FF1457] text-white'
                                                : 'bg-[#1E1F23] border-white/[0.08] text-gray-300 hover:border-white/20 hover:text-white'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-1 w-full">
                                            <span className="font-bold text-xs truncate">
                                                {getLocalizedText(cls.name, lang)}
                                            </span>
                                            {cls.isHomebrew && (
                                                <span className="text-[8px] font-black bg-[#FF1457] text-white px-1 rounded shrink-0">
                                                    HB
                                                </span>
                                            )}
                                        </div>
                                        <span className={`text-[10px] font-black tabular-nums ${active ? 'text-white/85' : 'text-[#FF1457]'}`}>
                                            {lang === 'pt' ? `Dado ${cls.hitDie}` : `Hit Die ${cls.hitDie}`}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {selectedClass && (
                        <div className="bg-[#35313B] p-4 rounded-2xl border border-[#FF1457]/40 space-y-3">
                            <div className="border-b border-[#453745] pb-2">
                                <div className="flex items-center justify-between gap-2">
                                    <h4 className="font-black text-white text-base">
                                        {getLocalizedText(selectedClass.name, lang)}
                                    </h4>
                                    <span className="text-xs font-black bg-[#2B2C30] text-[#FF1457] px-2.5 py-1 rounded-lg border border-[#FF1457]/40">
                                        {selectedClass.hitDie}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-300 mt-1">
                                    <strong className="text-[#FF1457]">{t.primaryAbilityLabel}:</strong> {getLocalizedText(selectedClass.core?.primaryAbility, lang)} •{' '}
                                    <strong className="text-[#FF1457]">{lang === 'pt' ? 'Salvaguardas:' : 'Saves:'}</strong> {getLocalizedText(selectedClass.core?.savingThrows, lang)}
                                </p>
                            </div>

                            <div>
                                <label className="text-xs text-gray-400 font-semibold mb-1 block">
                                    {t.subclassNameLabel} ({lang === 'pt' ? 'Opcional / Nv. 3+' : 'Optional / Lvl 3+'})
                                </label>
                                <input
                                    type="text"
                                    placeholder={getLocalizedText(selectedClass.core?.subclass, lang)}
                                    value={form.subclassName}
                                    onChange={e => updateField('subclassName', e.target.value)}
                                    className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl p-2.5 text-xs outline-none focus:border-[#FF1457]"
                                />
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <label className="text-xs text-[#FF1457] font-bold uppercase">
                                        {t.skillsProficiencies}
                                    </label>
                                    <div className="flex items-center gap-1.5 tabular-nums">
                                        {bgSkills.length > 0 && (
                                            <span className="text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full">
                                                +{bgSkills.length} {lang === 'pt' ? 'Origem' : 'Origin'}
                                            </span>
                                        )}
                                        <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                                            remainingSkillPicks === 0
                                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                                : 'bg-[#FF1457]/20 text-[#FF1457] border-[#FF1457]/40'
                                        }`}>
                                            {lang === 'pt' ? 'Classe:' : 'Class:'} {classPickedSkills.length} / {classSkillRules.count}
                                        </span>
                                    </div>
                                </div>

                                <p className="text-[11px] text-gray-400 bg-[#2B2C30] px-2.5 py-2 rounded-xl border border-[#453745] leading-snug">
                                    {remainingSkillPicks > 0
                                        ? (lang === 'pt'
                                            ? `Escolha mais ${remainingSkillPicks} perícia(s) liberada(s) para ${getLocalizedText(selectedClass.name, lang)}. As demais ficam bloqueadas.`
                                            : `Choose ${remainingSkillPicks} more allowed skill(s) for ${getLocalizedText(selectedClass.name, lang)}. Other skills are locked.`)
                                        : (lang === 'pt'
                                            ? `Limite de ${classSkillRules.count} perícias da classe atingido! Desmarque uma para trocar.`
                                            : `Class limit of ${classSkillRules.count} skills reached! Uncheck one to swap.`)}
                                </p>

                                <div className="grid grid-cols-2 gap-1.5">
                                    {[...SKILLS_LIST]
                                        .sort((a, b) => {
                                            const aAvail = bgSkills.includes(a.key) || classSkillRules.allowed.includes(a.key) ? 0 : 1;
                                            const bAvail = bgSkills.includes(b.key) || classSkillRules.allowed.includes(b.key) ? 0 : 1;
                                            return aAvail - bAvail;
                                        })
                                        .map(sk => {
                                            const isFromBg = bgSkills.includes(sk.key);
                                            const isAllowed = classSkillRules.allowed.includes(sk.key);
                                            const isPickedByClass = !isFromBg && isAllowed && form.skillProficiencies.includes(sk.key);
                                            const isLimitLocked = !isFromBg && isAllowed && !isPickedByClass && remainingSkillPicks === 0;
                                            const isLocked = !isFromBg && (!isAllowed || isLimitLocked);
                                            const ab = ABILITIES.find(a => a.key === sk.ability);

                                            return (
                                                <button
                                                    key={sk.key}
                                                    type="button"
                                                    disabled={isFromBg || isLocked}
                                                    onClick={() => toggleSkill(sk.key)}
                                                    className={`min-h-[40px] px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-bold flex items-center justify-between gap-1 transition-colors ${
                                                        isFromBg
                                                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200 cursor-default'
                                                            : isPickedByClass
                                                                ? 'bg-[#FF1457]/20 border-[#FF1457] text-white cursor-pointer'
                                                                : isAllowed && !isLimitLocked
                                                                    ? 'bg-[#2B2C30] border-[#613C4C] text-gray-200 hover:border-[#FF1457] hover:text-white cursor-pointer'
                                                                    : 'bg-[#2B2C30]/50 border-[#453745]/50 text-gray-600 opacity-45 cursor-not-allowed'
                                                    }`}
                                                >
                                                    <span className="truncate flex items-center gap-1">
                                                        {isFromBg && <Check size={11} className="text-emerald-400 shrink-0" />}
                                                        {isPickedByClass && <Check size={11} className="text-[#FF1457] shrink-0" />}
                                                        {!isFromBg && !isAllowed && <Lock size={10} className="text-gray-600 shrink-0" />}
                                                        <span className="truncate">{lang === 'pt' ? sk.pt : sk.en}</span>
                                                    </span>
                                                    <span className={`text-[9px] shrink-0 ${
                                                        isFromBg
                                                            ? 'text-emerald-300 font-black uppercase'
                                                            : 'text-gray-400'
                                                    }`}>
                                                        {isFromBg
                                                            ? (lang === 'pt' ? 'Origem' : 'Origin')
                                                            : (lang === 'pt' ? ab?.shortPt : ab?.shortEn)}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* FASE 4: ATRIBUTOS (ROLAR 4D6 | ARRAY PADRÃO | MANUAL) + ORIGEM */}
            {/* ============================================================== */}
            {step === 3 && (
                <div className="space-y-3">
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-3">
                        <h3 className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                            <Dices size={15} /> 4. {lang === 'pt' ? 'Definir Atributos' : 'Set Ability Scores'}
                        </h3>

                        {/* Seletor de Método */}
                        <div className="grid grid-cols-3 gap-1.5 bg-[#2B2C30] p-1 rounded-xl border border-[#453745]">
                            <button
                                type="button"
                                onClick={() => updateField('abilityMethod', 'roll')}
                                className={`min-h-[40px] py-2 px-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer ${
                                    form.abilityMethod === 'roll' ? 'bg-[#FF1457] text-white shadow' : 'text-gray-400 hover:text-white'
                                }`}
                            >
                                {t.rollAbilitiesMode}
                            </button>
                            <button
                                type="button"
                                onClick={handleApplyStandardArrayMode}
                                className={`min-h-[40px] py-2 px-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer ${
                                    form.abilityMethod === 'standard' ? 'bg-[#FF1457] text-white shadow' : 'text-gray-400 hover:text-white'
                                }`}
                            >
                                {t.standardArrayMode}
                            </button>
                            <button
                                type="button"
                                onClick={() => updateField('abilityMethod', 'manual')}
                                className={`min-h-[40px] py-2 px-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer ${
                                    form.abilityMethod === 'manual' ? 'bg-[#FF1457] text-white shadow' : 'text-gray-400 hover:text-white'
                                }`}
                            >
                                {t.manualAbilitiesMode}
                            </button>
                        </div>

                        {/* Painel de Rolagem 4d6 descarta o menor */}
                        {form.abilityMethod === 'roll' && (
                            <div className="bg-[#2B2C30] p-3 rounded-xl border border-[#FF1457]/40 space-y-2.5">
                                <button
                                    type="button"
                                    onClick={handleRollFullPool}
                                    className="w-full min-h-[44px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 text-xs transition-colors active:scale-[0.99] cursor-pointer"
                                >
                                    <Dices size={16} /> {t.rollAll4d6}
                                </button>

                                {rolledPool.length > 0 && (
                                    <div className="grid grid-cols-3 gap-1.5">
                                        {rolledPool.map((r, i) => (
                                            <div key={r.id} className="bg-[#35313B] p-2 rounded-lg border border-[#453745] text-center">
                                                <div className="text-base font-black text-[#FF1457] tabular-nums">{r.total}</div>
                                                <div className="text-[10px] text-gray-400 tabular-nums">
                                                    {r.kept.join('+')} <span className="line-through text-gray-600">({r.dropped})</span>
                                                </div>
                                                <div className="text-[9px] text-gray-500">#{i + 1}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Grade dos 6 Atributos */}
                        <div className="space-y-2">
                            {ABILITIES.map(ab => {
                                const baseVal = parseInt(form.baseAbilities[ab.key], 10) || 10;
                                const origVal = parseInt(form.originBonuses[ab.key], 10) || 0;
                                const totalVal = finalScores[ab.key];
                                const mod = getAbilityModifier(totalVal);
                                const singleRoll = singleRollLog[ab.key];

                                return (
                                    <div key={ab.key} className="bg-[#2B2C30] p-3 rounded-xl border border-[#453745] flex items-center justify-between gap-2">
                                        <div className="min-w-[82px]">
                                            <div className="font-black text-xs text-[#FF1457]">
                                                {lang === 'pt' ? ab.shortPt : ab.shortEn}
                                            </div>
                                            <div className="text-[11px] text-gray-300 font-semibold">
                                                {lang === 'pt' ? ab.pt : ab.en}
                                            </div>
                                            {singleRoll && form.abilityMethod === 'roll' && (
                                                <div className="text-[9px] text-gray-400 tabular-nums">
                                                    [{singleRoll.kept.join('+')} <span className="line-through">{singleRoll.dropped}</span>]
                                                </div>
                                            )}
                                        </div>

                                        {/* Controle conforme método */}
                                        <div className="flex items-center gap-1.5">
                                            {form.abilityMethod === 'roll' && rolledPool.length > 0 ? (
                                                <select
                                                    aria-label={ab.pt}
                                                    value={rolledAssignments[ab.key] || ''}
                                                    onChange={e => handleAssignRolledScore(ab.key, e.target.value)}
                                                    className="min-h-[40px] bg-[#35313B] border border-[#453745] text-white rounded-lg px-2 text-xs font-black tabular-nums outline-none focus:border-[#FF1457]"
                                                >
                                                    {rolledPool.map((r, i) => (
                                                        <option key={r.id} value={r.id}>
                                                            {r.total} (#{i + 1})
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : form.abilityMethod === 'standard' ? (
                                                <select
                                                    aria-label={ab.pt}
                                                    value={arrayAssignments[ab.key] || '10'}
                                                    onChange={e => handleAssignStandardArray(ab.key, e.target.value)}
                                                    className="min-h-[40px] bg-[#35313B] border border-[#453745] text-white rounded-lg px-2.5 text-xs font-black tabular-nums outline-none focus:border-[#FF1457]"
                                                >
                                                    {STANDARD_ARRAY.map(n => (
                                                        <option key={n} value={String(n)}>{n}</option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <div className="flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        aria-label={`Decrease ${ab.en}`}
                                                        onClick={() => handleManualScoreChange(ab.key, baseVal - 1)}
                                                        className="size-9 bg-[#35313B] border border-[#453745] rounded-lg flex items-center justify-center text-gray-300 hover:text-white cursor-pointer"
                                                    >
                                                        <Minus size={13} />
                                                    </button>
                                                    <input
                                                        type="number"
                                                        min={1}
                                                        max={30}
                                                        value={baseVal}
                                                        onChange={e => handleManualScoreChange(ab.key, e.target.value)}
                                                        className="w-12 min-h-[36px] bg-[#35313B] border border-[#453745] rounded-lg text-center font-black text-xs text-white tabular-nums outline-none focus:border-[#FF1457]"
                                                    />
                                                    <button
                                                        type="button"
                                                        aria-label={`Increase ${ab.en}`}
                                                        onClick={() => handleManualScoreChange(ab.key, baseVal + 1)}
                                                        className="size-9 bg-[#35313B] border border-[#453745] rounded-lg flex items-center justify-center text-gray-300 hover:text-white cursor-pointer"
                                                    >
                                                        <Plus size={13} />
                                                    </button>
                                                </div>
                                            )}

                                            {form.abilityMethod === 'roll' && (
                                                <button
                                                    type="button"
                                                    aria-label={`Roll 4d6 for ${ab.en}`}
                                                    title={lang === 'pt' ? 'Rolar 4d6 só neste atributo' : 'Roll 4d6 for this ability'}
                                                    onClick={() => handleRollSingleAbility(ab.key)}
                                                    className="size-9 bg-[#FF1457]/20 border border-[#FF1457]/40 text-[#FF1457] hover:bg-[#FF1457] hover:text-white rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                                                >
                                                    <Dices size={14} />
                                                </button>
                                            )}
                                        </div>

                                        {/* Total + Modificador */}
                                        <div className="text-right min-w-[66px] tabular-nums">
                                            <div className="text-sm font-black text-white">
                                                {totalVal}{' '}
                                                <span className="text-[#FF1457]">({formatSignedMod(mod)})</span>
                                            </div>
                                            {origVal > 0 && (
                                                <div className="text-[9px] text-emerald-400 font-bold">
                                                    {baseVal} +{origVal}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Bônus de Origem / Antecedente (Padrão D&D 5.5e: +2/+1 ou +1/+1/+1) */}
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <h4 className="text-[11px] font-black uppercase text-[#FF1457]">
                                {t.originBonusesTitle}
                            </h4>
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full tabular-nums ${
                                totalOriginPoints === 3
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                    : 'bg-[#2B2C30] text-gray-300 border border-[#453745]'
                            }`}>
                                {totalOriginPoints} / 3 pts
                            </span>
                        </div>
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                            {ABILITIES.map(ab => {
                                const bonus = parseInt(form.originBonuses[ab.key], 10) || 0;
                                return (
                                    <div key={ab.key} className="bg-[#2B2C30] p-2 rounded-xl border border-[#453745] text-center space-y-1">
                                        <span className="text-[10px] font-black text-gray-300 block">
                                            {lang === 'pt' ? ab.shortPt : ab.shortEn}
                                        </span>
                                        <select
                                            aria-label={`${ab.pt} bonus`}
                                            value={bonus}
                                            onChange={e => handleOriginBonusChange(ab.key, e.target.value)}
                                            className="w-full bg-[#35313B] border border-[#453745] rounded-lg py-1 text-center text-xs font-black text-[#FF1457] outline-none"
                                        >
                                            <option value={0}>+0</option>
                                            <option value={1}>+1</option>
                                            <option value={2}>+2</option>
                                        </select>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================== */}
            {/* FASE 5: EQUIPAMENTO, MAGIAS & REVISÃO FINAL                    */}
            {/* ============================================================== */}
            {step === 4 && (
                <div className="space-y-3">
                    {/* Cartão de Revisão de Combate (PV, CA, Iniciativa, Prof.) */}
                    <div className="bg-[#28292F] p-4 rounded-2xl border border-white/[0.1] space-y-3">
                        <div className="flex items-start justify-between gap-2 border-b border-[#453745] pb-2.5">
                            <div>
                                <h3 className="text-lg font-black text-white leading-tight">
                                    {form.name.trim() || (lang === 'pt' ? 'Sem Nome' : 'Unnamed')}
                                </h3>
                                <p className="text-xs text-gray-300 mt-0.5">
                                    {getLocalizedText(selectedRace?.name, lang)}
                                    {form.lineageName ? ` (${form.lineageName})` : ''} •{' '}
                                    {getLocalizedText(selectedClass?.name, lang)} {form.level}º
                                </p>
                            </div>
                            <span className="text-[10px] font-black uppercase bg-[#2B2C30] text-[#FF1457] px-2.5 py-1 rounded-full border border-[#FF1457]/40 shrink-0">
                                {CHARACTER_ROLES.find(r => r.id === form.role)?.[lang] || form.role}
                            </span>
                        </div>

                        <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
                            <div className="bg-[#2B2C30] p-2.5 rounded-xl border border-[#453745]">
                                <div className="text-base font-black text-[#FF1457]">{previewMaxHp}</div>
                                <div className="text-[9px] text-gray-400 uppercase font-bold">{lang === 'pt' ? 'PV Máx' : 'Max HP'}</div>
                            </div>
                            <div className="bg-[#2B2C30] p-2.5 rounded-xl border border-[#453745]">
                                <div className="text-base font-black text-white">{effectiveAc}</div>
                                <div className="text-[9px] text-gray-400 uppercase font-bold">{lang === 'pt' ? 'CA' : 'AC'}</div>
                            </div>
                            <div className="bg-[#2B2C30] p-2.5 rounded-xl border border-[#453745]">
                                <div className="text-base font-black text-white">{formatSignedMod(getAbilityModifier(finalScores.dex))}</div>
                                <div className="text-[9px] text-gray-400 uppercase font-bold">{lang === 'pt' ? 'Inic.' : 'Init'}</div>
                            </div>
                            <div className="bg-[#2B2C30] p-2.5 rounded-xl border border-[#453745]">
                                <div className="text-base font-black text-white">+{profBonus}</div>
                                <div className="text-[9px] text-gray-400 uppercase font-bold">Prof.</div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                            <label className="flex items-center gap-2 text-xs text-gray-200 bg-[#2B2C30] p-2.5 rounded-xl border border-[#453745] cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.hasShield}
                                    onChange={e => updateField('hasShield', e.target.checked)}
                                    className="accent-[#FF1457] size-4"
                                />
                                <Shield size={13} className="text-[#FF1457]" />
                                <span className="font-bold">{lang === 'pt' ? 'Usa Escudo (+2 CA)' : 'Shield (+2 AC)'}</span>
                            </label>
                            <label className="flex items-center gap-2 text-xs text-gray-200 bg-[#2B2C30] p-2.5 rounded-xl border border-[#453745] cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.hasToughFeat}
                                    onChange={e => updateField('hasToughFeat', e.target.checked)}
                                    className="accent-[#FF1457] size-4"
                                />
                                <Heart size={13} className="text-[#FF1457]" />
                                <span className="font-bold">{lang === 'pt' ? 'Vigoroso (+2 PV/nv)' : 'Tough (+2 HP/lvl)'}</span>
                            </label>
                        </div>

                        <div>
                            <label className="text-[11px] text-gray-300 font-semibold mb-1 block">
                                {lang === 'pt' ? `Ajuste Manual de CA (Opcional — Sugerida: ${suggestedAc})` : `Manual AC Override (Optional — Suggested: ${suggestedAc})`}
                            </label>
                            <input
                                type="number"
                                placeholder={String(suggestedAc)}
                                value={form.manualAc}
                                onChange={e => updateField('manualAc', e.target.value)}
                                className="w-full min-h-[40px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                            />
                        </div>
                    </div>

                    {/* Equipamentos Iniciais (Pesquisa Instantânea + Personalizado) */}
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-2.5">
                        <h4 className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                            <Package size={14} /> {lang === 'pt' ? 'Equipamentos Iniciais' : 'Starting Equipment'} ({form.equipment.length})
                        </h4>

                        <CatalogSearchPicker
                            mode="item"
                            catalog={items}
                            selectedList={form.equipment}
                            onAdd={handleAddEquipEntry}
                            lang={lang}
                        />

                        {form.equipment.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {form.equipment.map((eq, idx) => (
                                    <span key={idx} className="bg-[#2B2C30] text-gray-200 text-xs px-2.5 py-1.5 rounded-lg border border-[#453745] inline-flex items-center gap-1.5">
                                        {eq.name}
                                        <button
                                            type="button"
                                            aria-label="Remove item"
                                            onClick={() => updateField('equipment', form.equipment.filter((_, i) => i !== idx))}
                                            className="text-gray-400 hover:text-[#FF1457] cursor-pointer"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Magias Conhecidas / Preparadas (Pesquisa Instantânea + Filtro de Círculo) */}
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-2.5">
                        <h4 className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                            <Flame size={14} /> {lang === 'pt' ? 'Magias Conhecidas / Preparadas' : 'Known / Prepared Spells'} ({form.spells.length})
                        </h4>

                        <CatalogSearchPicker
                            mode="spell"
                            catalog={spells}
                            selectedList={form.spells}
                            onAdd={handleAddSpellEntry}
                            lang={lang}
                        />

                        {form.spells.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {form.spells.map((sp, idx) => (
                                    <span key={idx} className="bg-[#2B2C30] text-gray-200 text-xs px-2.5 py-1.5 rounded-lg border border-[#FF1457]/30 inline-flex items-center gap-1.5">
                                        <BookOpen size={11} className="text-[#FF1457]" />
                                        {sp.name}
                                        <button
                                            type="button"
                                            aria-label="Remove spell"
                                            onClick={() => updateField('spells', form.spells.filter((_, i) => i !== idx))}
                                            className="text-gray-400 hover:text-[#FF1457] cursor-pointer"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Barra de Navegação Inferior do Wizard (Zona do Polegar) */}
            <div className="flex gap-2 pt-2">
                {step > 0 ? (
                    <button
                        type="button"
                        onClick={() => setStep(s => Math.max(0, s - 1))}
                        className="flex-1 min-h-[48px] bg-[#35313B] hover:bg-[#453745] border border-[#453745] text-white font-bold py-3 rounded-xl flex items-center justify-center gap-1.5 text-xs cursor-pointer"
                    >
                        <ArrowLeft size={16} /> {lang === 'pt' ? 'Fase Anterior' : 'Previous'}
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={onCancel}
                        className="flex-1 min-h-[48px] bg-[#35313B] hover:bg-[#453745] border border-[#453745] text-gray-300 font-bold py-3 rounded-xl flex items-center justify-center gap-1.5 text-xs cursor-pointer"
                    >
                        <RotateCcw size={15} /> {t.cancel}
                    </button>
                )}

                {step < 4 ? (
                    <button
                        type="button"
                        onClick={handleNextStep}
                        className="flex-1 min-h-[48px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-1.5 text-sm transition-colors active:scale-[0.99] cursor-pointer"
                    >
                        {lang === 'pt' ? 'Próxima Fase' : 'Next Step'} <ArrowRight size={16} />
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={handleFinish}
                        className="flex-1 min-h-[48px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-1.5 text-sm transition-colors active:scale-[0.99] cursor-pointer"
                    >
                        <Check size={17} /> {t.save}
                    </button>
                )}
            </div>
        </div>
    );
};

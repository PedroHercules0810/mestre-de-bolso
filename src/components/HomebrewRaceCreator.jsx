import React, { useState } from 'react';
import {
    Users, Sparkles, Plus, Trash2, Edit3, Check, X, ArrowRight,
    Layers, GitBranch, Footprints, Eye
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { ModalPortal } from './ModalPortal';
import { generateHomebrewSlug, formatDistanceUnits } from '../utils/helpers';
import {
    RACE_SIZE_CATEGORIES,
    RACE_SPEED_PRESETS,
    RACE_DARKVISION_PRESETS,
    createDefaultRaceTraits,
    buildHomebrewRaceData
} from '../utils/raceCreatorUtils';

const createInitialRaceForm = (lang = 'pt') => ({
    name: '',
    tagline: '',
    creatureType: lang === 'pt' ? 'Humanoide' : 'Humanoid',
    sizeCategory: 'Medium',
    sizeDetail: '',
    speed: '30 ft.',
    darkvision: '60 ft.',
    lifespan: lang === 'pt' ? '~120 anos' : '~120 years',
    languages: lang === 'pt' ? 'Comum e um idioma ancestral' : 'Common and one ancestral language',
    traits: createDefaultRaceTraits(lang),
    lineages: []
});

const getLoc = (val, lang) => {
    if (!val) return '';
    if (typeof val === 'string') return val;
    return val[lang] || val.pt || val.en || '';
};

export const RaceFullPreviewCard = ({ raceObj, lang, unitSystem = 'm' }) => {
    if (!raceObj || typeof raceObj !== 'object') return null;
    return (
        <div className="space-y-3">
            <div className="bg-[#2B2C30] p-3.5 rounded-2xl border border-[#453745] space-y-2.5">
                <div className="flex items-start justify-between gap-2 border-b border-[#453745] pb-2.5">
                    <div className="min-w-0">
                        <h4 className="text-base font-black text-[#FF1457] leading-tight text-balance">
                            {getLoc(raceObj.name, lang)}
                        </h4>
                        <span className="text-[10px] font-bold uppercase text-gray-400">
                            {getLoc(raceObj.creatureType, lang)} • {formatDistanceUnits(getLoc(raceObj.size, lang), unitSystem)}
                        </span>
                        <p className="text-xs text-gray-300 mt-1 text-pretty">
                            {getLoc(raceObj.tagline, lang)}
                        </p>
                    </div>
                    <div className="bg-[#35313B] px-2.5 py-1.5 rounded-xl border border-[#FF1457]/40 text-center shrink-0">
                        <div className="text-xs font-black text-[#FF1457] tabular-nums">
                            {formatDistanceUnits(raceObj.speed, unitSystem)}
                        </div>
                        <div className="text-[8px] text-gray-400 uppercase font-bold">
                            {lang === 'pt' ? 'Desloc.' : 'Speed'}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-[#35313B] p-2 rounded-xl border border-[#453745]">
                        <span className="text-[9px] font-bold uppercase text-[#FF1457] flex items-center gap-1">
                            <Eye size={10} /> {lang === 'pt' ? 'Visão no Escuro' : 'Darkvision'}
                        </span>
                        <span className="font-bold text-white text-[11px] tabular-nums">
                            {raceObj.darkvision
                                ? formatDistanceUnits(raceObj.darkvision, unitSystem)
                                : (lang === 'pt' ? 'Normal' : 'None')}
                        </span>
                    </div>
                    <div className="bg-[#35313B] p-2 rounded-xl border border-[#453745]">
                        <span className="text-[9px] font-bold uppercase text-[#FF1457] block">
                            {lang === 'pt' ? 'Idiomas' : 'Languages'}
                        </span>
                        <span className="font-bold text-white text-[11px] truncate block">
                            {getLoc(raceObj.languages, lang)}
                        </span>
                    </div>
                </div>

                <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-black uppercase text-[#FF1457] flex items-center gap-1">
                        <Sparkles size={11} /> {lang === 'pt' ? 'Traços Raciais' : 'Racial Traits'} ({(raceObj.traits || []).length})
                    </span>
                    {(raceObj.traits || []).map((tr, idx) => (
                        <div key={idx} className="bg-[#35313B] p-2.5 rounded-xl border border-[#453745] text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-white">
                                    {formatDistanceUnits(getLoc(tr.name, lang), unitSystem)}
                                </span>
                                {tr.level > 1 && (
                                    <span className="text-[9px] font-black text-[#FF1457] bg-[#2B2C30] px-1.5 py-0.5 rounded tabular-nums">
                                        {lang === 'pt' ? `${tr.level}º Nv.` : `Lvl ${tr.level}`}
                                    </span>
                                )}
                            </div>
                            <p className="text-gray-300 leading-relaxed text-pretty">
                                {formatDistanceUnits(getLoc(tr.desc, lang), unitSystem)}
                            </p>
                        </div>
                    ))}
                </div>

                {Array.isArray(raceObj.lineages) && raceObj.lineages.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-[#453745]">
                        <span className="text-[10px] font-black uppercase text-[#FF1457] flex items-center gap-1">
                            <GitBranch size={11} /> {lang === 'pt' ? 'Linhagens / Sub-raças' : 'Lineages / Subraces'} ({raceObj.lineages.length})
                        </span>
                        {raceObj.lineages.map((lin, idx) => (
                            <div key={idx} className="bg-[#35313B] p-2.5 rounded-xl border border-[#FF1457]/30 text-xs space-y-0.5">
                                <div className="font-bold text-white">
                                    {formatDistanceUnits(getLoc(lin.name, lang), unitSystem)}
                                </div>
                                {lin.summary && (
                                    <div className="text-[10px] text-[#FF1457] font-semibold">
                                        {formatDistanceUnits(getLoc(lin.summary, lang), unitSystem)}
                                    </div>
                                )}
                                <p className="text-gray-300 leading-relaxed text-pretty">
                                    {formatDistanceUnits(getLoc(lin.desc, lang), unitSystem)}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export const HomebrewRaceCreator = () => {
    const {
        t, lang, unitSystem = 'm',
        homebrewRaces, setHomebrewRaces,
        compendiumRaces, sendHomebrewToRaces, removeRaceFromCompendium,
        showToast
    } = useAppContext();

    const [raceActiveTab, setRaceActiveTab] = useState('create');
    const [editingRaceId, setEditingRaceId] = useState(null);
    const [raceForm, setRaceForm] = useState(() => createInitialRaceForm(lang));
    const [expandedRaces, setExpandedRaces] = useState({});
    const [confirmDeleteRaceId, setConfirmDeleteRaceId] = useState(null);

    const updateRaceField = (key, value) => {
        setRaceForm(prev => ({ ...prev, [key]: value }));
    };

    const handleAddTrait = () => {
        setRaceForm(prev => ({
            ...prev,
            traits: [...prev.traits, { name: '', level: 1, desc: '' }]
        }));
    };

    const handleUpdateTrait = (idx, field, val) => {
        setRaceForm(prev => ({
            ...prev,
            traits: prev.traits.map((tr, i) => i === idx ? { ...tr, [field]: val } : tr)
        }));
    };

    const handleRemoveTrait = (idx) => {
        setRaceForm(prev => ({
            ...prev,
            traits: prev.traits.filter((_, i) => i !== idx)
        }));
    };

    const handleAddLineage = () => {
        setRaceForm(prev => ({
            ...prev,
            lineages: [...prev.lineages, { name: '', summary: '', desc: '' }]
        }));
    };

    const handleUpdateLineage = (idx, field, val) => {
        setRaceForm(prev => ({
            ...prev,
            lineages: prev.lineages.map((lin, i) => i === idx ? { ...lin, [field]: val } : lin)
        }));
    };

    const handleRemoveLineage = (idx) => {
        setRaceForm(prev => ({
            ...prev,
            lineages: prev.lineages.filter((_, i) => i !== idx)
        }));
    };

    const livePreviewRaceObj = buildHomebrewRaceData(raceForm, editingRaceId || 'preview-hb-race');

    const saveRaceLocal = (raceObj) => {
        setHomebrewRaces(prev => {
            const exists = prev.some(r => r.id === raceObj.id);
            if (exists) {
                return prev.map(r => r.id === raceObj.id ? raceObj : r);
            }
            return [raceObj, ...prev];
        });
    };

    const handleSaveHomebrewRace = (e, alsoSendToRaces = false) => {
        if (e) e.preventDefault();
        if (!raceForm.name.trim()) return;

        const raceObj = buildHomebrewRaceData(raceForm, editingRaceId, generateHomebrewSlug);
        saveRaceLocal(raceObj);

        if (alsoSendToRaces) {
            sendHomebrewToRaces(raceObj);
        } else {
            showToast(t.homebrewRaceSaved);
        }

        setEditingRaceId(null);
        setRaceForm(createInitialRaceForm(lang));
        setRaceActiveTab('list');
    };

    const handleEditHomebrewRace = (race) => {
        setEditingRaceId(race.id);
        if (race.homebrew_meta?.rawForm) {
            const raw = race.homebrew_meta.rawForm;
            setRaceForm({
                ...createInitialRaceForm(lang),
                ...raw,
                traits: Array.isArray(raw.traits) ? raw.traits : createDefaultRaceTraits(lang),
                lineages: Array.isArray(raw.lineages) ? raw.lineages : []
            });
        } else {
            setRaceForm({
                ...createInitialRaceForm(lang),
                name: getLoc(race.name, lang),
                tagline: getLoc(race.tagline, lang),
                creatureType: getLoc(race.creatureType, lang) || 'Humanoide',
                sizeCategory: race.sizeCategory || 'Medium',
                speed: race.speed || '30 ft.',
                darkvision: race.darkvision || '',
                lifespan: getLoc(race.lifespan, lang),
                languages: getLoc(race.languages, lang),
                traits: (race.traits || []).map(tr => ({
                    name: getLoc(tr.name, lang),
                    level: tr.level || 1,
                    desc: getLoc(tr.desc, lang)
                })),
                lineages: (race.lineages || []).map(lin => ({
                    name: getLoc(lin.name, lang),
                    summary: getLoc(lin.summary, lang),
                    desc: getLoc(lin.desc, lang)
                }))
            });
        }
        setRaceActiveTab('create');
    };

    const handleDeleteHomebrewRace = (id) => {
        const target = homebrewRaces.find(r => r.id === id);
        setHomebrewRaces(prev => prev.filter(r => r.id !== id));
        removeRaceFromCompendium(id, target?.name);
        setConfirmDeleteRaceId(null);
    };

    const isInRacesCompendium = (id) => Array.isArray(compendiumRaces) && compendiumRaces.some(r => r.id === id);

    return (
        <div className="animate-in fade-in">
            {/* Sub-Abas: Criar Raça vs Minhas Raças */}
            <div className="flex bg-[#35313B] p-1 rounded-xl mb-4 border border-[#453745] shadow-inner">
                <button
                    type="button"
                    onClick={() => setRaceActiveTab('create')}
                    className={`flex-1 min-h-[40px] py-2.5 rounded-lg font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                        raceActiveTab === 'create' ? 'bg-[#FF1457] text-white shadow' : 'text-gray-400 hover:text-white'
                    }`}
                >
                    <Sparkles size={14} /> {t.createHomebrewRace}
                </button>
                <button
                    type="button"
                    onClick={() => setRaceActiveTab('list')}
                    className={`flex-1 min-h-[40px] py-2.5 rounded-lg font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                        raceActiveTab === 'list' ? 'bg-[#FF1457] text-white shadow' : 'text-gray-400 hover:text-white'
                    }`}
                >
                    <Users size={14} /> {t.myHomebrewRaces} ({homebrewRaces.length})
                </button>
            </div>

            {raceActiveTab === 'create' && (
                <form onSubmit={(e) => handleSaveHomebrewRace(e, false)} className="space-y-4">
                    {/* 1. IDENTIDADE E BASE DA RAÇA */}
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-bold text-[#FF1457] uppercase flex items-center gap-1.5">
                                <Users size={14} /> {lang === 'pt' ? '1. Identidade & Características Base' : '1. Species Identity & Core'}
                            </h3>
                            {editingRaceId && (
                                <button
                                    type="button"
                                    onClick={() => { setEditingRaceId(null); setRaceForm(createInitialRaceForm(lang)); }}
                                    className="text-[10px] bg-[#2B2C30] px-2.5 py-1 rounded text-gray-300 hover:text-white cursor-pointer"
                                >
                                    {t.cancel}
                                </button>
                            )}
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.raceName} *</label>
                            <input
                                type="text"
                                required
                                placeholder={lang === 'pt' ? 'Ex: Forjado Bélico (Warforged), Tabaxi...' : 'e.g., Warforged, Tabaxi...'}
                                value={raceForm.name}
                                onChange={e => updateRaceField('name', e.target.value)}
                                className="w-full min-h-[44px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl p-3 text-sm outline-none focus:border-[#FF1457]"
                            />
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.raceTagline}</label>
                            <input
                                type="text"
                                placeholder={lang === 'pt' ? 'Ex: Guardiões vivos feitos de madeira, metal e magia arcana.' : 'e.g., Living constructs forged of wood, steel, and arcane magic.'}
                                value={raceForm.tagline}
                                onChange={e => updateRaceField('tagline', e.target.value)}
                                className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl p-2.5 text-xs outline-none focus:border-[#FF1457]"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.creatureTypeLabel}</label>
                                <input
                                    type="text"
                                    placeholder={lang === 'pt' ? 'Humanoide, Fada, Construto...' : 'Humanoid, Fey, Construct...'}
                                    value={raceForm.creatureType}
                                    onChange={e => updateRaceField('creatureType', e.target.value)}
                                    className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl p-2.5 text-xs outline-none focus:border-[#FF1457]"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.raceSizeLabel}</label>
                                <select
                                    value={raceForm.sizeCategory}
                                    onChange={e => updateRaceField('sizeCategory', e.target.value)}
                                    className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl p-2.5 text-xs font-bold outline-none focus:border-[#FF1457]"
                                >
                                    {RACE_SIZE_CATEGORIES.map(sz => (
                                        <option key={sz.id} value={sz.id}>
                                            {lang === 'pt' ? sz.pt : sz.en}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="text-xs text-gray-400 font-semibold mb-1 flex items-center gap-1">
                                    <Footprints size={12} className="text-[#FF1457]" /> {t.raceSpeedLabel}
                                </label>
                                <select
                                    value={raceForm.speed}
                                    onChange={e => updateRaceField('speed', e.target.value)}
                                    className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl p-2.5 text-xs font-bold outline-none focus:border-[#FF1457]"
                                >
                                    {RACE_SPEED_PRESETS.map(sp => (
                                        <option key={sp.id} value={sp.id}>
                                            {formatDistanceUnits(sp.id, unitSystem)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs text-gray-400 font-semibold mb-1 flex items-center gap-1">
                                    <Eye size={12} className="text-[#FF1457]" /> {t.darkvisionLabel}
                                </label>
                                <select
                                    value={raceForm.darkvision}
                                    onChange={e => updateRaceField('darkvision', e.target.value)}
                                    className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl p-2.5 text-xs font-bold outline-none focus:border-[#FF1457]"
                                >
                                    {RACE_DARKVISION_PRESETS.map(dv => (
                                        <option key={dv.id} value={dv.id}>
                                            {dv.id ? formatDistanceUnits(dv.id, unitSystem) : (lang === 'pt' ? dv.pt : dv.en)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.lifespanLabel}</label>
                                <input
                                    type="text"
                                    placeholder={lang === 'pt' ? 'Ex: ~150 anos' : 'e.g., ~150 years'}
                                    value={raceForm.lifespan}
                                    onChange={e => updateRaceField('lifespan', e.target.value)}
                                    className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl p-2.5 text-xs outline-none focus:border-[#FF1457]"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.languagesLabel}</label>
                                <input
                                    type="text"
                                    placeholder={lang === 'pt' ? 'Ex: Comum e Silvestre' : 'e.g., Common and Sylvan'}
                                    value={raceForm.languages}
                                    onChange={e => updateRaceField('languages', e.target.value)}
                                    className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl p-2.5 text-xs outline-none focus:border-[#FF1457]"
                                />
                            </div>
                        </div>
                    </div>

                    {/* 2. TRAÇOS RACIAIS */}
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="text-xs font-bold text-[#FF1457] uppercase flex items-center gap-1.5">
                                <Layers size={14} /> 2. {t.racialTraitsTitle}
                            </h3>
                            <button
                                type="button"
                                onClick={handleAddTrait}
                                className="min-h-[36px] text-[11px] font-bold bg-[#FF1457] hover:opacity-90 text-white px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow cursor-pointer"
                            >
                                <Plus size={13} /> {t.addRacialTrait}
                            </button>
                        </div>

                        <div className="space-y-2.5">
                            {raceForm.traits.map((tr, idx) => (
                                <div key={idx} className="bg-[#2B2C30] p-3 rounded-xl border border-[#453745] space-y-2">
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            placeholder={lang === 'pt' ? 'Nome do Traço (ex: Pele Rochosa)' : 'Trait Name (e.g., Stone Skin)'}
                                            value={tr.name}
                                            onChange={e => handleUpdateTrait(idx, 'name', e.target.value)}
                                            className="flex-1 min-h-[40px] bg-[#35313B] border border-[#453745] text-white rounded-lg p-2 text-xs font-bold outline-none focus:border-[#FF1457]"
                                        />
                                        <select
                                            aria-label={t.spellLevel}
                                            value={tr.level || 1}
                                            onChange={e => handleUpdateTrait(idx, 'level', parseInt(e.target.value, 10) || 1)}
                                            className="min-h-[40px] bg-[#35313B] border border-[#453745] text-[#FF1457] rounded-lg px-2 text-[11px] font-black outline-none"
                                        >
                                            {[1, 3, 5].map(lvl => (
                                                <option key={lvl} value={lvl}>
                                                    {lang === 'pt' ? `${lvl}º Nv.` : `Lvl ${lvl}`}
                                                </option>
                                            ))}
                                        </select>
                                        {raceForm.traits.length > 1 && (
                                            <button
                                                type="button"
                                                aria-label={lang === 'pt' ? 'Remover traço' : 'Remove trait'}
                                                onClick={() => handleRemoveTrait(idx)}
                                                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-gray-400 hover:text-[#FF1457] bg-[#35313B] rounded-lg border border-[#453745] cursor-pointer"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        )}
                                    </div>
                                    <textarea
                                        rows={3}
                                        placeholder={lang === 'pt' ? 'Descreva o efeito mecânico do traço racial...' : 'Describe the mechanical effect of this racial trait...'}
                                        value={tr.desc}
                                        onChange={e => handleUpdateTrait(idx, 'desc', e.target.value)}
                                        className="w-full bg-[#35313B] border border-[#453745] text-gray-200 rounded-lg p-2.5 text-xs outline-none focus:border-[#FF1457] leading-relaxed"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* 3. LINHAGENS / SUB-RAÇAS (OPCIONAL) */}
                    <div className="bg-[#35313B] p-4 rounded-2xl border border-[#453745] space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="text-xs font-bold text-[#FF1457] uppercase flex items-center gap-1.5">
                                <GitBranch size={14} /> 3. {t.lineagesTitle} ({lang === 'pt' ? 'Opcional' : 'Optional'})
                            </h3>
                            <button
                                type="button"
                                onClick={handleAddLineage}
                                className="min-h-[36px] text-[11px] font-bold bg-[#FF1457]/20 text-[#FF1457] hover:bg-[#FF1457] hover:text-white px-2.5 py-1.5 rounded-lg border border-[#FF1457]/40 transition-colors cursor-pointer"
                            >
                                {t.addLineage}
                            </button>
                        </div>

                        {raceForm.lineages.length === 0 ? (
                            <p className="text-xs text-gray-400 bg-[#2B2C30] p-3 rounded-xl border border-[#453745] border-dashed">
                                {lang === 'pt'
                                    ? 'Opcional: adicione sub-raças, legados ou ancestralidades selecionáveis (como nos Elfos, Tieflings ou Golias).'
                                    : 'Optional: add selectable subraces, legacies, or ancestries (like Elves, Tieflings, or Goliaths).'}
                            </p>
                        ) : (
                            <div className="space-y-2.5">
                                {raceForm.lineages.map((lin, idx) => (
                                    <div key={idx} className="bg-[#2B2C30] p-3 rounded-xl border border-[#453745] space-y-2">
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="text"
                                                placeholder={lang === 'pt' ? 'Nome da Linhagem / Sub-raça' : 'Lineage / Subrace Name'}
                                                value={lin.name}
                                                onChange={e => handleUpdateLineage(idx, 'name', e.target.value)}
                                                className="flex-1 min-h-[40px] bg-[#35313B] border border-[#453745] text-white rounded-lg p-2 text-xs font-bold outline-none focus:border-[#FF1457]"
                                            />
                                            <button
                                                type="button"
                                                aria-label={lang === 'pt' ? 'Remover linhagem' : 'Remove lineage'}
                                                onClick={() => handleRemoveLineage(idx)}
                                                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-gray-400 hover:text-[#FF1457] bg-[#35313B] rounded-lg border border-[#453745] cursor-pointer"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                        <input
                                            type="text"
                                            placeholder={lang === 'pt' ? 'Resumo curto (ex: Resistência a Frio • Passo Nebuloso Nv. 5)' : 'Short summary (e.g., Cold Resistance • Misty Step Lvl 5)'}
                                            value={lin.summary}
                                            onChange={e => handleUpdateLineage(idx, 'summary', e.target.value)}
                                            className="w-full min-h-[38px] bg-[#35313B] border border-[#453745] text-[#FF1457] rounded-lg p-2 text-xs font-semibold outline-none focus:border-[#FF1457]"
                                        />
                                        <textarea
                                            rows={2}
                                            placeholder={lang === 'pt' ? 'Detalhes completos desta linhagem...' : 'Full lineage details...'}
                                            value={lin.desc}
                                            onChange={e => handleUpdateLineage(idx, 'desc', e.target.value)}
                                            className="w-full bg-[#35313B] border border-[#453745] text-gray-200 rounded-lg p-2.5 text-xs outline-none focus:border-[#FF1457] leading-relaxed"
                                        />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* 4. PRÉVIA AO VIVO */}
                    <div className="space-y-2 pt-1">
                        <h3 className="text-xs font-black text-[#FF1457] uppercase flex items-center gap-1.5 px-1">
                            <Sparkles size={14} /> 4. {t.racePreviewTitle}
                        </h3>
                        <RaceFullPreviewCard raceObj={livePreviewRaceObj} lang={lang} unitSystem={unitSystem} />
                    </div>

                    {/* Botões de Salvar Raça Homebrew */}
                    <div className="flex gap-2 pt-2">
                        <button
                            type="submit"
                            className="flex-1 min-h-[48px] bg-[#453745] hover:bg-[#613C4C] border border-[#613C4C] text-white font-bold py-3.5 rounded-xl shadow-lg flex items-center justify-center gap-2 text-xs transition-colors cursor-pointer"
                        >
                            <Check size={16} /> {t.saveHomebrewRace}
                        </button>
                        <button
                            type="button"
                            onClick={(e) => handleSaveHomebrewRace(e, true)}
                            className="flex-1 min-h-[48px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2 text-xs transition-colors active:scale-[0.99] cursor-pointer"
                        >
                            <Users size={16} /> {t.save} & {t.sendToRaces}
                        </button>
                    </div>
                </form>
            )}

            {/* LISTA DE RAÇAS HOMEBREW SALVAS ("MINHAS RAÇAS") */}
            {raceActiveTab === 'list' && (
                <div className="space-y-3 animate-in fade-in">
                    {homebrewRaces.length === 0 ? (
                        <div className="text-center py-12 text-gray-400 bg-[#35313B] rounded-2xl border border-[#453745] border-dashed p-6 space-y-3">
                            <Users size={40} className="mx-auto opacity-40 text-[#FF1457]" />
                            <p className="text-sm italic">{t.noHomebrewRaces}</p>
                            <button
                                type="button"
                                onClick={() => setRaceActiveTab('create')}
                                className="min-h-[44px] bg-[#FF1457] hover:opacity-90 text-white font-bold text-xs px-5 py-2.5 rounded-xl inline-flex items-center gap-1.5 shadow cursor-pointer"
                            >
                                <Plus size={15} /> {t.createHomebrewRace}
                            </button>
                        </div>
                    ) : (
                        homebrewRaces.map(race => {
                            const isExp = !!expandedRaces[race.id];
                            const inComp = isInRacesCompendium(race.id);
                            const displayName = getLoc(race.name, lang);
                            const displayType = getLoc(race.creatureType, lang);

                            return (
                                <div key={race.id} className="bg-[#35313B] rounded-2xl overflow-hidden border border-[#453745] shadow-md">
                                    <div
                                        onClick={() => setExpandedRaces(prev => ({ ...prev, [race.id]: !isExp }))}
                                        className="p-4 flex justify-between items-center cursor-pointer hover:bg-[#453745]/50 transition-colors gap-2"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h4 className="font-bold text-white leading-tight truncate">{displayName}</h4>
                                                <span className="text-[10px] font-black bg-[#2B2C30] text-[#FF1457] px-2 py-0.5 rounded border border-[#FF1457]/40 tabular-nums">
                                                    {formatDistanceUnits(race.speed, unitSystem)}
                                                </span>
                                                {inComp && (
                                                    <span className="text-[10px] font-bold bg-[#FF1457]/20 text-[#FF1457] px-2 py-0.5 rounded-full border border-[#FF1457]/40">
                                                        {t.inRacesCompendium}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-400 mt-0.5">
                                                {displayType} • {(race.traits || []).length} {lang === 'pt' ? 'traço(s)' : 'trait(s)'}
                                                {race.lineages?.length ? ` • ${race.lineages.length} ${lang === 'pt' ? 'linhagem(ns)' : 'lineage(s)'}` : ''}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                                            <button
                                                type="button"
                                                aria-label={lang === 'pt' ? 'Editar raça' : 'Edit race'}
                                                onClick={() => handleEditHomebrewRace(race)}
                                                className="size-9 flex items-center justify-center text-gray-400 hover:text-white bg-[#2B2C30] rounded-lg border border-[#453745] cursor-pointer"
                                            >
                                                <Edit3 size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                aria-label={lang === 'pt' ? 'Excluir raça' : 'Delete race'}
                                                onClick={() => setConfirmDeleteRaceId(race.id)}
                                                className="size-9 flex items-center justify-center text-gray-400 hover:text-[#FF1457] bg-[#2B2C30] rounded-lg border border-[#453745] cursor-pointer"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                            <span className="text-gray-500 pl-1">
                                                {isExp ? <X size={18} /> : <ArrowRight size={18} className="rotate-90" />}
                                            </span>
                                        </div>
                                    </div>

                                    {isExp && (
                                        <div className="p-4 bg-[#2B2C30] border-t border-[#453745] space-y-3">
                                            <div className="flex flex-wrap gap-2">
                                                {!inComp ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => sendHomebrewToRaces(race)}
                                                        className="flex-1 min-h-[44px] bg-[#FF1457] hover:opacity-90 text-white py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                                                    >
                                                        <Users size={14} /> {t.sendToRaces}
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => removeRaceFromCompendium(race.id, race.name)}
                                                        className="flex-1 min-h-[44px] bg-[#453745] hover:bg-[#613C4C] text-gray-200 py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 border border-[#613C4C] cursor-pointer"
                                                    >
                                                        <X size={14} /> {t.removeFromRaces}
                                                    </button>
                                                )}
                                            </div>
                                            <RaceFullPreviewCard raceObj={race} lang={lang} unitSystem={unitSystem} />
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            )}

            {/* Modal de Confirmação de Exclusão de Raça Homebrew */}
            {confirmDeleteRaceId && (
                <ModalPortal>
                <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                    <div className="bg-[#35313B] p-6 rounded-2xl border border-[#FF1457]/50 shadow-2xl max-w-sm w-full text-center">
                        <Trash2 size={40} className="mx-auto text-[#FF1457] mb-3" />
                        <p className="text-white font-bold mb-6 text-sm text-pretty">{t.deleteHomebrewRaceConfirm}</p>
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={() => setConfirmDeleteRaceId(null)}
                                className="flex-1 min-h-[44px] bg-[#453745] hover:bg-[#613C4C] text-white font-bold py-2.5 rounded-xl text-sm cursor-pointer"
                            >
                                {t.cancel}
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDeleteHomebrewRace(confirmDeleteRaceId)}
                                className="flex-1 min-h-[44px] bg-[#FF1457] hover:bg-[#d10e46] text-white font-bold py-2.5 rounded-xl text-sm cursor-pointer"
                            >
                                <Trash2 size={16} className="inline mr-1" /> Delete
                            </button>
                        </div>
                    </div>
                </div>
                </ModalPortal>
            )}
        </div>
    );
};

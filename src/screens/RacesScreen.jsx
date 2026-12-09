import React, { useState } from 'react';
import {
    Users, Sparkles, Shield, Flame, Compass, Eye, Footprints, Ruler,
    Clock, MessageSquare, Search, X, ChevronDown, ChevronRight, Layers,
    GitBranch, Trash2, Crown, Mountain, Sun, Zap
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { formatDistanceUnits } from '../utils/helpers';
import { RACES_DATA } from '../constants/racesData';

const RACE_ICONS = {
    aasimar: Sun,
    dwarf: Shield,
    dragonborn: Flame,
    elf: Sparkles,
    gnome: Zap,
    goliath: Mountain,
    halfling: Compass,
    human: Users,
    orc: Crown,
    tiefling: Flame
};

const getLocalized = (val, lang) => {
    if (!val) return '';
    if (typeof val === 'string') return val;
    return val[lang] || val.pt || val.en || '';
};

const getSizeShortBadge = (sizeCategory, lang) => {
    if (sizeCategory === 'Small') return lang === 'pt' ? 'Peq.' : 'Small';
    if (sizeCategory === 'Medium or Small') return lang === 'pt' ? 'Méd/Peq' : 'Med/Sm';
    return lang === 'pt' ? 'Méd.' : 'Med';
};

export const RacesScreen = () => {
    const { lang, unitSystem = 'm', t, compendiumRaces, removeRaceFromCompendium } = useAppContext();
    const [selectedRaceId, setSelectedRaceId] = useState('aasimar');
    const [sizeFilter, setSizeFilter] = useState('Any');
    const [searchTerm, setSearchTerm] = useState('');
    const [showTraits, setShowTraits] = useState(true);
    const [showLineages, setShowLineages] = useState(true);
    const [collapsedLineages, setCollapsedLineages] = useState({});

    const allRaces = [...RACES_DATA, ...(Array.isArray(compendiumRaces) ? compendiumRaces : [])];

    const visibleRaces = allRaces.filter(r => {
        if (sizeFilter === 'Any') return true;
        if (sizeFilter === 'Small') return r.sizeCategory === 'Small' || r.sizeCategory === 'Medium or Small';
        if (sizeFilter === 'Medium') return r.sizeCategory === 'Medium' || r.sizeCategory === 'Medium or Small';
        return true;
    });

    const activeRace =
        visibleRaces.find(r => r.id === selectedRaceId) ||
        allRaces.find(r => r.id === selectedRaceId) ||
        allRaces[0];

    const ActiveIcon = RACE_ICONS[activeRace.id] || Users;
    const normalizedSearch = searchTerm.trim().toLowerCase();

    const filteredTraits = (activeRace.traits || []).filter(tr => {
        if (!normalizedSearch) return true;
        return (
            getLocalized(tr.name, 'pt').toLowerCase().includes(normalizedSearch) ||
            getLocalized(tr.name, 'en').toLowerCase().includes(normalizedSearch) ||
            getLocalized(tr.desc, 'pt').toLowerCase().includes(normalizedSearch) ||
            getLocalized(tr.desc, 'en').toLowerCase().includes(normalizedSearch)
        );
    });

    const filteredLineages = (activeRace.lineages || []).filter(lin => {
        if (!normalizedSearch) return true;
        return (
            getLocalized(lin.name, 'pt').toLowerCase().includes(normalizedSearch) ||
            getLocalized(lin.name, 'en').toLowerCase().includes(normalizedSearch) ||
            getLocalized(lin.summary, 'pt').toLowerCase().includes(normalizedSearch) ||
            getLocalized(lin.summary, 'en').toLowerCase().includes(normalizedSearch) ||
            getLocalized(lin.desc, 'pt').toLowerCase().includes(normalizedSearch) ||
            getLocalized(lin.desc, 'en').toLowerCase().includes(normalizedSearch)
        );
    });

    const toggleLineageCard = (idx) => {
        setCollapsedLineages(prev => ({
            ...prev,
            [`${activeRace.id}-${idx}`]: !prev[`${activeRace.id}-${idx}`]
        }));
    };

    const expandAllLineages = () => setCollapsedLineages({});
    const collapseAllLineages = () => {
        const next = {};
        (activeRace.lineages || []).forEach((_, idx) => {
            next[`${activeRace.id}-${idx}`] = true;
        });
        setCollapsedLineages(next);
    };

    return (
        <div className="p-4 pb-10 max-w-lg mx-auto space-y-4 animate-in fade-in">
            {/* Grade Seletora das Raças D&D 5.5e + Homebrew */}
            <div className="bg-[#35313B] p-3 rounded-2xl border border-[#453745] shadow-md space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#FF1457] flex items-center gap-1.5">
                        <Users size={13} /> {lang === 'pt' ? 'Raças D&D 5.5e (2024)' : 'D&D 5.5e Species (2024)'}
                    </span>
                    <div className="flex items-center gap-1.5">
                        <select
                            aria-label={t.raceSizeLabel}
                            value={sizeFilter}
                            onChange={e => setSizeFilter(e.target.value)}
                            className="bg-[#2B2C30] border border-[#453745] text-gray-200 rounded-lg px-2 py-1 text-[10px] font-bold outline-none focus:border-[#FF1457] cursor-pointer"
                        >
                            <option value="Any">{lang === 'pt' ? 'Todos Tam.' : 'All Sizes'}</option>
                            <option value="Medium">{lang === 'pt' ? 'Médio' : 'Medium'}</option>
                            <option value="Small">{lang === 'pt' ? 'Pequeno' : 'Small'}</option>
                        </select>
                        <span className="text-[10px] text-gray-400 font-bold tabular-nums">
                            {visibleRaces.length}
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {visibleRaces.map(race => {
                        const IconComp = RACE_ICONS[race.id] || Users;
                        const isSelected = race.id === activeRace.id;
                        return (
                            <button
                                key={race.id}
                                type="button"
                                onClick={() => {
                                    setSelectedRaceId(race.id);
                                    setSearchTerm('');
                                }}
                                className={`min-h-[48px] p-2.5 rounded-xl border text-left transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1457] flex flex-col justify-between ${
                                    isSelected
                                        ? 'bg-gradient-to-br from-[#FF1457] to-[#613C4C] border-[#FF1457] text-white shadow-lg shadow-[#FF1457]/25'
                                        : 'bg-[#2B2C30] border-[#453745] text-gray-300 hover:border-[#FF1457]/50 hover:text-white'
                                }`}
                            >
                                <div className="flex items-center justify-between w-full mb-1 gap-1">
                                    <div className="flex items-center gap-1 min-w-0">
                                        <IconComp size={14} className={isSelected ? 'text-white shrink-0' : 'text-[#FF1457] shrink-0'} />
                                        {race.isHomebrew && (
                                            <span className="text-[8px] font-black bg-[#FF1457] text-white px-1 rounded">
                                                HB
                                            </span>
                                        )}
                                    </div>
                                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded tabular-nums shrink-0 ${
                                        isSelected ? 'bg-black/30 text-white' : 'bg-[#35313B] text-gray-400'
                                    }`}>
                                        {formatDistanceUnits(race.speed, unitSystem)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-1 w-full">
                                    <span className="font-bold text-xs leading-tight truncate">
                                        {getLocalized(race.name, lang)}
                                    </span>
                                    <span className={`text-[9px] font-semibold shrink-0 ${isSelected ? 'text-white/80' : 'text-gray-500'}`}>
                                        {getSizeShortBadge(race.sizeCategory, lang)}
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Banner Principal & CORE DA RAÇA */}
            <div className="bg-gradient-to-br from-[#613C4C] via-[#35313B] to-[#2B2C30] rounded-2xl border border-[#FF1457]/40 shadow-xl overflow-hidden">
                <div className="p-4 border-b border-[#453745] flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="size-10 rounded-xl bg-[#2B2C30] border border-[#FF1457]/40 text-[#FF1457] flex items-center justify-center shrink-0">
                                <ActiveIcon size={20} />
                            </span>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h2 className="text-xl font-black text-white text-balance leading-none">
                                        {getLocalized(activeRace.name, lang)}
                                    </h2>
                                    {activeRace.isHomebrew && (
                                        <span className="text-[9px] font-black bg-[#FF1457]/20 text-[#FF1457] px-2 py-0.5 rounded-full border border-[#FF1457]/40 uppercase">
                                            Homebrew
                                        </span>
                                    )}
                                </div>
                                <span className="text-[10px] font-bold uppercase text-[#FF1457] block mt-0.5">
                                    {getLocalized(activeRace.creatureType, lang)}
                                </span>
                            </div>
                        </div>

                        <p className="text-xs text-gray-300 mt-2.5 leading-relaxed text-pretty">
                            {getLocalized(activeRace.tagline, lang)}
                        </p>

                        {activeRace.isHomebrew && (
                            <button
                                type="button"
                                onClick={() => {
                                    removeRaceFromCompendium(activeRace.id, activeRace.name);
                                    setSelectedRaceId('aasimar');
                                }}
                                className="mt-3 min-h-[36px] bg-[#2B2C30] hover:bg-[#FF1457] text-gray-300 hover:text-white border border-[#453745] py-1.5 px-3 rounded-lg font-bold text-[11px] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <Trash2 size={13} /> {t.removeFromRaces}
                            </button>
                        )}
                    </div>

                    <div className="bg-[#2B2C30] px-3 py-2 rounded-xl border border-[#FF1457]/40 text-center shrink-0">
                        <div className="text-sm font-black text-[#FF1457] leading-none tabular-nums">
                            {formatDistanceUnits(activeRace.speed, unitSystem)}
                        </div>
                        <div className="text-[9px] text-gray-400 font-bold uppercase mt-1">
                            {t.speed}
                        </div>
                    </div>
                </div>

                {/* Traços Base (Tamanho, Visão no Escuro, Expectativa de Vida, Idiomas) */}
                <div className="p-4 bg-[#2B2C30]/75 space-y-2.5">
                    <h3 className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                        <Layers size={14} /> {lang === 'pt' ? 'Características Biológicas & Base' : 'Core Species Traits'}
                    </h3>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-[#35313B] p-2.5 rounded-xl border border-[#453745]">
                            <span className="text-[10px] font-bold uppercase text-[#FF1457] flex items-center gap-1">
                                <Footprints size={11} /> {t.raceSpeedLabel}
                            </span>
                            <span className="font-bold text-white mt-0.5 block tabular-nums">
                                {formatDistanceUnits(activeRace.speed, unitSystem)}
                            </span>
                        </div>
                        <div className="bg-[#35313B] p-2.5 rounded-xl border border-[#453745]">
                            <span className="text-[10px] font-bold uppercase text-[#FF1457] flex items-center gap-1">
                                <Eye size={11} /> {t.darkvisionLabel}
                            </span>
                            <span className="font-bold text-white mt-0.5 block tabular-nums">
                                {activeRace.darkvision
                                    ? formatDistanceUnits(activeRace.darkvision, unitSystem)
                                    : (lang === 'pt' ? 'Normal' : 'None')}
                            </span>
                        </div>
                    </div>

                    <div className="bg-[#35313B] p-3 rounded-xl border border-[#453745] text-xs space-y-2">
                        <div>
                            <span className="text-[10px] font-bold uppercase text-[#FF1457] flex items-center gap-1">
                                <Ruler size={11} /> {t.raceSizeLabel}
                            </span>
                            <p className="text-gray-200 text-[11px] leading-relaxed mt-0.5">
                                {formatDistanceUnits(getLocalized(activeRace.size, lang), unitSystem)}
                            </p>
                        </div>
                        <div className="border-t border-[#453745] pt-2 grid grid-cols-2 gap-2">
                            <div>
                                <span className="text-[10px] font-bold uppercase text-[#FF1457] flex items-center gap-1">
                                    <Clock size={11} /> {t.lifespanLabel}
                                </span>
                                <p className="text-gray-200 text-[11px] mt-0.5 tabular-nums">
                                    {getLocalized(activeRace.lifespan, lang)}
                                </p>
                            </div>
                            <div>
                                <span className="text-[10px] font-bold uppercase text-[#FF1457] flex items-center gap-1">
                                    <MessageSquare size={11} /> {t.languagesLabel}
                                </span>
                                <p className="text-gray-200 text-[11px] mt-0.5">
                                    {getLocalized(activeRace.languages, lang)}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Barra de Busca de Traços & Linhagens */}
            <div className="bg-[#35313B] p-3 rounded-2xl border border-[#453745]">
                <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input
                        type="text"
                        placeholder={t.searchRaceTraits}
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="w-full min-h-[44px] bg-[#2B2C30] text-white py-2.5 pl-9 pr-10 rounded-xl border border-[#453745] outline-none focus:border-[#FF1457] text-xs"
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            aria-label={t.clearDicePool}
                            onClick={() => setSearchTerm('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-white cursor-pointer"
                        >
                            <X size={15} />
                        </button>
                    )}
                </div>
            </div>

            {/* SEÇÃO 1: TRAÇOS RACIAIS */}
            <div className="bg-[#35313B] rounded-2xl border border-[#453745] overflow-hidden shadow-md">
                <button
                    type="button"
                    onClick={() => setShowTraits(prev => !prev)}
                    className="w-full min-h-[48px] p-3.5 bg-gradient-to-r from-[#35313B] to-[#453745]/80 hover:from-[#453745] hover:to-[#613C4C]/60 flex items-center justify-between text-left transition-colors cursor-pointer"
                >
                    <div className="flex items-center gap-2">
                        <Sparkles size={15} className="text-[#FF1457]" />
                        <h3 className="text-xs font-black uppercase text-white">
                            {t.racialTraitsTitle}
                        </h3>
                        <span className="text-[10px] font-bold bg-[#2B2C30] text-[#FF1457] px-2 py-0.5 rounded-full border border-[#FF1457]/30 tabular-nums">
                            {filteredTraits.length}
                        </span>
                    </div>
                    <span className="text-[#FF1457]">
                        {showTraits ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                    </span>
                </button>

                {showTraits && (
                    <div className="p-3.5 bg-[#2B2C30]/80 border-t border-[#453745] space-y-2.5">
                        {filteredTraits.length === 0 ? (
                            <div className="text-center py-6 text-xs text-gray-400 space-y-2">
                                <p>{lang === 'pt' ? 'Nenhum traço corresponde à busca.' : 'No traits match your search.'}</p>
                                {searchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchTerm('')}
                                        className="px-3 py-1.5 rounded-lg bg-[#35313B] border border-[#453745] text-[#FF1457] font-bold cursor-pointer"
                                    >
                                        {lang === 'pt' ? 'Limpar busca' : 'Clear search'}
                                    </button>
                                )}
                            </div>
                        ) : (
                            filteredTraits.map((trait, idx) => (
                                <div
                                    key={idx}
                                    className="bg-[#35313B] p-3.5 rounded-xl border border-[#453745] space-y-1.5"
                                >
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <h4 className="font-bold text-white text-sm flex items-center gap-1.5 text-balance">
                                            <span className="size-1.5 rounded-full bg-[#FF1457] shrink-0" />
                                            {formatDistanceUnits(getLocalized(trait.name, lang), unitSystem)}
                                        </h4>
                                        {trait.level > 1 && (
                                            <span className="text-[10px] font-black bg-[#2B2C30] text-[#FF1457] px-2 py-0.5 rounded-full border border-[#FF1457]/40 tabular-nums">
                                                {lang === 'pt' ? `${trait.level}º Nível` : `Level ${trait.level}`}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-300 leading-relaxed text-pretty">
                                        {formatDistanceUnits(getLocalized(trait.desc, lang), unitSystem)}
                                    </p>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* SEÇÃO 2: LINHAGENS / ANCESTRALIDADES / SUB-RAÇAS (quando houver) */}
            {Array.isArray(activeRace.lineages) && activeRace.lineages.length > 0 && (
                <div className="bg-[#35313B] rounded-2xl border-2 border-[#FF1457]/40 overflow-hidden shadow-xl">
                    <button
                        type="button"
                        onClick={() => setShowLineages(prev => !prev)}
                        className="w-full min-h-[48px] p-3.5 bg-gradient-to-r from-[#613C4C] to-[#35313B] flex items-center justify-between text-left cursor-pointer"
                    >
                        <div className="flex items-center gap-2">
                            <GitBranch size={15} className="text-[#FF1457]" />
                            <div>
                                <h3 className="text-xs font-black uppercase text-white">
                                    {t.lineagesTitle}
                                </h3>
                                <p className="text-[10px] text-gray-300">
                                    {lang === 'pt'
                                        ? `${filteredLineages.length} opções disponíveis para escolha`
                                        : `${filteredLineages.length} selectable options`}
                                </p>
                            </div>
                        </div>
                        <span className="text-[#FF1457]">
                            {showLineages ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                        </span>
                    </button>

                    {showLineages && (
                        <div className="p-3.5 bg-[#2B2C30]/85 border-t border-[#453745] space-y-2.5">
                            <div className="flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={expandAllLineages}
                                    className="text-[10px] font-bold uppercase text-gray-300 hover:text-white bg-[#35313B] px-2.5 py-1.5 rounded-lg border border-[#453745] transition-colors cursor-pointer"
                                >
                                    {t.expandAllLevels}
                                </button>
                                <button
                                    type="button"
                                    onClick={collapseAllLineages}
                                    className="text-[10px] font-bold uppercase text-gray-300 hover:text-white bg-[#35313B] px-2.5 py-1.5 rounded-lg border border-[#453745] transition-colors cursor-pointer"
                                >
                                    {t.collapseAllLevels}
                                </button>
                            </div>

                            {filteredLineages.length === 0 ? (
                                <p className="text-center py-4 text-xs text-gray-400">
                                    {lang === 'pt' ? 'Nenhuma linhagem corresponde à busca.' : 'No lineages match your search.'}
                                </p>
                            ) : (
                                filteredLineages.map((lin, idx) => {
                                    const isCollapsed = !!collapsedLineages[`${activeRace.id}-${idx}`];
                                    return (
                                        <div
                                            key={idx}
                                            className="bg-[#35313B] rounded-xl border border-[#453745] overflow-hidden"
                                        >
                                            <button
                                                type="button"
                                                onClick={() => toggleLineageCard(idx)}
                                                className="w-full min-h-[48px] p-3 flex items-center justify-between gap-2 text-left hover:bg-[#453745]/50 transition-colors cursor-pointer"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <h4 className="font-bold text-white text-sm leading-tight">
                                                        {formatDistanceUnits(getLocalized(lin.name, lang), unitSystem)}
                                                    </h4>
                                                    {lin.summary && (
                                                        <p className="text-[11px] text-[#FF1457] font-semibold mt-0.5 truncate">
                                                            {formatDistanceUnits(getLocalized(lin.summary, lang), unitSystem)}
                                                        </p>
                                                    )}
                                                </div>
                                                <span className="text-[#FF1457] shrink-0">
                                                    {isCollapsed ? <ChevronRight size={17} /> : <ChevronDown size={17} />}
                                                </span>
                                            </button>

                                            {!isCollapsed && (
                                                <div className="p-3 bg-[#2B2C30]/70 border-t border-[#453745] text-xs text-gray-300 leading-relaxed text-pretty">
                                                    {formatDistanceUnits(getLocalized(lin.desc, lang), unitSystem)}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

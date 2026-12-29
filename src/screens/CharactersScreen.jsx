import React, { useState } from 'react';
import {
    UserPlus, Search, Shield, Heart, Edit3, Trash2, Copy,
    Sparkles, Users, Award, ChevronRight, X
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { RACES_DATA } from '../constants/racesData';
import { CLASSES_DATA } from '../constants/classesData';
import { CharacterWizard } from '../components/CharacterWizard';
import { CharacterSheetView } from '../components/CharacterSheetView';
import { ModalPortal } from '../components/ModalPortal';
import {
    CHARACTER_ROLES,
    getLocalizedText,
    getProficiencyBonus,
    mergeUniqueById
} from '../utils/characterUtils';

export const CharactersScreen = ({ onNavigate }) => {
    const {
        t, lang,
        characters, setCharacters,
        compendiumClasses, homebrewClasses,
        compendiumRaces, homebrewRaces,
        addCharacterToTracker, showToast
    } = useAppContext();

    const [mode, setMode] = useState('list'); // 'list' | 'wizard' | 'view'
    const [activeCharId, setActiveCharId] = useState(null);
    const [editingChar, setEditingChar] = useState(null);
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    const [deleteConfirmChar, setDeleteConfirmChar] = useState(null);

    const allRaces = mergeUniqueById(RACES_DATA, compendiumRaces, homebrewRaces);
    const allClasses = mergeUniqueById(CLASSES_DATA, compendiumClasses, homebrewClasses);

    const resolveRace = (char) =>
        allRaces.find(r => r.id === char.raceId) || char.raceSnapshot || null;

    const resolveClass = (char) =>
        allClasses.find(c => c.id === char.classId) || char.classSnapshot || null;

    const activeCharacter = characters.find(c => c.id === activeCharId) || null;

    const handleOpenNew = () => {
        setEditingChar(null);
        setMode('wizard');
    };

    const handleEditChar = (char) => {
        setEditingChar(char);
        setMode('wizard');
    };

    const handleSaveCharacter = (sheet) => {
        setCharacters(prev => {
            const exists = prev.some(c => c.id === sheet.id);
            return exists
                ? prev.map(c => (c.id === sheet.id ? sheet : c))
                : [sheet, ...prev];
        });
        setActiveCharId(sheet.id);
        setEditingChar(null);
        setMode('view');
        showToast(t.characterSavedToast);
    };

    const handleUpdateCharacter = (updatedSheet) => {
        setCharacters(prev => prev.map(c => (c.id === updatedSheet.id ? updatedSheet : c)));
    };

    const handleDuplicateCharacter = (char) => {
        const now = new Date().toISOString();
        const suffix = lang === 'pt' ? '(Cópia)' : '(Copy)';
        let deepCopy;
        try {
            deepCopy = JSON.parse(JSON.stringify(char));
        } catch {
            deepCopy = { ...char };
        }
        const clone = {
            ...deepCopy,
            id: `char-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: `${char.name} ${suffix}`,
            createdAt: now,
            updatedAt: now
        };
        setCharacters(prev => [clone, ...prev]);
        showToast(lang === 'pt' ? `Ficha "${char.name}" duplicada!` : `Sheet "${char.name}" duplicated!`);
    };

    const handleConfirmDelete = () => {
        if (!deleteConfirmChar) return;
        const targetId = deleteConfirmChar.id;
        setCharacters(prev => prev.filter(c => c.id !== targetId));
        if (activeCharId === targetId) {
            setActiveCharId(null);
            setMode('list');
        }
        setDeleteConfirmChar(null);
        showToast(lang === 'pt' ? 'Ficha excluída.' : 'Character sheet deleted.');
    };

    // --- Modo Wizard (Criar ou Editar Ficha) ---
    if (mode === 'wizard') {
        return (
            <div className="p-4 pb-12 max-w-lg mx-auto">
                <CharacterWizard
                    editingChar={editingChar}
                    onSave={handleSaveCharacter}
                    onCancel={() => {
                        if (editingChar && activeCharId === editingChar.id) {
                            setMode('view');
                        } else {
                            setMode('list');
                        }
                        setEditingChar(null);
                    }}
                />
            </div>
        );
    }

    // --- Modo Visualização de Ficha Pronta + Level-Up ---
    if (mode === 'view' && activeCharacter) {
        return (
            <div className="p-4 pb-12 max-w-lg mx-auto">
                <CharacterSheetView
                    character={activeCharacter}
                    onUpdateCharacter={handleUpdateCharacter}
                    onEdit={() => handleEditChar(activeCharacter)}
                    onBack={() => setMode('list')}
                    onNavigate={onNavigate}
                />
            </div>
        );
    }

    // --- Modo Lista de Fichas Salvas ---
    const query = search.trim().toLowerCase();
    const filteredCharacters = characters.filter(char => {
        if (roleFilter !== 'all' && char.role !== roleFilter) return false;
        if (!query) return true;
        const raceName = getLocalizedText(resolveRace(char)?.name, lang).toLowerCase();
        const className = getLocalizedText(resolveClass(char)?.name, lang).toLowerCase();
        return (
            (char.name || '').toLowerCase().includes(query) ||
            raceName.includes(query) ||
            className.includes(query) ||
            (char.subclassName || '').toLowerCase().includes(query) ||
            (char.lineageName || '').toLowerCase().includes(query)
        );
    });

    return (
        <div className="p-4 pb-12 max-w-lg mx-auto space-y-4 animate-in fade-in">
            {/* Botão Principal: Nova Ficha */}
            <button
                type="button"
                onClick={handleOpenNew}
                className="w-full min-h-[48px] bg-[#FF1457] hover:bg-[#e5124e] active:scale-[0.99] text-white font-bold py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 text-sm transition-all cursor-pointer"
            >
                <UserPlus size={18} /> {t.newCharacter}
            </button>

            {/* Busca e Filtros de Tipo (PJ / DMPC / NPC / Vilão) */}
            <div className="bg-[#35313B] p-3 rounded-2xl border border-[#453745] space-y-2.5">
                <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        placeholder={t.searchCharacters}
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl pl-9 pr-3 text-xs outline-none focus:border-[#FF1457]"
                    />
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                    <button
                        type="button"
                        onClick={() => setRoleFilter('all')}
                        className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold shrink-0 border transition-colors cursor-pointer ${
                            roleFilter === 'all'
                                ? 'bg-[#FF1457] border-[#FF1457] text-white'
                                : 'bg-[#2B2C30] border-[#453745] text-gray-300 hover:text-white'
                        }`}
                    >
                        {lang === 'pt' ? `Todos (${characters.length})` : `All (${characters.length})`}
                    </button>
                    {CHARACTER_ROLES.map(r => {
                        const count = characters.filter(c => c.role === r.id).length;
                        const active = roleFilter === r.id;
                        return (
                            <button
                                key={r.id}
                                type="button"
                                onClick={() => setRoleFilter(r.id)}
                                className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold shrink-0 border transition-colors cursor-pointer ${
                                    active
                                        ? 'bg-[#FF1457] border-[#FF1457] text-white'
                                        : 'bg-[#2B2C30] border-[#453745] text-gray-300 hover:text-white'
                                }`}
                            >
                                {lang === 'pt' ? r.pt : r.en} ({count})
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Estado Vazio */}
            {filteredCharacters.length === 0 ? (
                <div className="bg-[#35313B] p-8 rounded-2xl border border-[#453745] text-center space-y-3">
                    <div className="size-12 mx-auto rounded-2xl bg-[#2B2C30] border border-[#FF1457]/40 flex items-center justify-center text-[#FF1457]">
                        <Users size={24} />
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed max-w-xs mx-auto text-pretty">
                        {characters.length === 0
                            ? t.noCharacters
                            : (lang === 'pt' ? 'Nenhuma ficha corresponde aos filtros aplicados.' : 'No sheets match the current filters.')}
                    </p>
                    {characters.length === 0 && (
                        <button
                            type="button"
                            onClick={handleOpenNew}
                            className="min-h-[42px] px-5 bg-[#FF1457] text-white font-bold text-xs rounded-xl inline-flex items-center gap-1.5 shadow cursor-pointer"
                        >
                            <UserPlus size={15} /> {t.newCharacter}
                        </button>
                    )}
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredCharacters.map(char => {
                        const raceObj = resolveRace(char);
                        const classObj = resolveClass(char);
                        const roleObj = CHARACTER_ROLES.find(r => r.id === char.role);
                        const profBonus = getProficiencyBonus(char.level);
                        const isHomebrewBuild = Boolean(raceObj?.isHomebrew || classObj?.isHomebrew);

                        return (
                            <div
                                key={char.id}
                                className="bg-[#35313B] rounded-2xl border border-[#453745] hover:border-[#FF1457]/60 transition-colors overflow-hidden shadow-md"
                            >
                                {/* Área Clicável Principal -> Abre a Ficha Completa */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveCharId(char.id);
                                        setMode('view');
                                    }}
                                    className="w-full p-4 text-left space-y-2.5 cursor-pointer"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <h3 className="text-base font-black text-white truncate">
                                                    {char.name}
                                                </h3>
                                                <span className="text-[9px] font-black uppercase bg-[#FF1457]/20 text-[#FF1457] px-2 py-0.5 rounded-full border border-[#FF1457]/40 shrink-0">
                                                    {roleObj ? (lang === 'pt' ? roleObj.pt : roleObj.en) : char.role}
                                                </span>
                                                {isHomebrewBuild && (
                                                    <span className="text-[9px] font-black uppercase bg-[#613C4C] text-white px-1.5 py-0.5 rounded shrink-0">
                                                        HB
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-300 mt-0.5 flex items-center gap-1 flex-wrap">
                                                <span className="inline-flex items-center gap-1">
                                                    <Users size={11} className="text-[#FF1457]" />
                                                    {getLocalizedText(raceObj?.name, lang) || char.raceId}
                                                    {char.lineageName ? ` (${char.lineageName})` : ''}
                                                </span>
                                                <span className="text-gray-500">•</span>
                                                <span className="inline-flex items-center gap-1 font-bold text-white">
                                                    <Award size={11} className="text-[#FF1457]" />
                                                    {getLocalizedText(classObj?.name, lang) || char.classId}
                                                </span>
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <div className="bg-[#2B2C30] px-2.5 py-1.5 rounded-xl border border-[#FF1457]/40 text-center tabular-nums">
                                                <div className="text-sm font-black text-[#FF1457] leading-none">
                                                    {char.level}º
                                                </div>
                                                <div className="text-[8px] text-gray-400 uppercase font-bold mt-0.5">
                                                    {lang === 'pt' ? 'Nv.' : 'Lvl'}
                                                </div>
                                            </div>
                                            <ChevronRight size={16} className="text-gray-500" />
                                        </div>
                                    </div>

                                    {/* Mini-Resumo de Combate */}
                                    <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
                                        <div className="bg-[#2B2C30] py-1.5 px-2 rounded-xl border border-[#453745] flex items-center justify-center gap-1 text-xs font-bold text-white">
                                            <Heart size={12} className="text-[#FF1457]" />
                                            {char.currentHp ?? char.maxHp}/{char.maxHp}
                                        </div>
                                        <div className="bg-[#2B2C30] py-1.5 px-2 rounded-xl border border-[#453745] flex items-center justify-center gap-1 text-xs font-bold text-white">
                                            <Shield size={12} className="text-[#FF1457]" />
                                            {lang === 'pt' ? 'CA' : 'AC'} {char.ac}
                                        </div>
                                        <div className="bg-[#2B2C30] py-1.5 px-2 rounded-xl border border-[#453745] flex items-center justify-center gap-1 text-xs font-bold text-gray-200">
                                            <Sparkles size={12} className="text-[#FF1457]" />
                                            Prof. +{profBonus}
                                        </div>
                                    </div>
                                </button>

                                {/* Barra de Ações Rápidas do Card */}
                                <div className="px-3 pb-3 pt-1 border-t border-[#453745]/60 bg-[#2B2C30]/50 flex items-center justify-between gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            addCharacterToTracker(char);
                                            if (onNavigate) onNavigate('tracker');
                                        }}
                                        className="flex-1 min-h-[38px] bg-[#FF1457]/15 hover:bg-[#FF1457] text-[#FF1457] hover:text-white border border-[#FF1457]/40 rounded-xl px-3 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                        <Shield size={13} /> {t.sendCharToCombat}
                                    </button>

                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            aria-label={t.editCharacter}
                                            title={t.editCharacter}
                                            onClick={() => handleEditChar(char)}
                                            className="size-9 bg-[#35313B] hover:bg-[#453745] text-gray-300 hover:text-white rounded-xl border border-[#453745] flex items-center justify-center cursor-pointer"
                                        >
                                            <Edit3 size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={lang === 'pt' ? 'Duplicar Ficha' : 'Duplicate Sheet'}
                                            title={lang === 'pt' ? 'Duplicar Ficha' : 'Duplicate Sheet'}
                                            onClick={() => handleDuplicateCharacter(char)}
                                            className="size-9 bg-[#35313B] hover:bg-[#453745] text-gray-300 hover:text-white rounded-xl border border-[#453745] flex items-center justify-center cursor-pointer"
                                        >
                                            <Copy size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={lang === 'pt' ? 'Excluir Ficha' : 'Delete Sheet'}
                                            title={lang === 'pt' ? 'Excluir Ficha' : 'Delete Sheet'}
                                            onClick={() => setDeleteConfirmChar(char)}
                                            className="size-9 bg-[#35313B] hover:bg-[#FF1457]/20 text-gray-400 hover:text-[#FF1457] rounded-xl border border-[#453745] flex items-center justify-center cursor-pointer"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Modal de Confirmação de Exclusão */}
            {deleteConfirmChar && (
                <ModalPortal>
                <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                    <div className="bg-[#35313B] p-5 rounded-2xl border-2 border-[#FF1457]/60 shadow-2xl max-w-sm w-full space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-black text-sm uppercase text-[#FF1457]">
                                {deleteConfirmChar.name}
                            </h3>
                            <button
                                type="button"
                                aria-label="Close"
                                onClick={() => setDeleteConfirmChar(null)}
                                className="p-1.5 text-gray-400 hover:text-white cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        <p className="text-xs text-gray-300 leading-relaxed">
                            {t.deleteCharacterConfirm}
                        </p>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => setDeleteConfirmChar(null)}
                                className="flex-1 min-h-[42px] bg-[#453745] text-white font-bold rounded-xl text-xs cursor-pointer"
                            >
                                {t.cancel}
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmDelete}
                                className="flex-1 min-h-[42px] bg-[#FF1457] text-white font-black rounded-xl text-xs cursor-pointer"
                            >
                                {lang === 'pt' ? 'Excluir' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
                </ModalPortal>
            )}
        </div>
    );
};

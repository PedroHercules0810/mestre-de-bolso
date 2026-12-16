import React, { useState } from 'react';
import {
    Skull, Package, Flame, Settings, RotateCcw, Download, Shield, UserPlus,
    Music, BookMarked, Image, Dices, Book, ChevronDown, ChevronRight
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';

export const MenuScreen = ({ onNavigate }) => {
    const {
        lang, setLang, unitSystem, setUnitSystem, t,
        monsters, items, spells, tracker, characters,
        bardTracks, libraryDocs, galleryImages,
        isSyncing, syncData, debugLogs
    } = useAppContext();

    const [showLogs, setShowLogs] = useState(false);

    const quickAccess = [
        { id: 'tracker', label: t.tracker, icon: Shield, badge: tracker.length > 0 ? String(tracker.length) : null },
        { id: 'characters', label: lang === 'pt' ? 'Fichas' : 'Sheets', icon: UserPlus, badge: characters.length > 0 ? String(characters.length) : null },
        { id: 'bestiary', label: t.bestiary, icon: Book, badge: null },
        { id: 'home', label: t.generator, icon: Dices, badge: null },
        { id: 'bard', label: t.bardMenu, icon: Music, badge: bardTracks.length > 0 ? String(bardTracks.length) : null },
        { id: 'pdf_library', label: t.pdfLibraryMenu, icon: BookMarked, badge: libraryDocs.length > 0 ? String(libraryDocs.length) : null },
        { id: 'gallery', label: t.galleryMenu, icon: Image, badge: galleryImages.length > 0 ? String(galleryImages.length) : null },
        { id: 'grimoire', label: t.grimoire, icon: Flame, badge: null }
    ];

    return (
        <div className="p-4 pb-10 max-w-lg mx-auto space-y-5 animate-in">
            {/* Acesso Rápido à Mesa */}
            {onNavigate && (
                <section className="space-y-2.5">
                    <div className="flex items-center justify-between px-0.5">
                        <h2 className="text-xs font-semibold text-zinc-400">
                            {lang === 'pt' ? 'Acesso rápido' : 'Quick access'}
                        </h2>
                        <span className="text-[11px] text-zinc-500">D&amp;D 5.5e • Offline</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {quickAccess.map(entry => {
                            const Icon = entry.icon;
                            return (
                                <button
                                    key={entry.id}
                                    type="button"
                                    onClick={() => onNavigate(entry.id)}
                                    className="min-h-[68px] bg-[#28292F] hover:bg-[#31323A] active:bg-[#373842] border border-white/[0.08] rounded-2xl p-3 text-left flex flex-col justify-between transition-colors cursor-pointer"
                                >
                                    <div className="flex items-center justify-between gap-1">
                                        <Icon size={18} className="text-[#FF1457]" />
                                        {entry.badge && (
                                            <span className="text-[10px] font-semibold bg-white/[0.07] text-zinc-200 px-1.5 py-0.5 rounded-md tabular-nums">
                                                {entry.badge}
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-xs font-semibold text-zinc-100 truncate">
                                        {entry.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* Resumo do Banco Offline */}
            <section className="bg-[#28292F] rounded-2xl border border-white/[0.08] grid grid-cols-3 divide-x divide-white/[0.08]">
                <div className="p-3.5 text-center">
                    <div className="flex items-center justify-center gap-1.5 text-zinc-400 text-[11px] font-medium">
                        <Skull size={13} className="text-[#FF1457]" />
                        <span>{lang === 'pt' ? 'Monstros' : 'Monsters'}</span>
                    </div>
                    <div className="text-xl font-bold text-white mt-1 tabular-nums">{monsters.length}</div>
                </div>
                <div className="p-3.5 text-center">
                    <div className="flex items-center justify-center gap-1.5 text-zinc-400 text-[11px] font-medium">
                        <Package size={13} className="text-[#FF1457]" />
                        <span>{lang === 'pt' ? 'Itens' : 'Items'}</span>
                    </div>
                    <div className="text-xl font-bold text-white mt-1 tabular-nums">{items.length}</div>
                </div>
                <div className="p-3.5 text-center">
                    <div className="flex items-center justify-center gap-1.5 text-zinc-400 text-[11px] font-medium">
                        <Flame size={13} className="text-[#FF1457]" />
                        <span>{t.spells}</span>
                    </div>
                    <div className="text-xl font-bold text-white mt-1 tabular-nums">{spells ? spells.length : 0}</div>
                </div>
            </section>

            {/* Configurações & Sincronização Offline */}
            <section className="bg-[#28292F] rounded-2xl border border-white/[0.08] overflow-hidden">
                <div className="px-4 py-3 border-b border-white/[0.08] flex items-center gap-2">
                    <Settings size={15} className="text-[#FF1457]" />
                    <h3 className="font-semibold text-sm text-zinc-100">{t.settings}</h3>
                </div>

                <div className="p-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs text-zinc-400 font-medium mb-1.5 block">{t.language}</label>
                            <div className="grid grid-cols-2 gap-1 bg-[#1E1F23] p-1 rounded-xl border border-white/[0.07]">
                                <button
                                    type="button"
                                    onClick={() => setLang('en')}
                                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                        lang === 'en' ? 'bg-[#FF1457] text-white' : 'text-zinc-400 hover:text-zinc-100'
                                    }`}
                                >
                                    English
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setLang('pt')}
                                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                        lang === 'pt' ? 'bg-[#FF1457] text-white' : 'text-zinc-400 hover:text-zinc-100'
                                    }`}
                                >
                                    Português
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="text-xs text-zinc-400 font-medium mb-1.5 block">{t.unitSystemLabel}</label>
                            <div className="grid grid-cols-2 gap-1 bg-[#1E1F23] p-1 rounded-xl border border-white/[0.07]">
                                <button
                                    type="button"
                                    onClick={() => setUnitSystem('m')}
                                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                        unitSystem === 'm' ? 'bg-[#FF1457] text-white' : 'text-zinc-400 hover:text-zinc-100'
                                    }`}
                                >
                                    {t.metersOption}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setUnitSystem('ft')}
                                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                        unitSystem === 'ft' ? 'bg-[#FF1457] text-white' : 'text-zinc-400 hover:text-zinc-100'
                                    }`}
                                >
                                    {t.feetOption}
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="pt-1 border-t border-white/[0.08] space-y-2.5">
                        <label className="text-xs text-zinc-400 font-medium block">
                            {lang === 'pt' ? 'Sincronizar banco offline (SRD 5.2)' : 'Sync offline database (SRD 5.2)'}
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <button
                                type="button"
                                onClick={() => syncData('monsters')}
                                disabled={isSyncing}
                                className="min-h-[44px] bg-[#1E1F23] hover:bg-[#31323A] disabled:opacity-50 border border-white/[0.1] text-zinc-100 font-semibold px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                            >
                                {isSyncing ? <RotateCcw size={14} className="animate-spin text-[#FF1457]" /> : <Download size={14} className="text-[#FF1457]" />}
                                <span>{isSyncing ? t.syncing : t.syncBestiary}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => syncData('items')}
                                disabled={isSyncing}
                                className="min-h-[44px] bg-[#1E1F23] hover:bg-[#31323A] disabled:opacity-50 border border-white/[0.1] text-zinc-100 font-semibold px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                            >
                                {isSyncing ? <RotateCcw size={14} className="animate-spin text-[#FF1457]" /> : <Download size={14} className="text-[#FF1457]" />}
                                <span>{isSyncing ? t.syncing : t.syncItems}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => syncData('spells')}
                                disabled={isSyncing}
                                className="min-h-[44px] bg-[#1E1F23] hover:bg-[#31323A] disabled:opacity-50 border border-white/[0.1] text-zinc-100 font-semibold px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                            >
                                {isSyncing ? <RotateCcw size={14} className="animate-spin text-[#FF1457]" /> : <Download size={14} className="text-[#FF1457]" />}
                                <span>{isSyncing ? t.syncing : t.syncSpells}</span>
                            </button>
                        </div>

                        {/* Log recolhível */}
                        <div className="pt-1">
                            <button
                                type="button"
                                onClick={() => setShowLogs(v => !v)}
                                className="text-xs font-medium text-zinc-400 hover:text-zinc-200 flex items-center gap-1 cursor-pointer"
                            >
                                {showLogs ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                {lang === 'pt' ? 'Registro de sincronização' : 'Sync activity log'}
                            </button>
                            {showLogs && (
                                <div className="mt-2 bg-[#1E1F23] p-3 rounded-xl border border-white/[0.07] h-36 overflow-y-auto font-mono text-[11px] text-zinc-400 flex flex-col-reverse gap-1">
                                    {debugLogs.map((log, i) => (
                                        <div key={i} className="border-b border-white/[0.05] pb-1 last:border-0">
                                            {log}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Créditos */}
            <footer className="px-2 py-2 text-center space-y-1">
                <p className="text-[11px] text-zinc-500 leading-relaxed text-pretty">{t.creditsText}</p>
                <p className="text-xs font-medium text-zinc-400">
                    {t.creator} •{' '}
                    <a href={`mailto:${t.email}`} className="text-[#FF1457] hover:underline">
                        {t.email}
                    </a>
                </p>
            </footer>
        </div>
    );
};

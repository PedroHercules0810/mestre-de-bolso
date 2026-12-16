import React, { useState } from 'react';
import {
  Skull, Book, Dices, Swords, Package, Search, Gem, Shield,
  BookOpen, Settings, ScrollText, X, ChevronRight, Sparkles, Flame, Award, Users, UserPlus, Music, BookMarked, Image
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';

export const Sidebar = ({ isOpen, onClose, onNavigate, currentRoute, t, lang }) => {
    const { itemsTab, setItemsTab } = useAppContext();
    const [expanded, setExpanded] = useState({ monsters: true, items: true, dm: true });

    const toggleCategory = (cat) => setExpanded(prev => ({ ...prev, [cat]: !prev[cat] }));

    const handleNavigate = (route, tab) => {
        if (tab) setItemsTab(tab);
        onNavigate(route);
        onClose();
    };

    const expandableGroups = [
        {
            id: 'monsters', label: lang === 'pt' ? 'Monstros' : 'Monsters', icon: Skull,
            sub: [
                { id: 'bestiary', label: t.bestiary, icon: Book },
                { id: 'home', label: t.generator, icon: Dices },
                { id: 'encounter', label: t.encounter, icon: Swords }
            ]
        },
        {
            id: 'items', label: lang === 'pt' ? 'Itens' : 'Items', icon: Package,
            sub: [
                { id: 'items', tab: 'compendium', label: t.compendiumTitle, icon: Search },
                { id: 'items', tab: 'loot', label: t.lootGenTitle, icon: Gem }
            ]
        },
        {
            id: 'dm', label: lang === 'pt' ? 'Mestre (DM)' : 'Dungeon Master', icon: Shield,
            sub: [
                { id: 'dice', label: t.diceRollerMenu, icon: Dices },
                { id: 'campaigns', label: t.campaigns, icon: ScrollText },
                { id: 'homebrew', label: t.homebrew, icon: Sparkles },
                { id: 'tracker', label: t.tracker, icon: Shield },
                { id: 'library', label: t.library, icon: BookOpen }
            ]
        }
    ];

    const directItems = [
        { id: 'grimoire', label: t.grimoire, icon: Flame },
        { id: 'classes', label: t.classesMenu, icon: Award },
        { id: 'races', label: t.racesMenu, icon: Users },
        { id: 'characters', label: t.charactersMenu, icon: UserPlus },
        { id: 'bard', label: t.bardMenu, icon: Music },
        { id: 'pdf_library', label: t.pdfLibraryMenu, icon: BookMarked },
        { id: 'gallery', label: t.galleryMenu, icon: Image }
    ];

    return (
        <>
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/65 z-40 transition-opacity duration-200"
                    onClick={onClose}
                />
            )}

            <aside
                aria-label="Navigation menu"
                className={`fixed inset-y-0 left-0 w-[80%] max-w-[296px] bg-[#232429] border-r border-white/[0.08] z-50 transform transition-transform duration-200 ease-out overflow-y-auto flex flex-col ${
                    isOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="px-4 pb-3.5 pt-[max(1rem,env(safe-area-inset-top))] border-b border-white/[0.08] flex justify-between items-center bg-[#1E1F23] sticky top-0 z-10">
                    <div>
                        <h2 className="font-bold text-base text-white leading-tight">Mestre de Bolso</h2>
                        <p className="text-[11px] text-zinc-400">D&amp;D 5.5e • Offline</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close menu"
                        className="size-10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.06] rounded-xl transition-colors cursor-pointer"
                    >
                        <X size={19} />
                    </button>
                </div>

                <nav className="p-3 space-y-1 flex-1 pb-[max(2rem,env(safe-area-inset-bottom))]">
                    {/* Categorias expansíveis */}
                    {expandableGroups.map(cat => {
                        const isOpenGroup = !!expanded[cat.id];
                        return (
                            <div key={cat.id} className="pb-1">
                                <button
                                    type="button"
                                    onClick={() => toggleCategory(cat.id)}
                                    className="w-full min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-xl text-zinc-200 hover:bg-white/[0.05] transition-colors cursor-pointer"
                                >
                                    <div className="flex items-center gap-3 font-semibold text-sm">
                                        <cat.icon size={17} className="text-[#FF1457] shrink-0" />
                                        <span>{cat.label}</span>
                                    </div>
                                    <ChevronRight
                                        size={16}
                                        className={`text-zinc-500 transition-transform duration-150 ${isOpenGroup ? 'rotate-90' : 'rotate-0'}`}
                                    />
                                </button>

                                {isOpenGroup && (
                                    <div className="ml-5 pl-3 border-l border-white/[0.08] mt-0.5 space-y-0.5">
                                        {cat.sub.map(subItem => {
                                            const isActive = currentRoute === subItem.id && (!subItem.tab || itemsTab === subItem.tab);
                                            return (
                                                <button
                                                    key={`${subItem.id}-${subItem.tab || ''}`}
                                                    type="button"
                                                    onClick={() => handleNavigate(subItem.id, subItem.tab)}
                                                    className={`w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                                                        isActive
                                                            ? 'bg-[#FF1457]/14 text-[#FF1457] font-semibold'
                                                            : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
                                                    }`}
                                                >
                                                    <subItem.icon size={15} className="shrink-0" />
                                                    <span className="truncate">{subItem.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    <div className="my-2 border-t border-white/[0.08]" />

                    {/* Itens diretos (1 toque) */}
                    <div className="space-y-0.5">
                        {directItems.map(item => {
                            const isActive = currentRoute === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => handleNavigate(item.id)}
                                    className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                                        isActive
                                            ? 'bg-[#FF1457]/14 text-[#FF1457] font-semibold'
                                            : 'text-zinc-200 hover:bg-white/[0.05] hover:text-white'
                                    }`}
                                >
                                    <item.icon size={17} className={isActive ? 'text-[#FF1457] shrink-0' : 'text-zinc-400 shrink-0'} />
                                    <span className="truncate">{item.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="my-2 border-t border-white/[0.08]" />

                    {/* Sistema / Início */}
                    <button
                        type="button"
                        onClick={() => handleNavigate('menu')}
                        className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                            currentRoute === 'menu'
                                ? 'bg-[#FF1457]/14 text-[#FF1457] font-semibold'
                                : 'text-zinc-300 hover:bg-white/[0.05] hover:text-white'
                        }`}
                    >
                        <Settings size={17} className={currentRoute === 'menu' ? 'text-[#FF1457] shrink-0' : 'text-zinc-400 shrink-0'} />
                        <span>{lang === 'pt' ? 'Início & Sistema' : 'Home & System'}</span>
                    </button>
                </nav>
            </aside>
        </>
    );
};

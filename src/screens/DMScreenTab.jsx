import React, { useState } from 'react';
import { Search, BookOpen, TrendingUp, ChevronDown, ChevronUp } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { formatDistanceUnits } from '../utils/helpers';
import { REFERENCE_DATA } from '../constants/referenceData';

export const DMScreenTab = () => {
    const { lang, unitSystem = 'm', t } = useAppContext();
    const [searchTerm, setSearchTerm] = useState("");
    const [xpTableExpanded, setXpTableExpanded] = useState(true);

    const data = REFERENCE_DATA[lang] || REFERENCE_DATA['en'];
    const query = searchTerm.trim().toLowerCase();
    const filteredRules = data.map(category => {
        const categoryTitleMatches = query && category.title.toLowerCase().includes(query);
        const filteredItems = categoryTitleMatches
            ? category.items
            : category.items.filter(item =>
                item.name.toLowerCase().includes(query) ||
                item.desc.toLowerCase().includes(query)
            );
        return { ...category, items: filteredItems };
    }).filter(category => category.items.length > 0);

    const locale = lang === 'pt' ? 'pt-BR' : 'en-US';

    return (
        <div className="p-4 pb-10 max-w-lg mx-auto animate-in space-y-4">
            <div className="relative">
                <Search size={18} className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-zinc-500" />
                <input
                    type="text"
                    placeholder={t.searchRules}
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full min-h-[46px] bg-[#28292F] text-white px-4 pl-10 rounded-xl border border-white/[0.08] outline-none focus:border-[#FF1457] transition-colors text-sm"
                />
            </div>

            <div className="space-y-4">
                {filteredRules.length === 0 ? (
                    <div className="text-center py-10 text-zinc-400 text-sm bg-[#28292F] rounded-2xl border border-white/[0.08] border-dashed">
                        {lang === 'pt' ? 'Nenhuma regra encontrada.' : 'No rules found.'}
                    </div>
                ) : (
                    filteredRules.map((category, idx) => {
                        if (category.isXpTable) {
                            const isOpen = query ? true : xpTableExpanded;
                            return (
                                <div key={idx} className="bg-[#28292F] rounded-2xl border border-white/[0.08] overflow-hidden">
                                    <button
                                        type="button"
                                        onClick={() => setXpTableExpanded(prev => !prev)}
                                        className="w-full p-4 flex items-center justify-between gap-2 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                                    >
                                        <span className="font-bold text-[#FF1457] text-xs uppercase tracking-wider flex items-center gap-2">
                                            <TrendingUp size={15} /> {category.title}
                                        </span>
                                        <span className="text-zinc-400">
                                            {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                        </span>
                                    </button>
                                    {isOpen && (
                                        <div className="px-4 pb-4">
                                            <div className="rounded-xl border border-white/[0.08] overflow-hidden bg-[#1E1F23]">
                                                <div className="grid grid-cols-[56px_1fr_1fr_54px] gap-2 px-3 py-2 bg-[#31323A] text-[10px] font-bold uppercase tracking-wider text-zinc-400 border-b border-white/[0.08]">
                                                    <span>{lang === 'pt' ? 'Nível' : 'Level'}</span>
                                                    <span className="text-right">{lang === 'pt' ? 'XP Total' : 'Total XP'}</span>
                                                    <span className="text-right">{lang === 'pt' ? 'Próx. Nv.' : 'Next Lv.'}</span>
                                                    <span className="text-right">{lang === 'pt' ? 'Prof.' : 'Prof.'}</span>
                                                </div>
                                                <div className="divide-y divide-white/[0.05]">
                                                    {category.items.map((row) => (
                                                        <div
                                                            key={row.level}
                                                            className="grid grid-cols-[56px_1fr_1fr_54px] gap-2 px-3 py-2 text-xs items-center tabular-nums"
                                                        >
                                                            <span className="font-bold text-white">{row.level}º</span>
                                                            <span className="text-right font-semibold text-zinc-200">
                                                                {Number(row.xp).toLocaleString(locale)}
                                                            </span>
                                                            <span className="text-right text-zinc-400">
                                                                {row.deltaToNext != null ? `+${Number(row.deltaToNext).toLocaleString(locale)}` : '—'}
                                                            </span>
                                                            <span className="text-right font-bold text-[#FF1457]">
                                                                +{row.profBonus}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        }

                        return (
                            <div key={idx} className="bg-[#28292F] rounded-2xl p-4 border border-white/[0.08]">
                                <h3 className="font-bold text-[#FF1457] border-b border-white/[0.08] pb-2 mb-3 uppercase text-xs tracking-wider flex items-center gap-2">
                                    <BookOpen size={14} /> {category.title}
                                </h3>
                                <div className="space-y-2.5">
                                    {category.items.map((item, i) => (
                                        <div key={i} className="bg-[#1E1F23] p-3 rounded-xl border border-white/[0.06]">
                                            <h4 className="font-semibold text-white text-sm mb-1">{item.name}</h4>
                                            <p className="text-zinc-400 text-xs leading-relaxed">{formatDistanceUnits(item.desc, unitSystem)}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};

import React, { useState } from 'react';
import { Search, Plus, Check, X } from 'lucide-react';
import { safeText } from '../utils/helpers';
import { normalizeForSearch, translateName, translateSpellName } from '../utils/translators';

const SPELL_LEVEL_CHIPS = [
    { id: 'all', pt: 'Todos', en: 'All' },
    { id: '0', pt: 'Truq.', en: 'Cantrip' },
    { id: '1', pt: '1º', en: '1st' },
    { id: '2', pt: '2º', en: '2nd' },
    { id: '3', pt: '3º', en: '3rd' },
    { id: '4', pt: '4º', en: '4th' },
    { id: '5', pt: '5º', en: '5th' },
    { id: '6+', pt: '6º+', en: '6th+' }
];

export const CatalogSearchPicker = ({
    mode = 'item', // 'spell' | 'item'
    catalog = [],
    selectedList = [],
    onAdd,
    lang = 'pt'
}) => {
    const [query, setQuery] = useState('');
    const [levelFilter, setLevelFilter] = useState('all');

    const isSpell = mode === 'spell';
    const trimmedQuery = query.trim();
    const normQuery = normalizeForSearch(trimmedQuery);
    const shouldShowResults = normQuery.length > 0 || (isSpell && levelFilter !== 'all');

    const isAlreadySelected = (slug, displayName) => {
        const normDisplay = normalizeForSearch(displayName);
        return (Array.isArray(selectedList) ? selectedList : []).some(entry =>
            entry && (
                (slug && entry.slug && entry.slug === slug) ||
                normalizeForSearch(entry.name) === normDisplay
            )
        );
    };

    let filteredMatches = [];
    if (shouldShowResults && Array.isArray(catalog) && catalog.length > 0) {
        filteredMatches = catalog
            .map(entry => {
                const rawName = safeText(entry.name);
                const localizedName = isSpell
                    ? translateSpellName(rawName, lang)
                    : translateName(rawName, lang);
                const ptName = isSpell
                    ? translateSpellName(rawName, 'pt')
                    : translateName(rawName, 'pt');
                const lvl = isSpell ? (parseInt(entry.level ?? entry.level_int ?? 0, 10) || 0) : null;
                return {
                    entry,
                    rawName,
                    localizedName,
                    normRaw: normalizeForSearch(rawName),
                    normPt: normalizeForSearch(ptName),
                    normLoc: normalizeForSearch(localizedName),
                    lvl
                };
            })
            .filter(item => {
                if (isSpell && levelFilter !== 'all') {
                    if (levelFilter === '6+') {
                        if (item.lvl < 6) return false;
                    } else if (String(item.lvl) !== levelFilter) {
                        return false;
                    }
                }
                if (!normQuery) return true;
                return item.normRaw.includes(normQuery) || item.normPt.includes(normQuery);
            })
            .sort((a, b) => {
                if (normQuery) {
                    const aStarts = a.normLoc.startsWith(normQuery) || a.normRaw.startsWith(normQuery) ? 0 : 1;
                    const bStarts = b.normLoc.startsWith(normQuery) || b.normRaw.startsWith(normQuery) ? 0 : 1;
                    if (aStarts !== bStarts) return aStarts - bStarts;
                }
                if (isSpell && a.lvl !== b.lvl) return a.lvl - b.lvl;
                return a.localizedName.localeCompare(b.localizedName);
            });
    }

    const visibleMatches = filteredMatches.slice(0, 25);

    const handleSelectCatalogEntry = (item) => {
        if (isAlreadySelected(item.entry.slug, item.localizedName)) return;
        if (isSpell) {
            onAdd({
                name: item.localizedName,
                level: item.lvl,
                slug: item.entry.slug
            });
        } else {
            onAdd({
                name: item.localizedName,
                qty: 1,
                slug: item.entry.slug
            });
        }
    };

    const handleAddCustom = () => {
        if (!trimmedQuery) return;
        if (isSpell) {
            const defaultLvl = levelFilter !== 'all' && levelFilter !== '6+'
                ? parseInt(levelFilter, 10)
                : 1;
            onAdd({ name: trimmedQuery, level: defaultLvl });
        } else {
            onAdd({ name: trimmedQuery, qty: 1 });
        }
        setQuery('');
    };

    const handleKeyDown = (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (!trimmedQuery) return;
        const exactMatch = visibleMatches.find(
            m => m.normLoc === normQuery || m.normRaw === normQuery
        );
        if (exactMatch && !isAlreadySelected(exactMatch.entry.slug, exactMatch.localizedName)) {
            handleSelectCatalogEntry(exactMatch);
            setQuery('');
        } else {
            handleAddCustom();
        }
    };

    const placeholder = isSpell
        ? (lang === 'pt' ? 'Pesquisar magia (ex: Bola de Fogo, Curar...)' : 'Search spell (e.g., Fireball, Cure Wounds...)')
        : (lang === 'pt' ? 'Pesquisar equipamento ou item (ex: Espada, Poção...)' : 'Search gear or item (e.g., Longsword, Potion...)');

    return (
        <div className="space-y-2">
            {/* Campo de Pesquisa + Botão Limpar */}
            <div className="relative flex items-center">
                <Search size={15} className="absolute left-3 text-gray-400 pointer-events-none" />
                <input
                    type="text"
                    placeholder={placeholder}
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl pl-9 pr-9 text-xs outline-none focus:border-[#FF1457]"
                />
                {query && (
                    <button
                        type="button"
                        aria-label={lang === 'pt' ? 'Limpar pesquisa' : 'Clear search'}
                        onClick={() => setQuery('')}
                        className="absolute right-2.5 p-1 text-gray-400 hover:text-white cursor-pointer"
                    >
                        <X size={14} />
                    </button>
                )}
            </div>

            {/* Chips Rápidos de Círculo de Magia (quando há Grimório) */}
            {isSpell && catalog.length > 0 && (
                <div className="flex gap-1 overflow-x-auto pb-0.5">
                    {SPELL_LEVEL_CHIPS.map(chip => {
                        const active = levelFilter === chip.id;
                        return (
                            <button
                                key={chip.id}
                                type="button"
                                onClick={() => setLevelFilter(chip.id)}
                                className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-bold shrink-0 border transition-colors cursor-pointer ${
                                    active
                                        ? 'bg-[#FF1457] border-[#FF1457] text-white'
                                        : 'bg-[#2B2C30] border-[#453745] text-gray-400 hover:text-white'
                                }`}
                            >
                                {lang === 'pt' ? chip.pt : chip.en}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Painel de Resultados Filtrados */}
            {shouldShowResults ? (
                <div className="bg-[#2B2C30] rounded-xl border border-[#453745] overflow-hidden">
                    {visibleMatches.length > 0 && (
                        <>
                            <div className="px-3 py-1.5 bg-[#35313B]/60 border-b border-[#453745] flex items-center justify-between text-[10px] text-gray-400 font-bold">
                                <span>
                                    {lang === 'pt'
                                        ? `Mostrando ${visibleMatches.length} de ${filteredMatches.length}`
                                        : `Showing ${visibleMatches.length} of ${filteredMatches.length}`}
                                </span>
                                {filteredMatches.length > visibleMatches.length && (
                                    <span className="text-[#FF1457]">
                                        {lang === 'pt' ? 'Refine a busca' : 'Refine search'}
                                    </span>
                                )}
                            </div>
                            <div className="max-h-56 overflow-y-auto divide-y divide-[#453745]/50">
                                {visibleMatches.map(item => {
                                    const added = isAlreadySelected(item.entry.slug, item.localizedName);
                                    const badgeText = isSpell
                                        ? (item.lvl === 0 ? (lang === 'pt' ? 'Truq.' : '0') : `${item.lvl}º`)
                                        : (item.entry.rarity ? String(item.entry.rarity) : null);

                                    return (
                                        <button
                                            key={item.entry.slug || item.rawName}
                                            type="button"
                                            disabled={added}
                                            onClick={() => handleSelectCatalogEntry(item)}
                                            className={`w-full min-h-[42px] px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                                                added
                                                    ? 'bg-emerald-500/10 text-emerald-300 cursor-default'
                                                    : 'hover:bg-[#35313B] text-gray-200 cursor-pointer'
                                            }`}
                                        >
                                            <div className="min-w-0 flex items-center gap-2">
                                                {badgeText && (
                                                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded shrink-0 tabular-nums ${
                                                        isSpell
                                                            ? 'bg-[#FF1457]/20 text-[#FF1457] border border-[#FF1457]/30'
                                                            : 'bg-[#35313B] text-gray-400 border border-[#453745]'
                                                    }`}>
                                                        {badgeText}
                                                    </span>
                                                )}
                                                <div className="min-w-0">
                                                    <div className="text-xs font-bold truncate">
                                                        {item.localizedName}
                                                        {item.entry.isHomebrew && (
                                                            <span className="ml-1.5 text-[8px] font-black bg-[#613C4C] text-white px-1 rounded">
                                                                HB
                                                            </span>
                                                        )}
                                                    </div>
                                                    {lang === 'pt' && item.localizedName.toLowerCase() !== item.rawName.toLowerCase() && (
                                                        <div className="text-[10px] text-gray-500 truncate">
                                                            {item.rawName}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <span className={`shrink-0 flex items-center gap-1 text-[10px] font-black px-2 py-1 rounded-lg ${
                                                added
                                                    ? 'bg-emerald-500/20 text-emerald-300'
                                                    : 'bg-[#FF1457]/20 text-[#FF1457]'
                                            }`}>
                                                {added ? (
                                                    <>
                                                        <Check size={12} /> {lang === 'pt' ? 'Na ficha' : 'Added'}
                                                    </>
                                                ) : (
                                                    <Plus size={14} />
                                                )}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </>
                    )}

                    {/* Botão para adicionar entrada personalizada se o usuário digitou texto */}
                    {trimmedQuery && (
                        <button
                            type="button"
                            onClick={handleAddCustom}
                            className="w-full min-h-[42px] px-3 py-2.5 bg-[#35313B] hover:bg-[#453745] border-t border-[#453745] text-left flex items-center justify-between gap-2 text-xs font-bold text-[#FF1457] cursor-pointer"
                        >
                            <span className="truncate">
                                + {lang === 'pt' ? `Adicionar "${trimmedQuery}" (Personalizado)` : `Add "${trimmedQuery}" (Custom)`}
                            </span>
                            <Plus size={14} className="shrink-0" />
                        </button>
                    )}

                    {!trimmedQuery && visibleMatches.length === 0 && (
                        <div className="p-3 text-center text-xs text-gray-500">
                            {lang === 'pt' ? 'Nenhum resultado para este filtro.' : 'No results for this filter.'}
                        </div>
                    )}
                </div>
            ) : (
                <p className="text-[11px] text-gray-500 px-1">
                    {catalog.length > 0
                        ? (isSpell
                            ? (lang === 'pt'
                                ? `Digite para pesquisar entre ${catalog.length} magias do Grimório ou filtre por círculo acima.`
                                : `Type to search ${catalog.length} Grimoire spells or filter by level above.`)
                            : (lang === 'pt'
                                ? `Digite para pesquisar entre ${catalog.length} itens do Compêndio ou adicionar um item livre.`
                                : `Type to search ${catalog.length} Compendium items or add a custom item.`))
                        : (lang === 'pt'
                            ? 'Digite o nome para adicionar manualmente (sincronize na aba Sistema para buscar no catálogo oficial).'
                            : 'Type a name to add manually (sync in System tab to search the official catalog).')}
                </p>
            )}
        </div>
    );
};

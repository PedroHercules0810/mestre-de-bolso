import React, { useState } from 'react';
import { Play, X, Plus, Heart, Check, UserPlus, Trash2, Shield } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { CONDITIONS } from '../constants/gameData';
import { safeText } from '../utils/helpers';

export const TrackerScreen = () => {
    const { t, tracker, setTracker, clearTracker, currentTurn, setCurrentTurn, round, setRound, lang } = useAppContext();
    const [showAddForm, setShowAddForm] = useState(false);
    const [newName, setNewName] = useState("");
    const [newInit, setNewInit] = useState("");
    const [newHp, setNewHp] = useState("");
    const [showConditionMenu, setShowConditionMenu] = useState(null);
    const [hpInput, setHpInput] = useState({});

    const nextTurn = () => {
        if (tracker.length === 0) return;
        if (currentTurn >= tracker.length - 1) {
            setCurrentTurn(0);
            setRound(r => r + 1);
        } else {
            setCurrentTurn(c => c + 1);
        }
    };

    const updateHp = (idx, delta) => {
        if (idx < 0 || idx >= tracker.length) return;
        const newTracker = tracker.map((item, i) =>
            i === idx ? { ...item, hp: Math.max(0, Math.min(99999, (parseInt(item.hp, 10) || 0) + delta)) } : item
        );
        setTracker(newTracker);
    };

    const updateInitiative = (id, nextInit) => {
        const newTracker = tracker.map(e => (e.id === id ? { ...e, initiative: nextInit } : e));
        setTracker(newTracker);
    };

    const sortTracker = () => {
        const activeId = tracker[currentTurn]?.id;
        const newTracker = [...tracker]
            .map(e => ({ ...e, initiative: parseInt(e.initiative, 10) || 0 }))
            .sort((a, b) => b.initiative - a.initiative);
        setTracker(newTracker);
        if (activeId) {
            const newIdx = newTracker.findIndex(e => e.id === activeId);
            setCurrentTurn(newIdx !== -1 ? newIdx : (newTracker.length > 0 ? 0 : -1));
        } else {
            setCurrentTurn(newTracker.length > 0 ? 0 : -1);
        }
    };

    const toggleCondition = (entityId, conditionId) => {
        const newTracker = tracker.map(entity => {
            if (entity.id === entityId) {
                const has = entity.conditions?.includes(conditionId);
                const conds = entity.conditions || [];
                return { ...entity, conditions: has ? conds.filter(c => c !== conditionId) : [...conds, conditionId] };
            }
            return entity;
        });
        setTracker(newTracker);
        setShowConditionMenu(null);
    };

    const addPlayer = (e) => {
        e.preventDefault();
        const safeHp = Math.max(1, Math.min(99999, parseInt(newHp, 10) || 10));
        const safeInit = Math.max(-99, Math.min(99, parseInt(newInit, 10) || 0));
        const newEntity = {
            id: `custom-${Date.now()}`,
            name: (newName || "").trim() || "Player",
            originalName: (newName || "").trim() || "Player",
            initiative: safeInit,
            hp: safeHp,
            maxHp: safeHp,
            ac: 10,
            isPlayer: true,
            conditions: []
        };
        const activeId = tracker[currentTurn]?.id;
        const newTracker = [...tracker, newEntity].sort((a, b) => b.initiative - a.initiative);
        setTracker(newTracker);
        setShowAddForm(false);
        setNewName("");
        setNewInit("");
        setNewHp("");
        if (activeId) {
            const nextIdx = newTracker.findIndex(item => item.id === activeId);
            setCurrentTurn(nextIdx !== -1 ? nextIdx : 0);
        } else if (currentTurn === -1) {
            setCurrentTurn(0);
        }
    };

    const removeEntity = (id) => {
        const removedIdx = tracker.findIndex(e => e.id === id);
        const newTracker = tracker.filter(e => e.id !== id);
        setTracker(newTracker);
        if (newTracker.length === 0) {
            setCurrentTurn(-1);
        } else if (removedIdx !== -1 && removedIdx < currentTurn) {
            setCurrentTurn(c => Math.max(0, c - 1));
        } else if (currentTurn >= newTracker.length) {
            setCurrentTurn(0);
        }
    };

    const handleHpChange = (id, value) => {
        setHpInput({ ...hpInput, [id]: value });
    };

    const applyHpChange = (idx, id) => {
        const delta = parseInt(hpInput[id], 10);
        if (!Number.isNaN(delta)) {
            updateHp(idx, delta);
        }
        setHpInput({ ...hpInput, [id]: '' });
    };

    return (
        <div className="p-4 pb-10 max-w-lg mx-auto space-y-4 animate-in">
            {/* Barra de Turno e Rodada */}
            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={nextTurn}
                    disabled={tracker.length === 0}
                    className="flex-1 min-h-[48px] bg-[#FF1457] hover:bg-[#e5124e] disabled:opacity-45 text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-sm transition-colors active:scale-[0.99] cursor-pointer"
                >
                    <Play size={16} fill="currentColor" /> {t.nextTurn}
                </button>
                <div className="bg-[#28292F] px-3.5 rounded-xl flex items-center justify-center font-semibold text-zinc-200 border border-white/[0.08] gap-2 text-xs tabular-nums shrink-0">
                    <span>{t.round} <strong className="text-white">{round}</strong></span>
                    <span className="text-zinc-600">|</span>
                    <span>{t.turn} <strong className="text-[#FF1457]">{currentTurn >= 0 ? currentTurn + 1 : 0}</strong></span>
                </div>
            </div>

            {/* Lista de Combatentes */}
            <div className="space-y-2.5">
                {tracker.length === 0 ? (
                    <div className="bg-[#28292F] rounded-2xl border border-white/[0.08] border-dashed py-10 px-6 text-center space-y-2">
                        <Shield size={32} className="mx-auto text-zinc-600" />
                        <p className="text-sm text-zinc-400">
                            {lang === 'pt' ? 'Nenhum combatente na iniciativa.' : 'No combatants in initiative.'}
                        </p>
                    </div>
                ) : (
                    tracker.map((entity, idx) => {
                        const isTurn = currentTurn === idx;
                        const isDead = entity.hp === 0;
                        const isMenuOpen = showConditionMenu === entity.id;
                        const hpPct = Math.max(0, Math.min(100, Math.round(((parseInt(entity.hp, 10) || 0) / Math.max(1, parseInt(entity.maxHp, 10) || 1)) * 100)));
                        const hpBarColor = hpPct > 50 ? 'bg-emerald-500' : hpPct > 25 ? 'bg-amber-400' : 'bg-red-500';
                        const hpTextColor = hpPct > 50 ? 'text-zinc-100' : hpPct > 25 ? 'text-amber-300' : 'text-red-400';

                        return (
                            <div
                                key={entity.id}
                                className={`relative p-3.5 rounded-2xl border transition-colors ${isMenuOpen ? 'z-50' : 'z-10'} ${
                                    isTurn
                                        ? 'bg-[#2E2933] border-[#FF1457]/60 border-l-4 border-l-[#FF1457]'
                                        : 'bg-[#28292F] border-white/[0.08]'
                                } ${isDead ? 'opacity-55' : ''}`}
                            >
                                <div className="flex justify-between items-start gap-2.5">
                                    <div className="flex items-start gap-3 flex-1 min-w-0">
                                        <input
                                            type="number"
                                            aria-label={t.init}
                                            value={entity.initiative}
                                            onChange={(e) => {
                                                const raw = e.target.value;
                                                if (raw === '' || raw === '-') {
                                                    updateInitiative(entity.id, raw);
                                                } else {
                                                    const parsed = parseInt(raw, 10);
                                                    if (!Number.isNaN(parsed)) {
                                                        updateInitiative(entity.id, Math.max(-99, Math.min(99, parsed)));
                                                    }
                                                }
                                            }}
                                            onBlur={sortTracker}
                                            className={`size-12 shrink-0 text-center rounded-xl font-bold text-base tabular-nums outline-none focus:ring-2 focus:ring-[#FF1457] transition-colors border ${
                                                entity.isPlayer
                                                    ? 'bg-sky-500/15 text-sky-300 border-sky-500/35'
                                                    : 'bg-[#1E1F23] text-white border-white/[0.1]'
                                            }`}
                                        />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <h4 className={`font-semibold text-base leading-snug truncate ${entity.isPlayer ? 'text-sky-300' : 'text-white'} ${isDead ? 'line-through' : ''}`}>
                                                    {safeText(entity.name)}
                                                </h4>
                                                {isTurn && (
                                                    <span className="text-[10px] font-semibold bg-[#FF1457]/20 text-[#FF1457] px-2 py-0.5 rounded-md shrink-0">
                                                        {lang === 'pt' ? 'Turno' : 'Turn'}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap gap-1.5 mt-2 relative">
                                                {entity.conditions && entity.conditions.length > 0 && entity.conditions.map(cId => {
                                                    const conf = CONDITIONS.find(c => c.id === cId);
                                                    return conf ? (
                                                        <button
                                                            key={cId}
                                                            type="button"
                                                            onClick={() => toggleCondition(entity.id, cId)}
                                                            className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 text-white cursor-pointer ${conf.color}`}
                                                        >
                                                            {conf.label.split('/')[lang === 'pt' ? 1 : 0] || conf.label.split('/')[0]} <X size={11} />
                                                        </button>
                                                    ) : null;
                                                })}
                                                <button
                                                    type="button"
                                                    onClick={() => setShowConditionMenu(showConditionMenu === entity.id ? null : entity.id)}
                                                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#1E1F23] hover:bg-[#31323A] text-zinc-300 flex items-center gap-1 transition-colors border border-white/[0.08] cursor-pointer"
                                                >
                                                    <Plus size={11} /> Status
                                                </button>

                                                {showConditionMenu === entity.id && (
                                                    <div className="absolute top-full left-0 mt-2 w-48 bg-[#232429] border border-white/[0.12] rounded-xl shadow-2xl z-50 p-1.5 grid grid-cols-1 gap-0.5 max-h-60 overflow-y-auto">
                                                        {CONDITIONS.map(c => {
                                                            const has = entity.conditions?.includes(c.id);
                                                            return (
                                                                <button
                                                                    key={c.id}
                                                                    type="button"
                                                                    onClick={() => toggleCondition(entity.id, c.id)}
                                                                    className={`text-left text-xs px-2.5 py-2 rounded-lg transition-colors font-medium cursor-pointer ${
                                                                        has ? 'bg-[#FF1457]/15 text-[#FF1457] font-semibold' : 'hover:bg-white/[0.06] text-zinc-300'
                                                                    }`}
                                                                >
                                                                    {has ? '✓ ' : ''}{c.label.split('/')[lang === 'pt' ? 1 : 0] || c.label.split('/')[0]}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        aria-label="Remove combatant"
                                        onClick={() => removeEntity(entity.id)}
                                        className="size-9 text-zinc-500 hover:text-[#FF1457] flex items-center justify-center rounded-lg hover:bg-white/[0.05] transition-colors cursor-pointer shrink-0"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>

                                {/* Barra de Vida Dinâmica + Controle Rápido */}
                                <div className="mt-3 pt-3 border-t border-white/[0.07] space-y-2">
                                    <div className="w-full h-1.5 bg-[#1E1F23] rounded-full overflow-hidden">
                                        <div
                                            className={`h-full rounded-full transition-all duration-300 ${hpBarColor}`}
                                            style={{ width: `${hpPct}%` }}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="text-sm font-bold bg-[#1E1F23] px-3 py-1.5 rounded-xl border border-white/[0.07] flex items-center gap-1.5 tabular-nums">
                                            <Heart size={13} className="text-[#FF1457]" fill="currentColor" />
                                            <span className={hpTextColor}>{entity.hp}</span>
                                            <span className="text-zinc-500 font-medium">/ {entity.maxHp}</span>
                                            {entity.ac && (
                                                <span className="text-zinc-400 text-xs font-medium ml-1 pl-1.5 border-l border-white/[0.08]">
                                                    {lang === 'pt' ? 'CA' : 'AC'} {entity.ac}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex gap-1.5 items-center">
                                            <input
                                                type="number"
                                                placeholder="-10 / +5"
                                                value={hpInput[entity.id] || ''}
                                                onChange={(e) => handleHpChange(entity.id, e.target.value)}
                                                onKeyDown={(e) => { if (e.key === 'Enter') applyHpChange(idx, entity.id); }}
                                                className="w-24 min-h-[38px] bg-[#1E1F23] border border-white/[0.08] rounded-xl px-2 text-xs text-center text-white outline-none focus:border-[#FF1457] placeholder-zinc-600 tabular-nums"
                                            />
                                            <button
                                                type="button"
                                                aria-label="Apply HP change"
                                                onClick={() => applyHpChange(idx, entity.id)}
                                                className="size-9 bg-[#FF1457] hover:bg-[#e5124e] text-white rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                            >
                                                <Check size={16} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {!showAddForm ? (
                <button
                    type="button"
                    onClick={() => setShowAddForm(true)}
                    className="w-full min-h-[46px] bg-[#28292F] hover:bg-[#31323A] border border-white/[0.08] text-zinc-200 font-semibold py-3 rounded-xl flex items-center justify-center gap-2 text-sm transition-colors cursor-pointer"
                >
                    <UserPlus size={17} className="text-[#FF1457]" /> {t.addPlayer}
                </button>
            ) : (
                <form onSubmit={addPlayer} className="bg-[#28292F] p-4 rounded-2xl border border-[#FF1457]/40 space-y-3 animate-in">
                    <h4 className="font-semibold text-white text-sm flex items-center gap-2">
                        <UserPlus size={16} className="text-[#FF1457]" /> {t.addPlayer}
                    </h4>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            placeholder={t.name}
                            value={newName}
                            onChange={e => setNewName(e.target.value)}
                            required
                            className="flex-1 min-h-[42px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 outline-none focus:border-[#FF1457] text-sm"
                        />
                        <input
                            type="number"
                            placeholder="Init"
                            value={newInit}
                            onChange={e => setNewInit(e.target.value)}
                            required
                            className="w-16 min-h-[42px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-2 outline-none focus:border-[#FF1457] text-sm text-center tabular-nums"
                        />
                        <input
                            type="number"
                            placeholder="PV"
                            value={newHp}
                            onChange={e => setNewHp(e.target.value)}
                            required
                            className="w-20 min-h-[42px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-2 outline-none focus:border-[#FF1457] text-sm text-center tabular-nums"
                        />
                    </div>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setShowAddForm(false)}
                            className="flex-1 min-h-[42px] bg-[#31323A] hover:bg-[#3A3B45] text-zinc-200 rounded-xl font-semibold text-sm cursor-pointer"
                        >
                            {t.cancel}
                        </button>
                        <button
                            type="submit"
                            className="flex-1 min-h-[42px] bg-[#FF1457] hover:bg-[#e5124e] text-white rounded-xl font-semibold text-sm cursor-pointer"
                        >
                            {t.add}
                        </button>
                    </div>
                </form>
            )}

            {tracker.length > 0 && (
                <button
                    type="button"
                    onClick={clearTracker}
                    className="w-full min-h-[42px] text-zinc-400 hover:text-[#FF1457] font-medium py-2 text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                    <Trash2 size={14} /> {t.clearTracker}
                </button>
            )}
        </div>
    );
};

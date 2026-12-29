import React, { useState, useMemo } from 'react';
import {
    Play, X, Plus, Heart, Check, UserPlus, Trash2, Shield, Users,
    ScrollText, Award, Sparkles
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { CONDITIONS } from '../constants/gameData';
import { safeText } from '../utils/helpers';
import {
    resolveCampaignPlayers,
    calculateCombatXpSummary,
    calculateXpDistribution,
    clampXp
} from '../utils/campaignUtils';
import { ModalPortal } from '../components/ModalPortal';

const buildXpRecipientsList = (tracker, characters, campaigns, campId) => {
    const recipients = [];
    const seenKeys = new Set();

    const pushRecipient = (rec) => {
        const dedupeKey = rec.characterId
            ? `char:${rec.characterId}`
            : (rec.campaignId && rec.campaignPlayerId ? `cp:${rec.campaignId}:${rec.campaignPlayerId}` : null);
        if (!dedupeKey || seenKeys.has(dedupeKey)) return;
        seenKeys.add(dedupeKey);
        recipients.push({ ...rec, id: dedupeKey });
    };

    for (const entity of (tracker || [])) {
        if (!entity || !entity.isPlayer) continue;
        if (entity.characterId) {
            const charObj = (characters || []).find(c => c.id === entity.characterId);
            if (charObj) {
                pushRecipient({
                    characterId: charObj.id,
                    campaignId: entity.campaignId || null,
                    campaignPlayerId: entity.campaignPlayerId || null,
                    name: charObj.name || entity.originalName || entity.name,
                    level: charObj.level || 1,
                    currentXp: clampXp(charObj.xp ?? 0),
                    inCombat: true
                });
            }
        } else if (entity.campaignId && entity.campaignPlayerId) {
            const camp = (campaigns || []).find(c => c.id === entity.campaignId);
            const resolved = camp ? resolveCampaignPlayers(camp, characters) : [];
            const match = resolved.find(p => p.id === entity.campaignPlayerId);
            if (match) {
                pushRecipient({
                    characterId: match.characterId || null,
                    campaignId: camp.id,
                    campaignPlayerId: match.id,
                    name: match.name,
                    level: match.level,
                    currentXp: match.xp,
                    inCombat: true
                });
            }
        }
    }

    if (campId) {
        const camp = (campaigns || []).find(c => c.id === campId);
        if (camp) {
            const resolved = resolveCampaignPlayers(camp, characters);
            for (const p of resolved) {
                pushRecipient({
                    characterId: p.characterId || null,
                    campaignId: camp.id,
                    campaignPlayerId: p.id,
                    name: p.name,
                    level: p.level,
                    currentXp: p.xp,
                    inCombat: false
                });
            }
        }
    }

    return recipients;
};

export const TrackerScreen = () => {
    const {
        t, tracker, setTracker, clearTracker, currentTurn, setCurrentTurn, round, setRound, lang,
        campaigns, characters, addCampaignPlayersToTracker, saveTrackerCombatToCampaign, awardXpToPlayers, showToast
    } = useAppContext();

    const locale = lang === 'pt' ? 'pt-BR' : 'en-US';

    const [showAddForm, setShowAddForm] = useState(false);
    const [newName, setNewName] = useState("");
    const [newInit, setNewInit] = useState("");
    const [newHp, setNewHp] = useState("");
    const [showConditionMenu, setShowConditionMenu] = useState(null);
    const [hpInput, setHpInput] = useState({});

    // Modal: Add Campaign Players to Combat
    const [showCampaignPlayersModal, setShowCampaignPlayersModal] = useState(false);
    const [importCampId, setImportCampId] = useState("");
    const [selectedImportPlayerIds, setSelectedImportPlayerIds] = useState([]);

    // Modal: Save Combat to Campaign / Session
    const [showSaveCombatModal, setShowSaveCombatModal] = useState(false);
    const [saveCampId, setSaveCampId] = useState("");
    const [saveSessId, setSaveSessId] = useState("");
    const [saveCombatName, setSaveCombatName] = useState("");

    // Modal: Distribute XP at end of Combat
    const [showXpModal, setShowXpModal] = useState(false);
    const [xpPoolInput, setXpPoolInput] = useState("0");
    const [xpMode, setXpMode] = useState("equal"); // 'equal' | 'full' | 'custom'
    const [xpCampSourceId, setXpCampSourceId] = useState("");
    const [selectedRecipientIds, setSelectedRecipientIds] = useState([]);
    const [customXpMap, setCustomXpMap] = useState({});
    const [clearAfterXp, setClearAfterXp] = useState(false);

    const combatXpSummary = useMemo(() => calculateCombatXpSummary(tracker), [tracker]);

    const availableXpRecipients = useMemo(
        () => buildXpRecipientsList(tracker, characters, campaigns, xpCampSourceId),
        [tracker, characters, campaigns, xpCampSourceId]
    );

    const selectedXpRecipients = useMemo(
        () => availableXpRecipients.filter(r => selectedRecipientIds.includes(r.id)),
        [availableXpRecipients, selectedRecipientIds]
    );

    const xpPreview = useMemo(
        () => calculateXpDistribution({
            totalXp: xpPoolInput,
            recipients: selectedXpRecipients,
            mode: xpMode,
            customAmounts: customXpMap
        }),
        [xpPoolInput, selectedXpRecipients, xpMode, customXpMap]
    );

    const awardById = useMemo(() => {
        const map = new Map();
        for (const a of xpPreview.awards) map.set(a.id, a);
        return map;
    }, [xpPreview.awards]);

    // --- Core Combat Handlers ---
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

    // --- Campaign Players Modal Handlers ---
    const openCampaignPlayersModal = () => {
        const campWithPlayers = (campaigns || []).find(c => (c.players || []).length > 0) || campaigns[0] || null;
        if (campWithPlayers) {
            setImportCampId(campWithPlayers.id);
            const resolved = resolveCampaignPlayers(campWithPlayers, characters);
            setSelectedImportPlayerIds(resolved.map(p => p.id));
        } else {
            setImportCampId("");
            setSelectedImportPlayerIds([]);
        }
        setShowCampaignPlayersModal(true);
    };

    const handleSelectImportCamp = (nextCampId) => {
        setImportCampId(nextCampId);
        const camp = (campaigns || []).find(c => c.id === nextCampId);
        const resolved = camp ? resolveCampaignPlayers(camp, characters) : [];
        setSelectedImportPlayerIds(resolved.map(p => p.id));
    };

    const toggleImportPlayer = (playerId) => {
        setSelectedImportPlayerIds(prev =>
            prev.includes(playerId) ? prev.filter(id => id !== playerId) : [...prev, playerId]
        );
    };

    const handleConfirmImportPlayers = (e) => {
        e.preventDefault();
        if (!importCampId || selectedImportPlayerIds.length === 0) return;
        addCampaignPlayersToTracker(importCampId, selectedImportPlayerIds);
        setShowCampaignPlayersModal(false);
    };

    // --- Save Combat to Session Modal Handlers ---
    const openSaveCombatModal = () => {
        const firstCamp = campaigns[0] || null;
        setSaveCampId(firstCamp ? firstCamp.id : "");
        setSaveSessId("");
        setSaveCombatName("");
        setShowSaveCombatModal(true);
    };

    const handleConfirmSaveCombat = (e) => {
        e.preventDefault();
        if (!saveCampId) return;
        const ok = saveTrackerCombatToCampaign(saveCampId, saveSessId || null, saveCombatName);
        if (ok) {
            setShowSaveCombatModal(false);
        }
    };

    // --- Distribute XP Modal Handlers ---
    const openDistributeXpModal = () => {
        const defaultXp = combatXpSummary.defeatedXp > 0 ? combatXpSummary.defeatedXp : combatXpSummary.totalXp;
        setXpPoolInput(String(defaultXp));
        setXpMode("equal");
        setCustomXpMap({});
        setClearAfterXp(false);

        // Pre-pick a campaign if any tracked player came from one, or fallback to first campaign with players
        const trackedCampId = tracker.find(e => e.isPlayer && e.campaignId)?.campaignId
            || (campaigns || []).find(c => (c.players || []).length > 0)?.id
            || "";
        setXpCampSourceId(trackedCampId);

        const initialRecipients = buildXpRecipientsList(tracker, characters, campaigns, trackedCampId);
        const inCombatRecs = initialRecipients.filter(r => r.inCombat);
        setSelectedRecipientIds(
            (inCombatRecs.length > 0 ? inCombatRecs : initialRecipients).map(r => r.id)
        );
        setShowXpModal(true);
    };

    const handleChangeXpCampaignSource = (nextCampId) => {
        setXpCampSourceId(nextCampId);
        const nextRecs = buildXpRecipientsList(tracker, characters, campaigns, nextCampId);
        setSelectedRecipientIds(nextRecs.map(r => r.id));
    };

    const toggleXpRecipient = (recId) => {
        setSelectedRecipientIds(prev =>
            prev.includes(recId) ? prev.filter(id => id !== recId) : [...prev, recId]
        );
    };

    const handleConfirmDistributeXp = (e) => {
        e.preventDefault();
        if (xpPreview.awards.length === 0) {
            showToast(t.noRecipientsSelected);
            return;
        }
        const ok = awardXpToPlayers(xpPreview.awards);
        if (ok) {
            setShowXpModal(false);
            if (clearAfterXp) {
                clearTracker();
            }
        }
    };

    const selectedImportCampObj = (campaigns || []).find(c => c.id === importCampId);
    const importCampPlayers = selectedImportCampObj ? resolveCampaignPlayers(selectedImportCampObj, characters) : [];

    const selectedSaveCampObj = (campaigns || []).find(c => c.id === saveCampId);
    const saveCampSessions = Array.isArray(selectedSaveCampObj?.sessions) ? selectedSaveCampObj.sessions : [];
    const nextSaveEncNumber = selectedSaveCampObj ? (selectedSaveCampObj.encounters || []).length + 1 : 1;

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
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h4 className={`font-semibold text-base leading-snug truncate ${entity.isPlayer ? 'text-sky-300' : 'text-white'} ${isDead ? 'line-through' : ''}`}>
                                                    {safeText(entity.name)}
                                                </h4>
                                                {isTurn && (
                                                    <span className="text-[10px] font-semibold bg-[#FF1457]/20 text-[#FF1457] px-2 py-0.5 rounded-md shrink-0">
                                                        {lang === 'pt' ? 'Turno' : 'Turn'}
                                                    </span>
                                                )}
                                                {!entity.isPlayer && entity.xp > 0 && (
                                                    <span className="text-[10px] font-semibold bg-[#1E1F23] text-zinc-400 px-1.5 py-0.5 rounded-md border border-white/[0.06] tabular-nums shrink-0">
                                                        {Number(entity.xp).toLocaleString(locale)} XP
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

            {/* Adicionar Combatentes: Manual ou da Campanha */}
            {!showAddForm ? (
                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={() => setShowAddForm(true)}
                        className="min-h-[46px] bg-[#28292F] hover:bg-[#31323A] border border-white/[0.08] text-zinc-200 font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                    >
                        <UserPlus size={15} className="text-[#FF1457] shrink-0" />
                        <span className="truncate">{t.addPlayer}</span>
                    </button>
                    <button
                        type="button"
                        onClick={openCampaignPlayersModal}
                        className="min-h-[46px] bg-[#28292F] hover:bg-[#31323A] border border-white/[0.08] text-zinc-200 font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                    >
                        <Users size={15} className="text-[#FF1457] shrink-0" />
                        <span className="truncate">{t.addCampaignPlayers}</span>
                    </button>
                </div>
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

            {/* Ações de Combate: Salvar na Sessão, Distribuir XP e Limpar */}
            {tracker.length > 0 && (
                <div className="space-y-2 pt-1">
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={openSaveCombatModal}
                            className="min-h-[44px] bg-[#28292F] hover:bg-[#31323A] border border-white/[0.1] text-zinc-100 font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                        >
                            <ScrollText size={15} className="text-[#FF1457] shrink-0" />
                            <span className="truncate">{t.saveCombatToSession}</span>
                        </button>
                        <button
                            type="button"
                            onClick={openDistributeXpModal}
                            className="min-h-[44px] bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                        >
                            <Award size={15} className="shrink-0" />
                            <span className="truncate">{t.distributeXp}</span>
                        </button>
                    </div>
                    <button
                        type="button"
                        onClick={clearTracker}
                        className="w-full min-h-[42px] text-zinc-400 hover:text-[#FF1457] font-medium py-2 text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <Trash2 size={14} /> {t.clearTracker}
                    </button>
                </div>
            )}

            {/* ==================== MODAL: ADICIONAR JOGADORES DA CAMPANHA ==================== */}
            {showCampaignPlayersModal && (
                <ModalPortal>
                    <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                        <div className="bg-[#28292F] p-5 rounded-2xl border border-white/[0.12] shadow-2xl max-w-sm w-full max-h-[88dvh] overflow-y-auto overscroll-contain space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-base font-bold text-white flex items-center gap-2">
                                    <Users size={18} className="text-[#FF1457]" /> {t.addCampaignPlayers}
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => setShowCampaignPlayersModal(false)}
                                    className="size-8 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg cursor-pointer"
                                >
                                    <X size={16} />
                                </button>
                            </div>

                            {campaigns.length === 0 ? (
                                <div className="text-center space-y-4 py-2">
                                    <p className="text-sm text-zinc-400">{t.createCampaignFirst}</p>
                                    <button
                                        type="button"
                                        onClick={() => setShowCampaignPlayersModal(false)}
                                        className="w-full min-h-[42px] bg-[#31323A] text-white font-semibold rounded-xl text-sm cursor-pointer"
                                    >
                                        {t.cancel}
                                    </button>
                                </div>
                            ) : (
                                <form onSubmit={handleConfirmImportPlayers} className="space-y-4">
                                    <div>
                                        <label className="text-xs text-zinc-400 font-semibold block mb-1.5 uppercase tracking-wider">
                                            {t.selectCampaign}
                                        </label>
                                        <select
                                            value={importCampId}
                                            onChange={e => handleSelectImportCamp(e.target.value)}
                                            className="w-full min-h-[44px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 text-sm font-semibold outline-none focus:border-[#FF1457]"
                                        >
                                            {campaigns.map(c => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name} ({(c.players || []).length})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {importCampPlayers.length === 0 ? (
                                        <p className="text-xs text-zinc-400 text-center py-4 bg-[#1E1F23] rounded-xl border border-white/[0.06] px-3">
                                            {t.noCampaignPlayers}
                                        </p>
                                    ) : (
                                        <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                                            {importCampPlayers.map(p => {
                                                const checked = selectedImportPlayerIds.includes(p.id);
                                                return (
                                                    <label
                                                        key={p.id}
                                                        className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                                                            checked
                                                                ? 'bg-[#FF1457]/10 border-[#FF1457]/40'
                                                                : 'bg-[#1E1F23] border-white/[0.06]'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-2.5 min-w-0">
                                                            <input
                                                                type="checkbox"
                                                                checked={checked}
                                                                onChange={() => toggleImportPlayer(p.id)}
                                                                className="size-4 accent-[#FF1457] rounded cursor-pointer shrink-0"
                                                            />
                                                            <div className="min-w-0">
                                                                <p className="font-semibold text-white text-sm truncate">{p.name}</p>
                                                                <p className="text-[11px] text-zinc-400 tabular-nums">
                                                                    {lang === 'pt' ? `Nv.${p.level}` : `Lv.${p.level}`} • {lang === 'pt' ? 'PV' : 'HP'} {p.currentHp}/{p.maxHp} • {lang === 'pt' ? 'CA' : 'AC'} {p.ac}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    )}

                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setShowCampaignPlayersModal(false)}
                                            className="flex-1 min-h-[42px] bg-[#31323A] text-zinc-200 font-semibold rounded-xl text-sm cursor-pointer"
                                        >
                                            {t.cancel}
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={selectedImportPlayerIds.length === 0}
                                            className="flex-1 min-h-[42px] bg-[#FF1457] hover:bg-[#e5124e] disabled:opacity-40 text-white font-semibold rounded-xl text-sm cursor-pointer"
                                        >
                                            {t.add} ({selectedImportPlayerIds.length})
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* ==================== MODAL: SALVAR COMBATE NA SESSÃO ==================== */}
            {showSaveCombatModal && (
                <ModalPortal>
                    <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                        <div className="bg-[#28292F] p-5 rounded-2xl border border-white/[0.12] shadow-2xl max-w-sm w-full max-h-[88dvh] overflow-y-auto overscroll-contain space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-base font-bold text-white flex items-center gap-2">
                                    <ScrollText size={18} className="text-[#FF1457]" /> {t.saveCombatToSession}
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => setShowSaveCombatModal(false)}
                                    className="size-8 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg cursor-pointer"
                                >
                                    <X size={16} />
                                </button>
                            </div>

                            {campaigns.length === 0 ? (
                                <div className="text-center space-y-4 py-2">
                                    <p className="text-sm text-zinc-400">{t.createCampaignFirst}</p>
                                    <button
                                        type="button"
                                        onClick={() => setShowSaveCombatModal(false)}
                                        className="w-full min-h-[42px] bg-[#31323A] text-white font-semibold rounded-xl text-sm cursor-pointer"
                                    >
                                        {t.cancel}
                                    </button>
                                </div>
                            ) : (
                                <form onSubmit={handleConfirmSaveCombat} className="space-y-4">
                                    <div>
                                        <label className="text-xs text-zinc-400 font-semibold block mb-1.5 uppercase tracking-wider">
                                            {t.selectCampaign}
                                        </label>
                                        <select
                                            value={saveCampId}
                                            onChange={e => { setSaveCampId(e.target.value); setSaveSessId(""); }}
                                            className="w-full min-h-[44px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 text-sm font-semibold outline-none focus:border-[#FF1457]"
                                        >
                                            {campaigns.map(c => (
                                                <option key={c.id} value={c.id}>{c.name}</option>
                                            ))}
                                        </select>
                                    </div>

                                    {saveCampSessions.length > 0 && (
                                        <div>
                                            <label className="text-xs text-zinc-400 font-semibold block mb-1.5 uppercase tracking-wider">
                                                {t.sessionOptional}
                                            </label>
                                            <select
                                                value={saveSessId}
                                                onChange={e => setSaveSessId(e.target.value)}
                                                className="w-full min-h-[44px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 text-sm outline-none focus:border-[#FF1457]"
                                            >
                                                <option value="">{t.noSessionGeneral}</option>
                                                {saveCampSessions.map(s => (
                                                    <option key={s.id} value={s.id}>#{s.number} — {s.title}</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}

                                    <div>
                                        <label className="text-xs text-zinc-400 font-semibold block mb-1.5 uppercase tracking-wider">
                                            {t.encounterName}
                                        </label>
                                        <input
                                            type="text"
                                            placeholder={`Encontro #${nextSaveEncNumber}`}
                                            value={saveCombatName}
                                            onChange={e => setSaveCombatName(e.target.value)}
                                            className="w-full min-h-[44px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 text-sm outline-none focus:border-[#FF1457]"
                                        />
                                    </div>

                                    <p className="text-xs text-zinc-400 bg-[#1E1F23] p-3 rounded-xl border border-white/[0.06] tabular-nums">
                                        {combatXpSummary.totalMonsterCount} {lang === 'pt' ? 'monstro(s)' : 'monster(s)'} • {combatXpSummary.totalXp.toLocaleString(locale)} XP
                                    </p>

                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setShowSaveCombatModal(false)}
                                            className="flex-1 min-h-[42px] bg-[#31323A] text-zinc-200 font-semibold rounded-xl text-sm cursor-pointer"
                                        >
                                            {t.cancel}
                                        </button>
                                        <button
                                            type="submit"
                                            className="flex-1 min-h-[42px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold rounded-xl text-sm cursor-pointer"
                                        >
                                            {t.save}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* ==================== MODAL: DISTRIBUIR XP DO COMBATE ==================== */}
            {showXpModal && (
                <ModalPortal>
                    <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                        <div className="bg-[#28292F] p-5 rounded-2xl border border-white/[0.12] shadow-2xl max-w-md w-full max-h-[88dvh] overflow-y-auto overscroll-contain space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-base font-bold text-white flex items-center gap-2">
                                    <Award size={18} className="text-emerald-400" /> {t.distributeXpTitle}
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => setShowXpModal(false)}
                                    className="size-8 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg cursor-pointer"
                                >
                                    <X size={16} />
                                </button>
                            </div>

                            <form onSubmit={handleConfirmDistributeXp} className="space-y-4">
                                {/* Pool de XP */}
                                <div className="space-y-2">
                                    <label className="text-xs text-zinc-400 font-semibold block uppercase tracking-wider">
                                        {t.xpPoolLabel}
                                    </label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setXpPoolInput(String(combatXpSummary.defeatedXp))}
                                            className="p-2.5 rounded-xl bg-[#1E1F23] hover:bg-[#31323A] border border-white/[0.08] text-left transition-colors cursor-pointer"
                                        >
                                            <span className="text-[10px] font-semibold text-zinc-400 uppercase block">
                                                {t.defeatedMonstersXp} ({combatXpSummary.defeatedCount})
                                            </span>
                                            <span className="text-sm font-bold text-white tabular-nums">
                                                {combatXpSummary.defeatedXp.toLocaleString(locale)} XP
                                            </span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setXpPoolInput(String(combatXpSummary.totalXp))}
                                            className="p-2.5 rounded-xl bg-[#1E1F23] hover:bg-[#31323A] border border-white/[0.08] text-left transition-colors cursor-pointer"
                                        >
                                            <span className="text-[10px] font-semibold text-zinc-400 uppercase block">
                                                {t.allMonstersXp} ({combatXpSummary.totalMonsterCount})
                                            </span>
                                            <span className="text-sm font-bold text-white tabular-nums">
                                                {combatXpSummary.totalXp.toLocaleString(locale)} XP
                                            </span>
                                        </button>
                                    </div>
                                    {xpMode !== 'custom' && (
                                        <input
                                            type="number"
                                            min="0"
                                            value={xpPoolInput}
                                            onChange={e => setXpPoolInput(e.target.value)}
                                            className="w-full min-h-[44px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 text-base font-bold tabular-nums outline-none focus:border-emerald-500"
                                        />
                                    )}
                                </div>

                                {/* Forma de Distribuição */}
                                <div className="space-y-1.5">
                                    <label className="text-xs text-zinc-400 font-semibold block uppercase tracking-wider">
                                        {t.distributionMode}
                                    </label>
                                    <div className="grid grid-cols-3 gap-1.5 bg-[#1E1F23] p-1 rounded-xl border border-white/[0.07]">
                                        {[
                                            { id: 'equal', label: t.splitEqually },
                                            { id: 'full', label: t.fullToEach },
                                            { id: 'custom', label: t.customDistribution }
                                        ].map(opt => (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                onClick={() => setXpMode(opt.id)}
                                                className={`min-h-[36px] px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                                                    xpMode === opt.id
                                                        ? 'bg-[#FF1457] text-white'
                                                        : 'text-zinc-400 hover:text-white'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Fonte opcional de jogadores de uma campanha */}
                                {campaigns.length > 0 && (
                                    <div>
                                        <label className="text-xs text-zinc-400 font-semibold block mb-1.5 uppercase tracking-wider">
                                            {t.includeCampaignPlayers}
                                        </label>
                                        <select
                                            value={xpCampSourceId}
                                            onChange={e => handleChangeXpCampaignSource(e.target.value)}
                                            className="w-full min-h-[40px] bg-[#1E1F23] border border-white/[0.08] text-zinc-200 rounded-xl px-3 text-xs font-semibold outline-none focus:border-[#FF1457]"
                                        >
                                            <option value="">{lang === 'pt' ? 'Apenas jogadores no combate' : 'Combat players only'}</option>
                                            {campaigns.map(c => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name} ({(c.players || []).length} {t.campaignPlayers})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {/* Lista de Jogadores que Recebem XP */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">
                                            {t.selectRecipients}
                                        </label>
                                        {availableXpRecipients.length > 0 && (
                                            <span className="text-[11px] text-zinc-400 tabular-nums">
                                                {selectedRecipientIds.length}/{availableXpRecipients.length}
                                            </span>
                                        )}
                                    </div>

                                    {availableXpRecipients.length === 0 ? (
                                        <p className="text-xs text-zinc-400 text-center py-4 bg-[#1E1F23] rounded-xl border border-white/[0.06] px-3">
                                            {lang === 'pt'
                                                ? 'Nenhum jogador vinculado encontrado. Vincule jogadores em uma Campanha ou envie uma Ficha para o combate para somar XP automaticamente.'
                                                : 'No linked players found. Link players in a Campaign or send a Character Sheet to combat to accumulate XP automatically.'}
                                        </p>
                                    ) : (
                                        <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
                                            {availableXpRecipients.map(rec => {
                                                const isSelected = selectedRecipientIds.includes(rec.id);
                                                const preview = awardById.get(rec.id);
                                                return (
                                                    <div
                                                        key={rec.id}
                                                        className={`p-3 rounded-xl border transition-colors space-y-2 ${
                                                            isSelected
                                                                ? 'bg-[#1E1F23] border-emerald-500/40'
                                                                : 'bg-[#1E1F23]/50 border-white/[0.06] opacity-65'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isSelected}
                                                                    onChange={() => toggleXpRecipient(rec.id)}
                                                                    className="size-4 accent-emerald-500 rounded cursor-pointer shrink-0"
                                                                />
                                                                <div className="min-w-0">
                                                                    <p className="font-semibold text-white text-sm truncate">
                                                                        {rec.name} <span className="text-zinc-400 text-xs font-normal">({lang === 'pt' ? `Nv.${rec.level}` : `Lv.${rec.level}`})</span>
                                                                    </p>
                                                                    <p className="text-[11px] text-zinc-400 tabular-nums">
                                                                        {rec.currentXp.toLocaleString(locale)} XP
                                                                        {isSelected && preview && preview.awardedXp > 0 && (
                                                                            <span className="text-emerald-400 font-semibold">
                                                                                {' '}→ +{preview.awardedXp.toLocaleString(locale)} = {preview.newXp.toLocaleString(locale)} XP
                                                                            </span>
                                                                        )}
                                                                    </p>
                                                                </div>
                                                            </label>

                                                            {xpMode === 'custom' && isSelected && (
                                                                <input
                                                                    type="number"
                                                                    min="0"
                                                                    placeholder="XP"
                                                                    value={customXpMap[rec.id] ?? ''}
                                                                    onChange={e => setCustomXpMap(prev => ({ ...prev, [rec.id]: e.target.value }))}
                                                                    className="w-24 min-h-[36px] bg-[#28292F] border border-white/[0.12] rounded-lg px-2 text-xs text-white text-right tabular-nums outline-none focus:border-emerald-500 shrink-0"
                                                                />
                                                            )}
                                                        </div>

                                                        {isSelected && preview?.leveledUp && (
                                                            <div className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/25">
                                                                <Sparkles size={12} />
                                                                {lang === 'pt'
                                                                    ? `XP suficiente para Nível ${preview.newLevelByXp}!`
                                                                    : `Enough XP for Level ${preview.newLevelByXp}!`}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer pt-1">
                                    <input
                                        type="checkbox"
                                        checked={clearAfterXp}
                                        onChange={e => setClearAfterXp(e.target.checked)}
                                        className="size-4 accent-[#FF1457] rounded cursor-pointer"
                                    />
                                    <span>{t.clearCombatAfterXp}</span>
                                </label>

                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowXpModal(false)}
                                        className="flex-1 min-h-[44px] bg-[#31323A] text-zinc-200 font-semibold rounded-xl text-sm cursor-pointer"
                                    >
                                        {t.cancel}
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={xpPreview.awards.length === 0 || xpPreview.totalAwarded <= 0}
                                        className="flex-1 min-h-[44px] bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold rounded-xl text-sm cursor-pointer"
                                    >
                                        {t.confirmDistributeXp}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
};

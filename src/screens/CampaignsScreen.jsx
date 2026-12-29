import React, { useState } from 'react';
import {
    ArrowLeft, ScrollText, Plus, FileText, Search, Edit3, Trash2, ArrowRight,
    Swords, Shield, Skull, X, BookOpen, CalendarDays, Users, UserPlus, Link2,
    Check, Sparkles, Unlink
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { safeText } from '../utils/helpers';
import { translateName } from '../utils/translators';
import { resolveCampaignPlayers, clampXp } from '../utils/campaignUtils';
import { StatBlock } from '../components/StatBlock';
import { ModalPortal } from '../components/ModalPortal';

export const CampaignsScreen = ({ onNavigate }) => {
    const {
        t, lang, campaigns, setCampaigns, characters, showToast, setEncounter, addToTracker,
        addCampaignSession, updateCampaignSession, deleteCampaignSession,
        assignNoteToSession, assignEncounterToSession,
        linkCharacterToCampaign, addManualPlayerToCampaign, unlinkPlayerFromCampaign,
        updateCampaignPlayerXp, updateManualCampaignPlayer,
        addCampaignPlayersToTracker
    } = useAppContext();

    const locale = lang === 'pt' ? 'pt-BR' : 'en-US';

    const [selectedCampaignId, setSelectedCampaignId] = useState(null);
    const [activeSection, setActiveSection] = useState('sessions');
    const [showNewCampaignForm, setShowNewCampaignForm] = useState(false);
    const [campaignName, setCampaignName] = useState("");
    const [campaignDesc, setCampaignDesc] = useState("");

    // Sessions state
    const [showSessionForm, setShowSessionForm] = useState(false);
    const [editingSessionId, setEditingSessionId] = useState(null);
    const [sessionTitle, setSessionTitle] = useState("");
    const [sessionDate, setSessionDate] = useState("");
    const [sessionSummary, setSessionSummary] = useState("");
    const [expandedSession, setExpandedSession] = useState({});
    const [attachNoteSelection, setAttachNoteSelection] = useState({});
    const [attachEncSelection, setAttachEncSelection] = useState({});

    // Players state
    const [showLinkCharModal, setShowLinkCharModal] = useState(false);
    const [selectedLinkCharId, setSelectedLinkCharId] = useState("");
    const [linkInitialXp, setLinkInitialXp] = useState("");
    const [showManualPlayerForm, setShowManualPlayerForm] = useState(false);
    const [manualName, setManualName] = useState("");
    const [manualLevel, setManualLevel] = useState("1");
    const [manualXp, setManualXp] = useState("0");
    const [manualAc, setManualAc] = useState("12");
    const [manualHp, setManualHp] = useState("10");
    const [editingXpPlayerId, setEditingXpPlayerId] = useState(null);
    const [editingXpValue, setEditingXpValue] = useState("");

    // Notes state
    const [showNoteForm, setShowNoteForm] = useState(false);
    const [editingNoteId, setEditingNoteId] = useState(null);
    const [noteTitle, setNoteTitle] = useState("");
    const [noteContent, setNoteContent] = useState("");
    const [noteSessionId, setNoteSessionId] = useState("");
    const [searchNoteTerm, setSearchNoteTerm] = useState("");
    const [expandedNote, setExpandedNote] = useState({});

    // Rules state
    const [showRuleForm, setShowRuleForm] = useState(false);
    const [editingRuleId, setEditingRuleId] = useState(null);
    const [ruleTitle, setRuleTitle] = useState("");
    const [ruleCategory, setRuleCategory] = useState("");
    const [ruleDesc, setRuleDesc] = useState("");
    const [searchRuleTerm, setSearchRuleTerm] = useState("");
    const [expandedRule, setExpandedRule] = useState({});

    // Encounters state
    const [expandedEncounter, setExpandedEncounter] = useState({});
    const [expandedMonster, setExpandedMonster] = useState({});
    const [confirmDelete, setConfirmDelete] = useState(null);

    const activeCampaign = campaigns.find(c => c.id === selectedCampaignId);

    const handleCreateCampaign = (e) => {
        e.preventDefault();
        if (!campaignName.trim()) return;
        const newCamp = {
            id: `camp-${Date.now()}`,
            name: campaignName.trim(),
            description: campaignDesc.trim(),
            createdAt: new Date().toISOString(),
            sessions: [],
            players: [],
            notes: [],
            encounters: [],
            rules: []
        };
        setCampaigns(prev => [newCamp, ...prev]);
        setCampaignName("");
        setCampaignDesc("");
        setShowNewCampaignForm(false);
        showToast(t.campaignCreated);
    };

    const handleDeleteCampaign = (id) => {
        setCampaigns(prev => prev.filter(c => c.id !== id));
        if (selectedCampaignId === id) setSelectedCampaignId(null);
        setConfirmDelete(null);
    };

    // --- Sessions Handlers ---
    const handleSaveSession = (e) => {
        e.preventDefault();
        if (!activeCampaign) return;
        if (editingSessionId) {
            updateCampaignSession(activeCampaign.id, editingSessionId, {
                title: sessionTitle,
                date: sessionDate,
                summary: sessionSummary
            });
        } else {
            const created = addCampaignSession(activeCampaign.id, {
                title: sessionTitle,
                date: sessionDate,
                summary: sessionSummary
            });
            if (created?.id) {
                setExpandedSession(prev => ({ ...prev, [created.id]: true }));
            }
        }
        setSessionTitle("");
        setSessionDate("");
        setSessionSummary("");
        setEditingSessionId(null);
        setShowSessionForm(false);
    };

    const openEditSession = (sess) => {
        setEditingSessionId(sess.id);
        setSessionTitle(sess.title || "");
        setSessionDate(sess.date || "");
        setSessionSummary(sess.summary || "");
        setShowSessionForm(true);
    };

    const handleDeleteSessionConfirmed = (sessionId) => {
        if (!activeCampaign) return;
        deleteCampaignSession(activeCampaign.id, sessionId);
        setConfirmDelete(null);
    };

    // --- Players Handlers ---
    const openLinkCharModal = () => {
        if (!activeCampaign) return;
        const alreadyLinkedIds = new Set((activeCampaign.players || []).map(p => p.characterId).filter(Boolean));
        const available = (characters || []).filter(c => c && !alreadyLinkedIds.has(c.id));
        if (available.length > 0) {
            setSelectedLinkCharId(available[0].id);
            setLinkInitialXp(String(clampXp(available[0].xp ?? 0)));
        } else {
            setSelectedLinkCharId("");
            setLinkInitialXp("0");
        }
        setShowLinkCharModal(true);
    };

    const handleConfirmLinkCharacter = (e) => {
        e.preventDefault();
        if (!activeCampaign || !selectedLinkCharId) return;
        const xpNum = linkInitialXp === "" ? null : clampXp(linkInitialXp);
        linkCharacterToCampaign(activeCampaign.id, selectedLinkCharId, xpNum);
        setShowLinkCharModal(false);
        setSelectedLinkCharId("");
        setLinkInitialXp("");
    };

    const handleSaveManualPlayer = (e) => {
        e.preventDefault();
        if (!activeCampaign || !manualName.trim()) return;
        addManualPlayerToCampaign(activeCampaign.id, {
            name: manualName.trim(),
            level: manualLevel,
            xp: manualXp,
            ac: manualAc,
            maxHp: manualHp
        });
        setManualName("");
        setManualLevel("1");
        setManualXp("0");
        setManualAc("12");
        setManualHp("10");
        setShowManualPlayerForm(false);
    };

    const startEditPlayerXp = (player) => {
        setEditingXpPlayerId(player.id);
        setEditingXpValue(String(player.xp ?? 0));
    };

    const commitPlayerXp = (player) => {
        if (!activeCampaign) return;
        updateCampaignPlayerXp({
            campaignId: activeCampaign.id,
            playerId: player.id,
            characterId: player.characterId,
            xp: editingXpValue
        });
        setEditingXpPlayerId(null);
        setEditingXpValue("");
    };

    const handleSendPartyToCombat = () => {
        if (!activeCampaign) return;
        const added = addCampaignPlayersToTracker(activeCampaign.id);
        if (added > 0 && onNavigate) onNavigate('tracker');
    };

    const handleSendSinglePlayerToCombat = (playerId) => {
        if (!activeCampaign) return;
        const added = addCampaignPlayersToTracker(activeCampaign.id, [playerId]);
        if (added > 0 && onNavigate) onNavigate('tracker');
    };

    // --- Notes Handlers ---
    const handleSaveNote = (e) => {
        e.preventDefault();
        if (!noteTitle.trim() && !noteContent.trim()) return;
        const finalTitle = noteTitle.trim() || (lang === 'pt' ? 'Nota sem título' : 'Untitled Note');
        const resolvedSessionId = noteSessionId || null;

        setCampaigns(prev => prev.map(c => {
            if (c.id !== selectedCampaignId) return c;
            let updatedNotes = [...(c.notes || [])];
            if (editingNoteId) {
                updatedNotes = updatedNotes.map(n => n.id === editingNoteId ? {
                    ...n,
                    title: finalTitle,
                    content: noteContent,
                    sessionId: resolvedSessionId,
                    updatedAt: new Date().toISOString()
                } : n);
            } else {
                const newNote = {
                    id: `note-${Date.now()}`,
                    title: finalTitle,
                    content: noteContent,
                    sessionId: resolvedSessionId,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };
                updatedNotes = [newNote, ...updatedNotes];
            }
            return { ...c, notes: updatedNotes };
        }));

        setNoteTitle("");
        setNoteContent("");
        setNoteSessionId("");
        setEditingNoteId(null);
        setShowNoteForm(false);
        showToast(t.noteSaved);
    };

    const openNewNoteForSession = (sessionId = "") => {
        setEditingNoteId(null);
        setNoteTitle("");
        setNoteContent("");
        setNoteSessionId(sessionId || "");
        setActiveSection('notes');
        setShowNoteForm(true);
    };

    const openEditNote = (note) => {
        setEditingNoteId(note.id);
        setNoteTitle(note.title);
        setNoteContent(note.content);
        setNoteSessionId(note.sessionId || "");
        setActiveSection('notes');
        setShowNoteForm(true);
    };

    const handleDeleteNote = (noteId) => {
        setCampaigns(prev => prev.map(c => {
            if (c.id !== selectedCampaignId) return c;
            return { ...c, notes: (c.notes || []).filter(n => n.id !== noteId) };
        }));
        setConfirmDelete(null);
    };

    // --- Rules Handlers ---
    const handleSaveRule = (e) => {
        e.preventDefault();
        if (!ruleTitle.trim() && !ruleDesc.trim()) return;
        const finalTitle = ruleTitle.trim() || (lang === 'pt' ? 'Regra sem título' : 'Untitled Rule');
        const finalCat = ruleCategory.trim() || (lang === 'pt' ? 'Geral' : 'General');

        setCampaigns(prev => prev.map(c => {
            if (c.id !== selectedCampaignId) return c;
            let updatedRules = [...(c.rules || [])];
            if (editingRuleId) {
                updatedRules = updatedRules.map(r => r.id === editingRuleId ? {
                    ...r,
                    title: finalTitle,
                    category: finalCat,
                    desc: ruleDesc,
                    updatedAt: new Date().toISOString()
                } : r);
            } else {
                const newRule = {
                    id: `rule-${Date.now()}`,
                    title: finalTitle,
                    category: finalCat,
                    desc: ruleDesc,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };
                updatedRules = [newRule, ...updatedRules];
            }
            return { ...c, rules: updatedRules };
        }));

        setRuleTitle("");
        setRuleCategory("");
        setRuleDesc("");
        setEditingRuleId(null);
        setShowRuleForm(false);
        showToast(t.ruleSaved);
    };

    const openEditRule = (rule) => {
        setEditingRuleId(rule.id);
        setRuleTitle(rule.title);
        setRuleCategory(rule.category || "");
        setRuleDesc(rule.desc);
        setShowRuleForm(true);
    };

    const handleDeleteRule = (ruleId) => {
        setCampaigns(prev => prev.map(c => {
            if (c.id !== selectedCampaignId) return c;
            return { ...c, rules: (c.rules || []).filter(r => r.id !== ruleId) };
        }));
        setConfirmDelete(null);
    };

    // --- Saved Encounters Handlers ---
    const handleDeleteSavedEncounter = (encId) => {
        setCampaigns(prev => prev.map(c => {
            if (c.id !== selectedCampaignId) return c;
            return { ...c, encounters: (c.encounters || []).filter(e => e.id !== encId) };
        }));
        setConfirmDelete(null);
    };

    const handleLoadSavedEncounter = (enc) => {
        setEncounter({
            budget: enc.budget || 0,
            totalXP: enc.totalXP || 0,
            monsters: (enc.monsters || []).map(m => ({ ...m })),
            loot: enc.loot ? { ...enc.loot } : null
        });
        if (onNavigate) onNavigate('encounter');
    };

    const handleSendSavedEncounterToCombat = (enc) => {
        addToTracker(enc);
        if (onNavigate) onNavigate('tracker');
    };

    const formatDate = (isoStr) => {
        if (!isoStr) return "";
        try {
            return new Date(isoStr).toLocaleDateString(locale, {
                day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
            });
        } catch {
            return "";
        }
    };

    if (activeCampaign) {
        const sessionsList = Array.isArray(activeCampaign.sessions) ? activeCampaign.sessions : [];
        const sessionById = new Map(sessionsList.map(s => [s.id, s]));
        const resolvedPlayers = resolveCampaignPlayers(activeCampaign, characters);
        const alreadyLinkedCharIds = new Set((activeCampaign.players || []).map(p => p.characterId).filter(Boolean));
        const unlinkedCharacters = (characters || []).filter(c => c && !alreadyLinkedCharIds.has(c.id));

        const allNotes = activeCampaign.notes || [];
        const notesList = allNotes.filter(n =>
            (n?.title || '').toLowerCase().includes(searchNoteTerm.toLowerCase()) ||
            (n?.content || '').toLowerCase().includes(searchNoteTerm.toLowerCase())
        );
        const encountersList = activeCampaign.encounters || [];
        const rulesList = (activeCampaign.rules || []).filter(r =>
            (r?.title || '').toLowerCase().includes(searchRuleTerm.toLowerCase()) ||
            (r?.category || '').toLowerCase().includes(searchRuleTerm.toLowerCase()) ||
            (r?.desc || '').toLowerCase().includes(searchRuleTerm.toLowerCase())
        );

        const tabs = [
            { id: 'sessions', label: t.sessions, count: sessionsList.length, Icon: CalendarDays },
            { id: 'players', label: t.campaignPlayers, count: resolvedPlayers.length, Icon: Users },
            { id: 'notes', label: t.notes, count: allNotes.length, Icon: FileText },
            { id: 'encounters', label: t.savedEncounters, count: encountersList.length, Icon: Swords },
            { id: 'rules', label: t.homebrewRules, count: (activeCampaign.rules || []).length, Icon: BookOpen }
        ];

        return (
            <div className="p-4 pb-10 max-w-lg mx-auto animate-in space-y-4">
                <button
                    type="button"
                    onClick={() => {
                        setSelectedCampaignId(null);
                        setShowNoteForm(false);
                        setEditingNoteId(null);
                        setSearchNoteTerm("");
                        setShowRuleForm(false);
                        setEditingRuleId(null);
                        setSearchRuleTerm("");
                        setShowSessionForm(false);
                        setEditingSessionId(null);
                        setShowManualPlayerForm(false);
                        setEditingXpPlayerId(null);
                    }}
                    className="flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-[#FF1457] transition-colors uppercase tracking-wider cursor-pointer"
                >
                    <ArrowLeft size={16} /> {t.backToCampaigns}
                </button>

                <div className="bg-[#28292F] rounded-2xl p-4 border border-white/[0.08]">
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                        <ScrollText size={19} className="text-[#FF1457] shrink-0" />
                        <span className="truncate">{activeCampaign.name}</span>
                    </h2>
                    {activeCampaign.description && (
                        <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{activeCampaign.description}</p>
                    )}
                </div>

                {/* Navegação interna da Campanha */}
                <div className="flex overflow-x-auto no-scrollbar bg-[#28292F] p-1 rounded-xl border border-white/[0.08] gap-1">
                    {tabs.map(({ id, label, count, Icon }) => {
                        const isActive = activeSection === id;
                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => setActiveSection(id)}
                                className={`min-h-[38px] px-3 py-2 rounded-lg font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
                                    isActive
                                        ? 'bg-[#FF1457] text-white'
                                        : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                                }`}
                            >
                                <Icon size={13} />
                                <span>{label}</span>
                                <span className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-md ${isActive ? 'bg-black/20 text-white' : 'bg-[#1E1F23] text-zinc-400'}`}>
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* ==================== SEÇÃO: SESSÕES ==================== */}
                {activeSection === 'sessions' && (
                    <div className="space-y-3 animate-in">
                        {!showSessionForm ? (
                            <button
                                type="button"
                                onClick={() => {
                                    setEditingSessionId(null);
                                    setSessionTitle("");
                                    setSessionDate("");
                                    setSessionSummary("");
                                    setShowSessionForm(true);
                                }}
                                className="w-full min-h-[46px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 text-sm transition-colors cursor-pointer"
                            >
                                <Plus size={18} /> {t.newSession}
                            </button>
                        ) : (
                            <form onSubmit={handleSaveSession} className="bg-[#28292F] p-4 rounded-2xl border border-[#FF1457]/40 space-y-3 animate-in">
                                <h4 className="font-semibold text-white text-sm flex items-center gap-2">
                                    <CalendarDays size={16} className="text-[#FF1457]" /> {editingSessionId ? t.editSession : t.newSession}
                                </h4>
                                <input
                                    type="text"
                                    placeholder={t.sessionTitle}
                                    value={sessionTitle}
                                    onChange={e => setSessionTitle(e.target.value)}
                                    required
                                    className="w-full min-h-[42px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 outline-none focus:border-[#FF1457] text-sm font-semibold"
                                />
                                <input
                                    type="text"
                                    placeholder={t.sessionDate}
                                    value={sessionDate}
                                    onChange={e => setSessionDate(e.target.value)}
                                    className="w-full min-h-[40px] bg-[#1E1F23] border border-white/[0.08] text-zinc-200 rounded-xl px-3 outline-none focus:border-[#FF1457] text-xs"
                                />
                                <textarea
                                    rows={3}
                                    placeholder={t.sessionSummary}
                                    value={sessionSummary}
                                    onChange={e => setSessionSummary(e.target.value)}
                                    className="w-full bg-[#1E1F23] border border-white/[0.08] text-zinc-200 rounded-xl p-3 outline-none focus:border-[#FF1457] text-sm leading-relaxed resize-y"
                                />
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => { setShowSessionForm(false); setEditingSessionId(null); }}
                                        className="flex-1 min-h-[42px] bg-[#31323A] hover:bg-[#3A3B45] text-zinc-200 rounded-xl font-semibold text-sm cursor-pointer"
                                    >
                                        {t.cancel}
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 min-h-[42px] bg-[#FF1457] hover:bg-[#e5124e] text-white rounded-xl font-semibold text-sm cursor-pointer"
                                    >
                                        {t.save}
                                    </button>
                                </div>
                            </form>
                        )}

                        {sessionsList.length === 0 ? (
                            <div className="text-center py-10 text-zinc-400 text-sm bg-[#28292F] rounded-2xl border border-white/[0.08] border-dashed p-6">
                                <CalendarDays size={34} className="mx-auto mb-2.5 opacity-40 text-[#FF1457]" />
                                <p>{t.noSessions}</p>
                            </div>
                        ) : (
                            sessionsList.map(sess => {
                                const isExp = expandedSession[sess.id] !== undefined ? expandedSession[sess.id] : true;
                                const sessNotes = allNotes.filter(n => n.sessionId === sess.id);
                                const sessEncs = encountersList.filter(e => e.sessionId === sess.id);
                                const attachableNotes = allNotes.filter(n => n.sessionId !== sess.id);
                                const attachableEncs = encountersList.filter(e => e.sessionId !== sess.id);

                                return (
                                    <div key={sess.id} className="bg-[#28292F] rounded-2xl border border-white/[0.08] overflow-hidden">
                                        <div
                                            onClick={() => setExpandedSession(prev => ({ ...prev, [sess.id]: !isExp }))}
                                            className="p-4 flex items-start justify-between gap-2 cursor-pointer hover:bg-white/[0.02] transition-colors"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-[11px] font-bold bg-[#FF1457]/15 text-[#FF1457] px-2 py-0.5 rounded-md tabular-nums">
                                                        #{sess.number}
                                                    </span>
                                                    <h4 className="font-bold text-white text-sm leading-snug truncate">{sess.title}</h4>
                                                </div>
                                                <div className="flex items-center gap-2 mt-1.5 text-[11px] text-zinc-400 flex-wrap tabular-nums">
                                                    {sess.date && <span>{sess.date}</span>}
                                                    <span className="bg-[#1E1F23] px-2 py-0.5 rounded-md border border-white/[0.06]">
                                                        {sessEncs.length} {t.savedEncounters}
                                                    </span>
                                                    <span className="bg-[#1E1F23] px-2 py-0.5 rounded-md border border-white/[0.06]">
                                                        {sessNotes.length} {t.notes}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                                                <button
                                                    type="button"
                                                    onClick={() => openEditSession(sess)}
                                                    className="size-9 flex items-center justify-center text-zinc-400 hover:text-white bg-[#1E1F23] rounded-lg border border-white/[0.07] cursor-pointer"
                                                >
                                                    <Edit3 size={14} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setConfirmDelete({ type: 'session', id: sess.id })}
                                                    className="size-9 flex items-center justify-center text-zinc-400 hover:text-[#FF1457] bg-[#1E1F23] rounded-lg border border-white/[0.07] cursor-pointer"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>

                                        {isExp && (
                                            <div className="p-4 pt-3 border-t border-white/[0.07] bg-[#1E1F23]/60 space-y-4">
                                                {sess.summary && (
                                                    <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap bg-[#28292F] p-3 rounded-xl border border-white/[0.06]">
                                                        {sess.summary}
                                                    </p>
                                                )}

                                                {/* Combates da Sessão */}
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <h5 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                                                            <Swords size={13} className="text-[#FF1457]" /> {t.sessionCombats} ({sessEncs.length})
                                                        </h5>
                                                    </div>

                                                    {sessEncs.length === 0 ? (
                                                        <p className="text-xs text-zinc-500 italic">
                                                            {lang === 'pt' ? 'Nenhum combate vinculado ainda.' : 'No combats attached yet.'}
                                                        </p>
                                                    ) : (
                                                        <div className="space-y-2">
                                                            {sessEncs.map(enc => {
                                                                const monstersCount = (enc.monsters || []).reduce((acc, m) => acc + (m.count || 1), 0);
                                                                return (
                                                                    <div key={enc.id} className="bg-[#28292F] p-3 rounded-xl border border-white/[0.07] space-y-2">
                                                                        <div className="flex items-start justify-between gap-2">
                                                                            <div className="min-w-0">
                                                                                <p className="font-semibold text-white text-sm truncate">{enc.name}</p>
                                                                                <p className="text-[11px] text-zinc-400 tabular-nums">
                                                                                    {Number(enc.totalXP || 0).toLocaleString(locale)} XP • {monstersCount} {lang === 'pt' ? 'monstro(s)' : 'monster(s)'}
                                                                                </p>
                                                                            </div>
                                                                            <button
                                                                                type="button"
                                                                                title={t.removeFromSession}
                                                                                onClick={() => assignEncounterToSession(activeCampaign.id, enc.id, null)}
                                                                                className="size-8 flex items-center justify-center text-zinc-500 hover:text-white rounded-lg hover:bg-white/[0.05] cursor-pointer shrink-0"
                                                                            >
                                                                                <Unlink size={13} />
                                                                            </button>
                                                                        </div>
                                                                        <div className="flex gap-2">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => handleLoadSavedEncounter(enc)}
                                                                                className="flex-1 min-h-[36px] bg-[#31323A] hover:bg-[#3A3B45] text-zinc-200 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                                                                            >
                                                                                <Swords size={13} /> {t.loadEncounter}
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => handleSendSavedEncounterToCombat(enc)}
                                                                                className="flex-1 min-h-[36px] bg-[#FF1457] hover:bg-[#e5124e] text-white rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                                                                            >
                                                                                <Shield size={13} /> {t.sendEncounterToCombat}
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    )}

                                                    {attachableEncs.length > 0 && (
                                                        <div className="flex gap-2 pt-1">
                                                            <select
                                                                value={attachEncSelection[sess.id] || ''}
                                                                onChange={e => setAttachEncSelection(prev => ({ ...prev, [sess.id]: e.target.value }))}
                                                                className="flex-1 min-h-[38px] bg-[#28292F] border border-white/[0.08] text-zinc-200 rounded-xl px-2.5 text-xs outline-none focus:border-[#FF1457]"
                                                            >
                                                                <option value="">{t.attachExistingCombat}...</option>
                                                                {attachableEncs.map(e => (
                                                                    <option key={e.id} value={e.id}>{e.name} ({e.totalXP || 0} XP)</option>
                                                                ))}
                                                            </select>
                                                            <button
                                                                type="button"
                                                                disabled={!attachEncSelection[sess.id]}
                                                                onClick={() => {
                                                                    const encId = attachEncSelection[sess.id];
                                                                    if (!encId) return;
                                                                    assignEncounterToSession(activeCampaign.id, encId, sess.id);
                                                                    setAttachEncSelection(prev => ({ ...prev, [sess.id]: '' }));
                                                                }}
                                                                className="min-h-[38px] px-3 bg-[#31323A] hover:bg-[#FF1457] disabled:opacity-40 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                                                            >
                                                                {t.add}
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Anotações da Sessão */}
                                                <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <h5 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                                                            <FileText size={13} className="text-[#FF1457]" /> {t.sessionNotes} ({sessNotes.length})
                                                        </h5>
                                                        <button
                                                            type="button"
                                                            onClick={() => openNewNoteForSession(sess.id)}
                                                            className="text-xs font-semibold text-[#FF1457] hover:underline flex items-center gap-1 cursor-pointer"
                                                        >
                                                            <Plus size={13} /> {t.newNote}
                                                        </button>
                                                    </div>

                                                    {sessNotes.length === 0 ? (
                                                        <p className="text-xs text-zinc-500 italic">
                                                            {lang === 'pt' ? 'Nenhuma anotação vinculada ainda.' : 'No notes attached yet.'}
                                                        </p>
                                                    ) : (
                                                        <div className="space-y-2">
                                                            {sessNotes.map(note => (
                                                                <div key={note.id} className="bg-[#28292F] p-3 rounded-xl border border-white/[0.07]">
                                                                    <div className="flex items-start justify-between gap-2">
                                                                        <p className="font-semibold text-white text-sm leading-snug">{note.title}</p>
                                                                        <div className="flex items-center gap-1 shrink-0">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => openEditNote(note)}
                                                                                className="size-8 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg hover:bg-white/[0.05] cursor-pointer"
                                                                            >
                                                                                <Edit3 size={13} />
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                title={t.removeFromSession}
                                                                                onClick={() => assignNoteToSession(activeCampaign.id, note.id, null)}
                                                                                className="size-8 flex items-center justify-center text-zinc-500 hover:text-white rounded-lg hover:bg-white/[0.05] cursor-pointer"
                                                                            >
                                                                                <Unlink size={13} />
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                    {note.content && (
                                                                        <p className="text-xs text-zinc-400 mt-1.5 whitespace-pre-wrap line-clamp-4 leading-relaxed">
                                                                            {note.content}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}

                                                    {attachableNotes.length > 0 && (
                                                        <div className="flex gap-2 pt-1">
                                                            <select
                                                                value={attachNoteSelection[sess.id] || ''}
                                                                onChange={e => setAttachNoteSelection(prev => ({ ...prev, [sess.id]: e.target.value }))}
                                                                className="flex-1 min-h-[38px] bg-[#28292F] border border-white/[0.08] text-zinc-200 rounded-xl px-2.5 text-xs outline-none focus:border-[#FF1457]"
                                                            >
                                                                <option value="">{t.attachExistingNote}...</option>
                                                                {attachableNotes.map(n => (
                                                                    <option key={n.id} value={n.id}>{n.title}</option>
                                                                ))}
                                                            </select>
                                                            <button
                                                                type="button"
                                                                disabled={!attachNoteSelection[sess.id]}
                                                                onClick={() => {
                                                                    const noteId = attachNoteSelection[sess.id];
                                                                    if (!noteId) return;
                                                                    assignNoteToSession(activeCampaign.id, noteId, sess.id);
                                                                    setAttachNoteSelection(prev => ({ ...prev, [sess.id]: '' }));
                                                                }}
                                                                className="min-h-[38px] px-3 bg-[#31323A] hover:bg-[#FF1457] disabled:opacity-40 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                                                            >
                                                                {t.add}
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                )}

                {/* ==================== SEÇÃO: JOGADORES & XP ==================== */}
                {activeSection === 'players' && (
                    <div className="space-y-3 animate-in">
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={openLinkCharModal}
                                className="flex-1 min-h-[44px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                            >
                                <Link2 size={15} /> {t.linkCharacter}
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowManualPlayerForm(prev => !prev)}
                                className="flex-1 min-h-[44px] bg-[#28292F] hover:bg-[#31323A] border border-white/[0.1] text-zinc-100 font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                            >
                                <UserPlus size={15} className="text-[#FF1457]" /> {t.addManualPlayer}
                            </button>
                        </div>

                        {resolvedPlayers.length > 0 && (
                            <button
                                type="button"
                                onClick={handleSendPartyToCombat}
                                className="w-full min-h-[44px] bg-[#28292F] hover:bg-[#31323A] border border-[#FF1457]/40 text-white font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 text-xs transition-colors cursor-pointer"
                            >
                                <Shield size={15} className="text-[#FF1457]" /> {t.sendPartyToCombat} ({resolvedPlayers.length})
                            </button>
                        )}

                        {showManualPlayerForm && (
                            <form onSubmit={handleSaveManualPlayer} className="bg-[#28292F] p-4 rounded-2xl border border-[#FF1457]/40 space-y-3 animate-in">
                                <h4 className="font-semibold text-white text-sm flex items-center gap-2">
                                    <UserPlus size={16} className="text-[#FF1457]" /> {t.addManualPlayer}
                                </h4>
                                <input
                                    type="text"
                                    placeholder={t.name}
                                    value={manualName}
                                    onChange={e => setManualName(e.target.value)}
                                    required
                                    className="w-full min-h-[42px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 outline-none focus:border-[#FF1457] text-sm font-semibold"
                                />
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="text-[10px] font-semibold text-zinc-400 uppercase block mb-1">
                                            {lang === 'pt' ? 'Nível' : 'Level'}
                                        </label>
                                        <input
                                            type="number"
                                            min="1"
                                            max="20"
                                            value={manualLevel}
                                            onChange={e => setManualLevel(e.target.value)}
                                            className="w-full min-h-[40px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 text-sm tabular-nums outline-none focus:border-[#FF1457]"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-semibold text-zinc-400 uppercase block mb-1">
                                            {t.currentXp}
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={manualXp}
                                            onChange={e => setManualXp(e.target.value)}
                                            className="w-full min-h-[40px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 text-sm tabular-nums outline-none focus:border-[#FF1457]"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-semibold text-zinc-400 uppercase block mb-1">
                                            {lang === 'pt' ? 'CA' : 'AC'}
                                        </label>
                                        <input
                                            type="number"
                                            min="1"
                                            max="99"
                                            value={manualAc}
                                            onChange={e => setManualAc(e.target.value)}
                                            className="w-full min-h-[40px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 text-sm tabular-nums outline-none focus:border-[#FF1457]"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-semibold text-zinc-400 uppercase block mb-1">
                                            {t.maxHp}
                                        </label>
                                        <input
                                            type="number"
                                            min="1"
                                            value={manualHp}
                                            onChange={e => setManualHp(e.target.value)}
                                            className="w-full min-h-[40px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 text-sm tabular-nums outline-none focus:border-[#FF1457]"
                                        />
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowManualPlayerForm(false)}
                                        className="flex-1 min-h-[40px] bg-[#31323A] text-zinc-200 rounded-xl font-semibold text-sm cursor-pointer"
                                    >
                                        {t.cancel}
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 min-h-[40px] bg-[#FF1457] hover:bg-[#e5124e] text-white rounded-xl font-semibold text-sm cursor-pointer"
                                    >
                                        {t.save}
                                    </button>
                                </div>
                            </form>
                        )}

                        {resolvedPlayers.length === 0 ? (
                            <div className="text-center py-10 text-zinc-400 text-sm bg-[#28292F] rounded-2xl border border-white/[0.08] border-dashed p-6">
                                <Users size={34} className="mx-auto mb-2.5 opacity-40 text-[#FF1457]" />
                                <p>{t.noCampaignPlayers}</p>
                            </div>
                        ) : (
                            resolvedPlayers.map(player => {
                                const info = player.xpInfo;
                                const isEditingXp = editingXpPlayerId === player.id;
                                return (
                                    <div key={player.id} className="bg-[#28292F] rounded-2xl p-4 border border-white/[0.08] space-y-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h4 className="font-bold text-white text-base truncate">{player.name}</h4>
                                                    <span className="text-[11px] font-bold bg-[#FF1457]/15 text-[#FF1457] px-2 py-0.5 rounded-md tabular-nums">
                                                        {lang === 'pt' ? `Nv. ${player.level}` : `Lv. ${player.level}`}
                                                    </span>
                                                    <span className="text-[10px] font-semibold bg-[#1E1F23] text-zinc-400 px-2 py-0.5 rounded-md border border-white/[0.06]">
                                                        {player.isSheet ? (lang === 'pt' ? 'Ficha' : 'Sheet') : 'Manual'}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-zinc-400 mt-1 tabular-nums">
                                                    {lang === 'pt' ? 'PV' : 'HP'} {player.currentHp}/{player.maxHp} • {lang === 'pt' ? 'CA' : 'AC'} {player.ac}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0">
                                                <button
                                                    type="button"
                                                    title={t.sendCharToCombat}
                                                    onClick={() => handleSendSinglePlayerToCombat(player.id)}
                                                    className="size-9 flex items-center justify-center bg-[#1E1F23] hover:bg-[#FF1457] text-zinc-300 hover:text-white rounded-lg border border-white/[0.07] transition-colors cursor-pointer"
                                                >
                                                    <Shield size={14} />
                                                </button>
                                                <button
                                                    type="button"
                                                    title={t.unlinkPlayerConfirm}
                                                    onClick={() => setConfirmDelete({ type: 'player', id: player.id })}
                                                    className="size-9 flex items-center justify-center bg-[#1E1F23] hover:text-[#FF1457] text-zinc-400 rounded-lg border border-white/[0.07] transition-colors cursor-pointer"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Barra e Controle de XP */}
                                        <div className="bg-[#1E1F23] p-3 rounded-xl border border-white/[0.06] space-y-2">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-xs font-semibold text-zinc-300 tabular-nums">
                                                    <strong className="text-white">{player.xp.toLocaleString(locale)}</strong> XP
                                                </span>
                                                {!isEditingXp ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => startEditPlayerXp(player)}
                                                        className="text-xs font-semibold text-[#FF1457] hover:underline flex items-center gap-1 cursor-pointer"
                                                    >
                                                        <Edit3 size={12} /> {lang === 'pt' ? 'Definir XP' : 'Set XP'}
                                                    </button>
                                                ) : (
                                                    <div className="flex items-center gap-1.5">
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={editingXpValue}
                                                            onChange={e => setEditingXpValue(e.target.value)}
                                                            onKeyDown={e => { if (e.key === 'Enter') commitPlayerXp(player); }}
                                                            className="w-24 min-h-[34px] bg-[#28292F] border border-[#FF1457] rounded-lg px-2 text-xs text-white text-right tabular-nums outline-none"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => commitPlayerXp(player)}
                                                            className="size-8 bg-[#FF1457] text-white rounded-lg flex items-center justify-center cursor-pointer"
                                                        >
                                                            <Check size={14} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingXpPlayerId(null)}
                                                            className="size-8 bg-[#31323A] text-zinc-300 rounded-lg flex items-center justify-center cursor-pointer"
                                                        >
                                                            <X size={14} />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="w-full h-1.5 bg-[#28292F] rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-300 ${info.canLevelUp ? 'bg-emerald-500' : 'bg-[#FF1457]'}`}
                                                    style={{ width: `${info.progressPercent}%` }}
                                                />
                                            </div>

                                            <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                                                {info.canLevelUp ? (
                                                    <span className="font-semibold text-emerald-400 flex items-center gap-1">
                                                        <Sparkles size={12} /> {t.readyToLevelUp} (Nv. {player.level} → {info.levelByXp})
                                                    </span>
                                                ) : info.nextLevel ? (
                                                    <span className="text-zinc-400">
                                                        {lang === 'pt'
                                                            ? `Faltam ${info.xpNeededForNext.toLocaleString(locale)} XP p/ Nv. ${info.nextLevel} (${info.nextThreshold.toLocaleString(locale)} XP)`
                                                            : `${info.xpNeededForNext.toLocaleString(locale)} XP to Lv. ${info.nextLevel} (${info.nextThreshold.toLocaleString(locale)} XP)`}
                                                    </span>
                                                ) : (
                                                    <span className="text-zinc-400">{t.maxLevelReached}</span>
                                                )}

                                                {info.canLevelUp && !player.isSheet && (
                                                    <button
                                                        type="button"
                                                        onClick={() => updateManualCampaignPlayer(activeCampaign.id, player.id, { level: info.levelByXp })}
                                                        className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md font-semibold text-[10px] cursor-pointer shrink-0"
                                                    >
                                                        {lang === 'pt' ? `Subir p/ Nv.${info.levelByXp}` : `Up to Lv.${info.levelByXp}`}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                )}

                {/* ==================== SEÇÃO: ANOTAÇÕES ==================== */}
                {activeSection === 'notes' && (
                    <div className="animate-in space-y-3">
                        {!showNoteForm ? (
                            <button
                                type="button"
                                onClick={() => { setEditingNoteId(null); setNoteTitle(""); setNoteContent(""); setNoteSessionId(""); setShowNoteForm(true); }}
                                className="w-full min-h-[46px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors text-sm cursor-pointer"
                            >
                                <Plus size={18} /> {t.newNote}
                            </button>
                        ) : (
                            <form onSubmit={handleSaveNote} className="bg-[#28292F] p-4 rounded-2xl border border-[#FF1457]/40 space-y-3 animate-in">
                                <h4 className="font-semibold text-white text-sm flex items-center gap-2">
                                    <FileText size={16} className="text-[#FF1457]" /> {editingNoteId ? t.editNote : t.newNote}
                                </h4>
                                <input
                                    type="text"
                                    placeholder={t.noteTitle}
                                    value={noteTitle}
                                    onChange={e => setNoteTitle(e.target.value)}
                                    required
                                    className="w-full min-h-[42px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 outline-none focus:border-[#FF1457] text-sm font-semibold"
                                />
                                {sessionsList.length > 0 && (
                                    <div>
                                        <label className="text-[10px] font-semibold text-zinc-400 uppercase block mb-1">
                                            {t.sessionOptional}
                                        </label>
                                        <select
                                            value={noteSessionId}
                                            onChange={e => setNoteSessionId(e.target.value)}
                                            className="w-full min-h-[40px] bg-[#1E1F23] border border-white/[0.08] text-zinc-200 rounded-xl px-3 text-xs outline-none focus:border-[#FF1457]"
                                        >
                                            <option value="">{t.noSessionGeneral}</option>
                                            {sessionsList.map(s => (
                                                <option key={s.id} value={s.id}>#{s.number} — {s.title}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                                <textarea
                                    rows={6}
                                    placeholder={t.noteContent}
                                    value={noteContent}
                                    onChange={e => setNoteContent(e.target.value)}
                                    className="w-full bg-[#1E1F23] border border-white/[0.08] text-zinc-200 rounded-xl p-3 outline-none focus:border-[#FF1457] text-sm leading-relaxed resize-y"
                                />
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => { setShowNoteForm(false); setEditingNoteId(null); }}
                                        className="flex-1 min-h-[42px] bg-[#31323A] hover:bg-[#3A3B45] text-zinc-200 rounded-xl font-semibold text-sm cursor-pointer"
                                    >
                                        {t.cancel}
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 min-h-[42px] bg-[#FF1457] hover:bg-[#e5124e] text-white rounded-xl font-semibold text-sm cursor-pointer"
                                    >
                                        {t.save}
                                    </button>
                                </div>
                            </form>
                        )}

                        {allNotes.length > 0 && (
                            <div className="relative">
                                <Search size={17} className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-zinc-500" />
                                <input
                                    type="text"
                                    placeholder={t.searchNotes}
                                    value={searchNoteTerm}
                                    onChange={e => setSearchNoteTerm(e.target.value)}
                                    className="w-full min-h-[42px] bg-[#28292F] text-white px-3 pl-10 rounded-xl border border-white/[0.08] outline-none focus:border-[#FF1457] text-sm"
                                />
                            </div>
                        )}

                        <div className="space-y-3">
                            {notesList.length === 0 ? (
                                <div className="text-center py-10 text-zinc-400 text-sm bg-[#28292F] rounded-2xl border border-white/[0.08] border-dashed p-6">
                                    <FileText size={34} className="mx-auto mb-2 opacity-40 text-[#FF1457]" />
                                    {t.noNotes}
                                </div>
                            ) : (
                                notesList.map(note => {
                                    const isExp = expandedNote[note.id] !== undefined ? expandedNote[note.id] : true;
                                    const linkedSess = note.sessionId ? sessionById.get(note.sessionId) : null;
                                    return (
                                        <div key={note.id} className="bg-[#28292F] rounded-2xl border border-white/[0.08] overflow-hidden">
                                            <div
                                                onClick={() => setExpandedNote(prev => ({ ...prev, [note.id]: !isExp }))}
                                                className="p-4 flex justify-between items-start gap-2 cursor-pointer hover:bg-white/[0.02] transition-colors"
                                            >
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <h4 className="font-bold text-white text-sm leading-snug">{note.title}</h4>
                                                        {linkedSess && (
                                                            <span className="text-[10px] font-semibold bg-[#FF1457]/15 text-[#FF1457] px-2 py-0.5 rounded-md">
                                                                #{linkedSess.number} {linkedSess.title}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-[10px] text-zinc-500 mt-0.5">{formatDate(note.updatedAt)}</p>
                                                </div>
                                                <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditNote(note)}
                                                        className="size-9 flex items-center justify-center text-zinc-400 hover:text-white bg-[#1E1F23] rounded-lg border border-white/[0.07] cursor-pointer"
                                                    >
                                                        <Edit3 size={14} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setConfirmDelete({ type: 'note', id: note.id })}
                                                        className="size-9 flex items-center justify-center text-zinc-400 hover:text-[#FF1457] bg-[#1E1F23] rounded-lg border border-white/[0.07] cursor-pointer"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                            {isExp && note.content && (
                                                <div className="px-4 pb-4 pt-2 border-t border-white/[0.06] bg-[#1E1F23]/60 text-zinc-300 text-sm whitespace-pre-wrap leading-relaxed">
                                                    {note.content}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}

                {/* ==================== SEÇÃO: ENCONTROS SALVOS ==================== */}
                {activeSection === 'encounters' && (
                    <div className="space-y-3 animate-in">
                        {encountersList.length === 0 ? (
                            <div className="text-center py-10 text-zinc-400 text-sm bg-[#28292F] rounded-2xl border border-white/[0.08] border-dashed p-6">
                                <Swords size={34} className="mx-auto mb-2 opacity-40 text-[#FF1457]" />
                                <p>{t.noSavedEncounters}</p>
                            </div>
                        ) : (
                            encountersList.map(enc => {
                                const isExp = !!expandedEncounter[enc.id];
                                const totalMonstersCount = (enc.monsters || []).reduce((acc, m) => acc + (m.count || 1), 0);
                                const linkedSess = enc.sessionId ? sessionById.get(enc.sessionId) : null;
                                return (
                                    <div key={enc.id} className="bg-[#28292F] rounded-2xl border border-white/[0.08] overflow-hidden">
                                        <div
                                            onClick={() => setExpandedEncounter(prev => ({ ...prev, [enc.id]: !isExp }))}
                                            className="p-4 flex justify-between items-center gap-2 cursor-pointer hover:bg-white/[0.02] transition-colors"
                                        >
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h4 className="font-bold text-white text-sm flex items-center gap-1.5 truncate">
                                                        <Swords size={15} className="text-[#FF1457] shrink-0" />
                                                        {enc.name}
                                                    </h4>
                                                    {linkedSess && (
                                                        <span className="text-[10px] font-semibold bg-[#FF1457]/15 text-[#FF1457] px-2 py-0.5 rounded-md">
                                                            #{linkedSess.number} {linkedSess.title}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-zinc-400 mt-1 tabular-nums">
                                                    {Number(enc.totalXP || 0).toLocaleString(locale)} {t.xp} • {totalMonstersCount} {lang === 'pt' ? 'monstro(s)' : 'monster(s)'}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0" onClick={e => e.stopPropagation()}>
                                                <button
                                                    type="button"
                                                    onClick={() => setConfirmDelete({ type: 'encounter', id: enc.id })}
                                                    className="size-9 flex items-center justify-center text-zinc-400 hover:text-[#FF1457] bg-[#1E1F23] rounded-lg border border-white/[0.07] cursor-pointer"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                                {isExp ? <X size={16} className="text-zinc-500" /> : <ArrowRight size={16} className="rotate-90 text-zinc-500" />}
                                            </div>
                                        </div>

                                        {isExp && (
                                            <div className="p-4 bg-[#1E1F23]/70 border-t border-white/[0.07] space-y-3">
                                                {sessionsList.length > 0 && (
                                                    <div className="flex items-center gap-2">
                                                        <label className="text-[11px] font-semibold text-zinc-400 shrink-0">{t.assignSession}:</label>
                                                        <select
                                                            value={enc.sessionId || ''}
                                                            onChange={e => assignEncounterToSession(activeCampaign.id, enc.id, e.target.value || null)}
                                                            className="flex-1 min-h-[36px] bg-[#28292F] border border-white/[0.08] text-zinc-200 rounded-lg px-2.5 text-xs outline-none focus:border-[#FF1457]"
                                                        >
                                                            <option value="">{t.noSessionGeneral}</option>
                                                            {sessionsList.map(s => (
                                                                <option key={s.id} value={s.id}>#{s.number} — {s.title}</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                )}

                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleLoadSavedEncounter(enc)}
                                                        className="flex-1 min-h-[40px] bg-[#31323A] hover:bg-[#3A3B45] text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                                                    >
                                                        <Swords size={14} /> {t.loadEncounter}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSendSavedEncounterToCombat(enc)}
                                                        className="flex-1 min-h-[40px] bg-[#FF1457] hover:bg-[#e5124e] text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                                                    >
                                                        <Shield size={14} /> {t.sendEncounterToCombat}
                                                    </button>
                                                </div>

                                                <div className="space-y-2">
                                                    {(enc.monsters || []).map((m, idx) => {
                                                        const mKey = `${enc.id}-${m.slug || idx}`;
                                                        const isMExp = !!expandedMonster[mKey];
                                                        return (
                                                            <div key={mKey} className="bg-[#28292F] rounded-xl border border-white/[0.07] overflow-hidden">
                                                                <div
                                                                    onClick={() => setExpandedMonster(prev => ({ ...prev, [mKey]: !isMExp }))}
                                                                    className="p-3 flex justify-between items-center cursor-pointer hover:bg-white/[0.02] transition-colors"
                                                                >
                                                                    <div>
                                                                        <span className="font-semibold text-white text-sm flex items-center gap-1.5">
                                                                            {m.count}x {translateName(safeText(m.name), lang)}
                                                                            {m.isBoss && <Skull size={13} className="text-[#FF1457]" />}
                                                                        </span>
                                                                        <span className="text-[11px] text-zinc-400 tabular-nums">
                                                                            CR {safeText(m.challenge_rating)} • {m.xp} XP / un
                                                                        </span>
                                                                    </div>
                                                                    {isMExp ? <X size={15} className="text-zinc-500" /> : <ArrowRight size={15} className="rotate-90 text-zinc-500" />}
                                                                </div>
                                                                {isMExp && (
                                                                    <div className="p-3 bg-[#1E1F23] border-t border-white/[0.07]">
                                                                        <StatBlock monster={m} lang={lang} />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                )}

                {/* ==================== SEÇÃO: REGRAS HOMEBREW ==================== */}
                {activeSection === 'rules' && (
                    <div className="animate-in space-y-3">
                        {!showRuleForm ? (
                            <button
                                type="button"
                                onClick={() => { setEditingRuleId(null); setRuleTitle(""); setRuleCategory(""); setRuleDesc(""); setShowRuleForm(true); }}
                                className="w-full min-h-[46px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors text-sm cursor-pointer"
                            >
                                <Plus size={18} /> {t.newRule}
                            </button>
                        ) : (
                            <form onSubmit={handleSaveRule} className="bg-[#28292F] p-4 rounded-2xl border border-[#FF1457]/40 space-y-3 animate-in">
                                <h4 className="font-semibold text-white text-sm flex items-center gap-2">
                                    <BookOpen size={16} className="text-[#FF1457]" /> {editingRuleId ? t.editRule : t.newRule}
                                </h4>
                                <input
                                    type="text"
                                    placeholder={t.ruleTitle}
                                    value={ruleTitle}
                                    onChange={e => setRuleTitle(e.target.value)}
                                    required
                                    className="w-full min-h-[42px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 outline-none focus:border-[#FF1457] text-sm font-semibold"
                                />
                                <input
                                    type="text"
                                    placeholder={t.ruleCategory}
                                    value={ruleCategory}
                                    onChange={e => setRuleCategory(e.target.value)}
                                    className="w-full min-h-[40px] bg-[#1E1F23] border border-white/[0.08] text-zinc-200 rounded-xl px-3 outline-none focus:border-[#FF1457] text-xs font-semibold"
                                />
                                <textarea
                                    rows={5}
                                    placeholder={t.ruleDesc}
                                    value={ruleDesc}
                                    onChange={e => setRuleDesc(e.target.value)}
                                    required
                                    className="w-full bg-[#1E1F23] border border-white/[0.08] text-zinc-200 rounded-xl p-3 outline-none focus:border-[#FF1457] text-sm leading-relaxed resize-y"
                                />
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => { setShowRuleForm(false); setEditingRuleId(null); }}
                                        className="flex-1 min-h-[42px] bg-[#31323A] hover:bg-[#3A3B45] text-zinc-200 rounded-xl font-semibold text-sm cursor-pointer"
                                    >
                                        {t.cancel}
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 min-h-[42px] bg-[#FF1457] hover:bg-[#e5124e] text-white rounded-xl font-semibold text-sm cursor-pointer"
                                    >
                                        {t.save}
                                    </button>
                                </div>
                            </form>
                        )}

                        {(activeCampaign.rules || []).length > 0 && (
                            <div className="relative">
                                <Search size={17} className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-zinc-500" />
                                <input
                                    type="text"
                                    placeholder={t.searchCampaignRules}
                                    value={searchRuleTerm}
                                    onChange={e => setSearchRuleTerm(e.target.value)}
                                    className="w-full min-h-[42px] bg-[#28292F] text-white px-3 pl-10 rounded-xl border border-white/[0.08] outline-none focus:border-[#FF1457] text-sm"
                                />
                            </div>
                        )}

                        <div className="space-y-3">
                            {rulesList.length === 0 ? (
                                <div className="text-center py-10 text-zinc-400 text-sm bg-[#28292F] rounded-2xl border border-white/[0.08] border-dashed p-6">
                                    <BookOpen size={34} className="mx-auto mb-2 opacity-40 text-[#FF1457]" />
                                    {t.noHomebrewRules}
                                </div>
                            ) : (
                                rulesList.map(rule => {
                                    const isExp = expandedRule[rule.id] !== undefined ? expandedRule[rule.id] : true;
                                    return (
                                        <div key={rule.id} className="bg-[#28292F] rounded-2xl border border-white/[0.08] overflow-hidden">
                                            <div
                                                onClick={() => setExpandedRule(prev => ({ ...prev, [rule.id]: !isExp }))}
                                                className="p-4 flex justify-between items-start gap-2 cursor-pointer hover:bg-white/[0.02] transition-colors"
                                            >
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <h4 className="font-bold text-white text-sm leading-snug">{rule.title}</h4>
                                                        {rule.category && (
                                                            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#FF1457]/15 text-[#FF1457] px-2 py-0.5 rounded-md">
                                                                {rule.category}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-[10px] text-zinc-500 mt-0.5">{formatDate(rule.updatedAt)}</p>
                                                </div>
                                                <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditRule(rule)}
                                                        className="size-9 flex items-center justify-center text-zinc-400 hover:text-white bg-[#1E1F23] rounded-lg border border-white/[0.07] cursor-pointer"
                                                    >
                                                        <Edit3 size={14} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setConfirmDelete({ type: 'rule', id: rule.id })}
                                                        className="size-9 flex items-center justify-center text-zinc-400 hover:text-[#FF1457] bg-[#1E1F23] rounded-lg border border-white/[0.07] cursor-pointer"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                            {isExp && rule.desc && (
                                                <div className="px-4 pb-4 pt-2 border-t border-white/[0.06] bg-[#1E1F23]/60 text-zinc-300 text-sm whitespace-pre-wrap leading-relaxed">
                                                    {rule.desc}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}

                {/* Modal: Vincular Ficha Existente à Campanha */}
                {showLinkCharModal && (
                    <ModalPortal>
                        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                            <div className="bg-[#28292F] p-5 rounded-2xl border border-white/[0.12] shadow-2xl max-w-sm w-full max-h-[88dvh] overflow-y-auto overscroll-contain space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                                        <Link2 size={18} className="text-[#FF1457]" /> {t.linkCharacter}
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={() => setShowLinkCharModal(false)}
                                        className="size-8 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg cursor-pointer"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>

                                {unlinkedCharacters.length === 0 ? (
                                    <div className="space-y-4 text-center py-2">
                                        <p className="text-sm text-zinc-400">
                                            {(characters || []).length === 0
                                                ? (lang === 'pt'
                                                    ? 'Nenhuma ficha criada ainda. Crie uma ficha na aba Fichas ou adicione um jogador manualmente.'
                                                    : 'No character sheets yet. Create one in Characters or add a manual player.')
                                                : (lang === 'pt'
                                                    ? 'Todas as fichas já estão vinculadas a esta campanha.'
                                                    : 'All character sheets are already linked to this campaign.')}
                                        </p>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setShowLinkCharModal(false)}
                                                className="flex-1 min-h-[42px] bg-[#31323A] text-white font-semibold rounded-xl text-sm cursor-pointer"
                                            >
                                                {t.cancel}
                                            </button>
                                            {onNavigate && (
                                                <button
                                                    type="button"
                                                    onClick={() => { setShowLinkCharModal(false); onNavigate('characters'); }}
                                                    className="flex-1 min-h-[42px] bg-[#FF1457] text-white font-semibold rounded-xl text-sm cursor-pointer"
                                                >
                                                    {t.charactersMenu}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <form onSubmit={handleConfirmLinkCharacter} className="space-y-4">
                                        <div>
                                            <label className="text-xs text-zinc-400 font-semibold block mb-1.5 uppercase tracking-wider">
                                                {lang === 'pt' ? 'Escolher Ficha' : 'Choose Sheet'}
                                            </label>
                                            <select
                                                value={selectedLinkCharId}
                                                onChange={e => {
                                                    const nextId = e.target.value;
                                                    setSelectedLinkCharId(nextId);
                                                    const found = unlinkedCharacters.find(c => c.id === nextId);
                                                    setLinkInitialXp(String(clampXp(found?.xp ?? 0)));
                                                }}
                                                className="w-full min-h-[44px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 text-sm font-semibold outline-none focus:border-[#FF1457]"
                                            >
                                                {unlinkedCharacters.map(c => (
                                                    <option key={c.id} value={c.id}>
                                                        {c.name} ({lang === 'pt' ? `Nv.${c.level || 1}` : `Lv.${c.level || 1}`})
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label className="text-xs text-zinc-400 font-semibold block mb-1.5 uppercase tracking-wider">
                                                {t.currentXp}
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                value={linkInitialXp}
                                                onChange={e => setLinkInitialXp(e.target.value)}
                                                className="w-full min-h-[44px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 text-sm tabular-nums outline-none focus:border-[#FF1457]"
                                            />
                                        </div>

                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setShowLinkCharModal(false)}
                                                className="flex-1 min-h-[42px] bg-[#31323A] text-zinc-200 font-semibold rounded-xl text-sm cursor-pointer"
                                            >
                                                {t.cancel}
                                            </button>
                                            <button
                                                type="submit"
                                                className="flex-1 min-h-[42px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold rounded-xl text-sm cursor-pointer"
                                            >
                                                {t.add}
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        </div>
                    </ModalPortal>
                )}

                {/* Modal de Confirmação de Exclusão */}
                {confirmDelete && (
                    <ModalPortal>
                        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                            <div className="bg-[#28292F] p-6 rounded-2xl border border-[#FF1457]/40 shadow-2xl max-w-sm w-full text-center">
                                <Trash2 size={36} className="mx-auto text-[#FF1457] mb-3" />
                                <p className="text-white font-semibold text-sm mb-6 leading-relaxed">
                                    {confirmDelete.type === 'encounter'
                                        ? t.deleteEncounterConfirm
                                        : confirmDelete.type === 'rule'
                                            ? t.deleteRuleConfirm
                                            : confirmDelete.type === 'session'
                                                ? t.deleteSessionConfirm
                                                : confirmDelete.type === 'player'
                                                    ? t.unlinkPlayerConfirm
                                                    : t.deleteNoteConfirm}
                                </p>
                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setConfirmDelete(null)}
                                        className="flex-1 min-h-[42px] bg-[#31323A] hover:bg-[#3A3B45] text-white font-semibold rounded-xl text-sm cursor-pointer"
                                    >
                                        {t.cancel}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (confirmDelete.type === 'encounter') handleDeleteSavedEncounter(confirmDelete.id);
                                            else if (confirmDelete.type === 'rule') handleDeleteRule(confirmDelete.id);
                                            else if (confirmDelete.type === 'session') handleDeleteSessionConfirmed(confirmDelete.id);
                                            else if (confirmDelete.type === 'player') {
                                                unlinkPlayerFromCampaign(activeCampaign.id, confirmDelete.id);
                                                setConfirmDelete(null);
                                            }
                                            else handleDeleteNote(confirmDelete.id);
                                        }}
                                        className="flex-1 min-h-[42px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold rounded-xl text-sm cursor-pointer"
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
    }

    return (
        <div className="p-4 pb-10 max-w-lg mx-auto animate-in">
            {!showNewCampaignForm ? (
                <button
                    type="button"
                    onClick={() => setShowNewCampaignForm(true)}
                    className="w-full min-h-[48px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2 mb-5 active:scale-[0.99] transition-colors text-sm cursor-pointer"
                >
                    <Plus size={20} /> {t.newCampaign}
                </button>
            ) : (
                <form onSubmit={handleCreateCampaign} className="bg-[#28292F] p-5 rounded-2xl border border-[#FF1457]/40 mb-5 space-y-3 animate-in">
                    <h3 className="font-bold text-white text-sm flex items-center gap-2">
                        <ScrollText size={17} className="text-[#FF1457]" /> {t.newCampaign}
                    </h3>
                    <input
                        type="text"
                        placeholder={t.campaignName}
                        value={campaignName}
                        onChange={e => setCampaignName(e.target.value)}
                        required
                        className="w-full min-h-[42px] bg-[#1E1F23] border border-white/[0.08] text-white rounded-xl px-3 outline-none focus:border-[#FF1457] text-sm font-semibold"
                    />
                    <textarea
                        rows={3}
                        placeholder={t.campaignDesc}
                        value={campaignDesc}
                        onChange={e => setCampaignDesc(e.target.value)}
                        className="w-full bg-[#1E1F23] border border-white/[0.08] text-zinc-200 rounded-xl p-3 outline-none focus:border-[#FF1457] text-sm resize-none"
                    />
                    <div className="flex gap-2 pt-1">
                        <button
                            type="button"
                            onClick={() => setShowNewCampaignForm(false)}
                            className="flex-1 min-h-[42px] bg-[#31323A] hover:bg-[#3A3B45] text-zinc-200 rounded-xl font-semibold text-sm cursor-pointer"
                        >
                            {t.cancel}
                        </button>
                        <button
                            type="submit"
                            className="flex-1 min-h-[42px] bg-[#FF1457] hover:bg-[#e5124e] text-white rounded-xl font-semibold text-sm cursor-pointer"
                        >
                            {t.save}
                        </button>
                    </div>
                </form>
            )}

            <div className="space-y-3">
                {campaigns.length === 0 ? (
                    <div className="text-center py-12 text-zinc-400 text-sm bg-[#28292F] rounded-2xl border border-white/[0.08] border-dashed p-6">
                        <ScrollText size={42} className="mx-auto mb-3 opacity-40 text-[#FF1457]" />
                        <p>{t.noCampaigns}</p>
                    </div>
                ) : (
                    campaigns.map(camp => (
                        <div
                            key={camp.id}
                            onClick={() => { setSelectedCampaignId(camp.id); setActiveSection('sessions'); }}
                            className="bg-[#28292F] hover:bg-[#31323A] rounded-2xl p-4 border border-white/[0.08] transition-colors cursor-pointer flex justify-between items-center gap-3"
                        >
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <ScrollText size={17} className="text-[#FF1457] shrink-0" />
                                    <h3 className="font-bold text-white text-base truncate">{camp.name}</h3>
                                </div>
                                {camp.description && (
                                    <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{camp.description}</p>
                                )}
                                <div className="flex items-center gap-1.5 mt-2.5 text-[11px] text-zinc-400 font-medium flex-wrap tabular-nums">
                                    <span className="bg-[#1E1F23] px-2 py-0.5 rounded-md border border-white/[0.06] text-zinc-300">
                                        {(camp.sessions || []).length} {t.sessions}
                                    </span>
                                    <span className="bg-[#1E1F23] px-2 py-0.5 rounded-md border border-white/[0.06] text-zinc-300">
                                        {(camp.players || []).length} {t.campaignPlayers}
                                    </span>
                                    <span className="bg-[#1E1F23] px-2 py-0.5 rounded-md border border-white/[0.06]">
                                        {(camp.notes || []).length} {t.notes}
                                    </span>
                                    <span className="bg-[#1E1F23] px-2 py-0.5 rounded-md border border-white/[0.06]">
                                        {(camp.encounters || []).length} {t.savedEncounters}
                                    </span>
                                </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0" onClick={e => e.stopPropagation()}>
                                <button
                                    type="button"
                                    onClick={() => setConfirmDelete({ type: 'campaign', id: camp.id })}
                                    className="size-9 flex items-center justify-center text-zinc-400 hover:text-[#FF1457] bg-[#1E1F23] rounded-xl border border-white/[0.07] transition-colors cursor-pointer"
                                >
                                    <Trash2 size={15} />
                                </button>
                                <ArrowRight size={17} className="text-zinc-500" onClick={() => { setSelectedCampaignId(camp.id); setActiveSection('sessions'); }} />
                            </div>
                        </div>
                    ))
                )}
            </div>

            {confirmDelete && confirmDelete.type === 'campaign' && (
                <ModalPortal>
                    <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                        <div className="bg-[#28292F] p-6 rounded-2xl border border-[#FF1457]/40 shadow-2xl max-w-sm w-full text-center">
                            <Trash2 size={36} className="mx-auto text-[#FF1457] mb-3" />
                            <p className="text-white font-semibold text-sm mb-6">{t.deleteCampaignConfirm}</p>
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setConfirmDelete(null)}
                                    className="flex-1 min-h-[42px] bg-[#31323A] hover:bg-[#3A3B45] text-white font-semibold rounded-xl text-sm cursor-pointer"
                                >
                                    {t.cancel}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDeleteCampaign(confirmDelete.id)}
                                    className="flex-1 min-h-[42px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold rounded-xl text-sm cursor-pointer"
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

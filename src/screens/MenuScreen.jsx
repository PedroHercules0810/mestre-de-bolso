import React, { useState, useRef } from 'react';
import {
    Skull, Package, Flame, Settings, RotateCcw, Download, Shield, UserPlus,
    Music, BookMarked, Image, Dices, Book, ChevronDown, ChevronRight,
    Upload, HardDrive, Copy, Check, X, AlertTriangle, Trash2, FileJson
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { ModalPortal } from '../components/ModalPortal';
import {
    BACKUP_CATEGORIES,
    parseAndValidateBackup,
    buildBackupFileName
} from '../utils/backupUtils';

export const MenuScreen = ({ onNavigate }) => {
    const {
        lang, setLang, unitSystem, setUnitSystem, t,
        monsters, items, spells, tracker, characters, campaigns,
        homebrewMonsters, homebrewItems, homebrewSpells, homebrewClasses, homebrewRaces,
        bardTracks, libraryDocs, galleryImages,
        isSyncing, syncData, debugLogs,
        buildAppBackup, importBackupData, resetEntireApp, showToast
    } = useAppContext();

    const [showLogs, setShowLogs] = useState(false);

    // --- Backup: Exportar ---
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportSelected, setExportSelected] = useState(() => BACKUP_CATEGORIES.map(c => c.id));

    // --- Backup: Importar ---
    const fileInputRef = useRef(null);
    const [showImportModal, setShowImportModal] = useState(false);
    const [importParsed, setImportParsed] = useState(null);
    const [importSelected, setImportSelected] = useState([]);
    const [importMode, setImportMode] = useState('merge'); // 'merge' | 'replace'
    const [importError, setImportError] = useState('');
    const [showPasteJson, setShowPasteJson] = useState(false);
    const [pastedJson, setPastedJson] = useState('');
    const [isImporting, setIsImporting] = useState(false);

    // --- Resetar App ---
    const [showResetModal, setShowResetModal] = useState(false);
    const [resetConfirmed, setResetConfirmed] = useState(false);
    const [isResetting, setIsResetting] = useState(false);

    const categoryCounts = {
        homebrewMonsters: homebrewMonsters.length,
        homebrewItems: homebrewItems.length,
        homebrewSpells: homebrewSpells.length,
        homebrewClasses: homebrewClasses.length,
        homebrewRaces: homebrewRaces.length,
        characters: characters.length,
        campaigns: campaigns.length
    };

    const totalCreationsCount = Object.values(categoryCounts).reduce((sum, n) => sum + n, 0);

    const openExportModal = () => {
        const nonEmpty = BACKUP_CATEGORIES.filter(c => (categoryCounts[c.id] || 0) > 0).map(c => c.id);
        setExportSelected(nonEmpty.length > 0 ? nonEmpty : BACKUP_CATEGORIES.map(c => c.id));
        setShowExportModal(true);
    };

    const toggleExportCategory = (id) => {
        setExportSelected(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
    };

    const handleDownloadOrShareBackup = async () => {
        if (exportSelected.length === 0) return;
        const payload = buildAppBackup(exportSelected);
        const jsonString = JSON.stringify(payload, null, 2);
        const fileName = buildBackupFileName();
        const blob = new Blob([jsonString], { type: 'application/json' });

        // 1. Android / Mobile: Web Share API nativa com arquivo .json
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined') {
            const jsonFile = new File([blob], fileName, { type: 'application/json' });
            if (!navigator.canShare || navigator.canShare({ files: [jsonFile] })) {
                try {
                    await navigator.share({
                        files: [jsonFile],
                        title: 'Mestre de Bolso — Backup'
                    });
                    setShowExportModal(false);
                    showToast(t.backupExportSuccess);
                    return;
                } catch (err) {
                    if (err?.name === 'AbortError') return;
                }
            }
        }

        // 2. Fallback Desktop / WebView: download direto
        try {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => {
                try { URL.revokeObjectURL(url); } catch { /* ignore */ }
            }, 8000);
            setShowExportModal(false);
            showToast(t.backupExportSuccess);
        } catch (err) {
            console.error('Backup export error:', err);
            showToast(lang === 'pt' ? 'Erro ao exportar arquivo. Tente Copiar JSON.' : 'Export failed. Try Copy JSON.');
        }
    };

    const handleCopyBackupJson = async () => {
        if (exportSelected.length === 0) return;
        const payload = buildAppBackup(exportSelected);
        const jsonString = JSON.stringify(payload, null, 2);
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(jsonString);
                setShowExportModal(false);
                showToast(t.backupCopiedToast);
                return;
            }
        } catch {
            // fallback abaixo
        }
        try {
            const ta = document.createElement('textarea');
            ta.value = jsonString;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            setShowExportModal(false);
            showToast(t.backupCopiedToast);
        } catch {
            showToast(lang === 'pt' ? 'Não foi possível copiar o JSON.' : 'Could not copy JSON.');
        }
    };

    const openImportModal = () => {
        setImportParsed(null);
        setImportSelected([]);
        setImportMode('merge');
        setImportError('');
        setShowPasteJson(false);
        setPastedJson('');
        setShowImportModal(true);
    };

    const loadBackupTextForPreview = (rawText) => {
        const res = parseAndValidateBackup(rawText);
        if (!res.ok) {
            setImportParsed(null);
            setImportSelected([]);
            setImportError(t.backupImportInvalid);
            return;
        }
        setImportError('');
        setImportParsed(res);
        setImportSelected(res.availableCategories.filter(c => c.count > 0).map(c => c.id));
    };

    const handleImportFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            loadBackupTextForPreview(typeof reader.result === 'string' ? reader.result : '');
        };
        reader.onerror = () => {
            setImportError(t.backupImportInvalid);
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    const handleConfirmImport = async () => {
        if (!importParsed?.backup || importSelected.length === 0 || isImporting) return;
        setIsImporting(true);
        try {
            const count = await importBackupData(importParsed.backup, importSelected, importMode);
            setShowImportModal(false);
            setImportParsed(null);
            showToast(
                lang === 'pt'
                    ? `${t.backupImportSuccess} (${count} itens)`
                    : `${t.backupImportSuccess} (${count} items)`
            );
        } catch (err) {
            console.error('Import backup failed:', err);
            showToast(t.backupImportInvalid);
        } finally {
            setIsImporting(false);
        }
    };

    const handleConfirmReset = async () => {
        if (!resetConfirmed || isResetting) return;
        setIsResetting(true);
        await resetEntireApp();
    };

    const exportTotalSelected = exportSelected.reduce((sum, id) => sum + (categoryCounts[id] || 0), 0);
    const importTotalSelected = importParsed
        ? importParsed.availableCategories
            .filter(c => importSelected.includes(c.id))
            .reduce((sum, c) => sum + c.count, 0)
        : 0;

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

            {/* Backup Seletivo de Homebrews & Criações */}
            <section className="bg-[#28292F] rounded-2xl border border-white/[0.08] overflow-hidden">
                <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <HardDrive size={15} className="text-[#FF1457]" />
                        <h3 className="font-semibold text-sm text-zinc-100">{t.backupTitle}</h3>
                    </div>
                    <span className="text-[11px] font-semibold bg-white/[0.07] text-zinc-300 px-2 py-0.5 rounded-md tabular-nums">
                        {totalCreationsCount} {lang === 'pt' ? 'salvos' : 'saved'}
                    </span>
                </div>

                <div className="p-4 space-y-3">
                    <p className="text-xs text-zinc-400 leading-relaxed text-pretty">
                        {lang === 'pt'
                            ? 'Exporte seus monstros, itens, magias, classes, raças, fichas e campanhas em JSON para guardar ou transferir de aparelho.'
                            : 'Export your homebrew monsters, items, spells, classes, species, sheets, and campaigns as JSON to save or move devices.'}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={openExportModal}
                            className="min-h-[44px] bg-[#FF1457] hover:bg-[#e5124e] active:scale-[0.99] text-white font-semibold px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                        >
                            <Download size={15} /> {t.backupExportBtn}
                        </button>
                        <button
                            type="button"
                            onClick={openImportModal}
                            className="min-h-[44px] bg-[#1E1F23] hover:bg-[#31323A] border border-white/[0.1] text-zinc-100 font-semibold px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                        >
                            <Upload size={15} className="text-[#FF1457]" /> {t.backupImportBtn}
                        </button>
                    </div>
                </div>
            </section>

            {/* Zona de Perigo: Resetar Todo o App */}
            <section className="bg-[#28292F] rounded-2xl border border-red-500/20 overflow-hidden">
                <div className="px-4 py-3 border-b border-red-500/15 flex items-center gap-2">
                    <AlertTriangle size={15} className="text-red-400" />
                    <h3 className="font-semibold text-sm text-zinc-100">{t.resetAppTitle}</h3>
                </div>
                <div className="p-4 space-y-3">
                    <p className="text-xs text-zinc-400 leading-relaxed text-pretty">
                        {t.resetAppDesc}
                    </p>
                    <button
                        type="button"
                        onClick={() => { setResetConfirmed(false); setShowResetModal(true); }}
                        className="w-full min-h-[44px] bg-red-500/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/30 font-semibold px-4 rounded-xl flex items-center justify-center gap-2 text-xs transition-colors cursor-pointer"
                    >
                        <Trash2 size={15} /> {t.resetAppBtn}
                    </button>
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

            {/* ============================================================== */}
            {/* MODAL 1: EXPORTAR BACKUP (SELEÇÃO GRANULAR)                    */}
            {/* ============================================================== */}
            {showExportModal && (
                <ModalPortal>
                <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overscroll-contain">
                    <div className="bg-[#28292F] rounded-2xl border border-white/[0.12] shadow-2xl max-w-md w-full overflow-hidden max-h-[88dvh] flex flex-col">
                        <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-[#232429]">
                            <h3 className="font-bold text-sm text-white flex items-center gap-2">
                                <FileJson size={16} className="text-[#FF1457]" /> {t.backupExportBtn}
                            </h3>
                            <button
                                type="button"
                                aria-label="Close"
                                onClick={() => setShowExportModal(false)}
                                className="size-8 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg hover:bg-white/[0.06] cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div className="p-4 space-y-3 overflow-y-auto">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium text-zinc-300">{t.backupSelectWhat}</span>
                                <div className="flex items-center gap-2 text-[11px] font-semibold">
                                    <button
                                        type="button"
                                        onClick={() => setExportSelected(BACKUP_CATEGORIES.map(c => c.id))}
                                        className="text-[#FF1457] hover:underline cursor-pointer"
                                    >
                                        {t.backupSelectAll}
                                    </button>
                                    <span className="text-zinc-600">•</span>
                                    <button
                                        type="button"
                                        onClick={() => setExportSelected([])}
                                        className="text-zinc-400 hover:text-white cursor-pointer"
                                    >
                                        {t.backupClearAll}
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
                                {BACKUP_CATEGORIES.map(cat => {
                                    const checked = exportSelected.includes(cat.id);
                                    const count = categoryCounts[cat.id] || 0;
                                    return (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            onClick={() => toggleExportCategory(cat.id)}
                                            className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                                checked
                                                    ? 'bg-[#FF1457]/12 border-[#FF1457]/45 text-white'
                                                    : 'bg-[#1E1F23] border-white/[0.07] text-zinc-400 hover:text-zinc-200'
                                            }`}
                                        >
                                            <span className="flex items-center gap-2.5 min-w-0">
                                                <span className={`size-5 rounded-md border flex items-center justify-center shrink-0 ${
                                                    checked ? 'bg-[#FF1457] border-[#FF1457] text-white' : 'border-zinc-600'
                                                }`}>
                                                    {checked && <Check size={12} strokeWidth={3} />}
                                                </span>
                                                <span className="text-xs font-semibold truncate">
                                                    {lang === 'pt' ? cat.pt : cat.en}
                                                </span>
                                            </span>
                                            <span className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-md shrink-0 ${
                                                count > 0 ? 'bg-white/[0.08] text-zinc-200' : 'text-zinc-600'
                                            }`}>
                                                {count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="pt-2 border-t border-white/[0.08] space-y-2">
                                <button
                                    type="button"
                                    disabled={exportSelected.length === 0}
                                    onClick={handleDownloadOrShareBackup}
                                    className="w-full min-h-[46px] bg-[#FF1457] hover:bg-[#e5124e] disabled:opacity-40 text-white font-semibold rounded-xl flex items-center justify-center gap-2 text-xs transition-colors cursor-pointer tabular-nums"
                                >
                                    <Download size={16} />
                                    {lang === 'pt'
                                        ? `Exportar arquivo .json (${exportTotalSelected} itens)`
                                        : `Export .json file (${exportTotalSelected} items)`}
                                </button>
                                <button
                                    type="button"
                                    disabled={exportSelected.length === 0}
                                    onClick={handleCopyBackupJson}
                                    className="w-full min-h-[40px] bg-[#1E1F23] hover:bg-[#31323A] disabled:opacity-40 border border-white/[0.09] text-zinc-300 font-semibold rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                                >
                                    <Copy size={14} /> {lang === 'pt' ? 'Copiar JSON para área de transferência' : 'Copy JSON to clipboard'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                </ModalPortal>
            )}

            {/* ============================================================== */}
            {/* MODAL 2: IMPORTAR BACKUP (PRÉVIA + SELEÇÃO + MESCLAR/SUBST.)   */}
            {/* ============================================================== */}
            {showImportModal && (
                <ModalPortal>
                <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overscroll-contain">
                    <div className="bg-[#28292F] rounded-2xl border border-white/[0.12] shadow-2xl max-w-md w-full overflow-hidden max-h-[88dvh] flex flex-col">
                        <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-[#232429]">
                            <h3 className="font-bold text-sm text-white flex items-center gap-2">
                                <Upload size={16} className="text-[#FF1457]" /> {t.backupImportBtn}
                            </h3>
                            <button
                                type="button"
                                aria-label="Close"
                                onClick={() => setShowImportModal(false)}
                                className="size-8 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg hover:bg-white/[0.06] cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div className="p-4 space-y-3.5 overflow-y-auto">
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".json,application/json"
                                onChange={handleImportFileChange}
                                className="hidden"
                            />

                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="min-h-[44px] bg-[#1E1F23] hover:bg-[#31323A] border border-white/[0.1] text-zinc-100 font-semibold px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs cursor-pointer"
                                >
                                    <FileJson size={15} className="text-[#FF1457]" />
                                    {lang === 'pt' ? 'Escolher .json' : 'Choose .json'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowPasteJson(v => !v)}
                                    className="min-h-[44px] bg-[#1E1F23] hover:bg-[#31323A] border border-white/[0.1] text-zinc-300 font-semibold px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs cursor-pointer"
                                >
                                    <Copy size={14} />
                                    {lang === 'pt' ? 'Colar JSON' : 'Paste JSON'}
                                </button>
                            </div>

                            {showPasteJson && (
                                <div className="space-y-2">
                                    <textarea
                                        rows={4}
                                        placeholder={lang === 'pt' ? 'Cole o conteúdo do backup JSON aqui...' : 'Paste backup JSON content here...'}
                                        value={pastedJson}
                                        onChange={e => setPastedJson(e.target.value)}
                                        className="w-full bg-[#1E1F23] border border-white/[0.1] text-zinc-200 rounded-xl p-2.5 text-xs font-mono outline-none focus:border-[#FF1457]"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => loadBackupTextForPreview(pastedJson)}
                                        className="w-full min-h-[38px] bg-[#31323A] hover:bg-[#3B3C46] text-white font-semibold rounded-xl text-xs cursor-pointer"
                                    >
                                        {lang === 'pt' ? 'Validar JSON colado' : 'Validate pasted JSON'}
                                    </button>
                                </div>
                            )}

                            {importError && (
                                <div className="bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-medium p-3 rounded-xl">
                                    {importError}
                                </div>
                            )}

                            {importParsed && (
                                <div className="space-y-3 pt-1 border-t border-white/[0.08]">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-emerald-400">
                                            {lang === 'pt' ? 'Backup válido encontrado' : 'Valid backup loaded'}
                                        </span>
                                        {importParsed.backup.exportedAt && (
                                            <span className="text-[11px] text-zinc-400 tabular-nums">
                                                {new Date(importParsed.backup.exportedAt).toLocaleDateString(lang === 'pt' ? 'pt-BR' : 'en-US')}
                                            </span>
                                        )}
                                    </div>

                                    <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
                                        {importParsed.availableCategories.map(entry => {
                                            const cat = BACKUP_CATEGORIES.find(c => c.id === entry.id);
                                            if (!cat) return null;
                                            const checked = importSelected.includes(entry.id);
                                            return (
                                                <button
                                                    key={entry.id}
                                                    type="button"
                                                    onClick={() => setImportSelected(prev => (
                                                        prev.includes(entry.id) ? prev.filter(x => x !== entry.id) : [...prev, entry.id]
                                                    ))}
                                                    className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                                        checked
                                                            ? 'bg-[#FF1457]/12 border-[#FF1457]/45 text-white'
                                                            : 'bg-[#1E1F23] border-white/[0.07] text-zinc-400'
                                                    }`}
                                                >
                                                    <span className="flex items-center gap-2.5 min-w-0">
                                                        <span className={`size-5 rounded-md border flex items-center justify-center shrink-0 ${
                                                            checked ? 'bg-[#FF1457] border-[#FF1457] text-white' : 'border-zinc-600'
                                                        }`}>
                                                            {checked && <Check size={12} strokeWidth={3} />}
                                                        </span>
                                                        <span className="text-xs font-semibold truncate">
                                                            {lang === 'pt' ? cat.pt : cat.en}
                                                        </span>
                                                    </span>
                                                    <span className="text-xs font-bold tabular-nums px-2 py-0.5 rounded-md bg-white/[0.08] text-zinc-200 shrink-0">
                                                        {entry.count}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Modo: Mesclar vs Substituir */}
                                    <div className="grid grid-cols-2 gap-1 bg-[#1E1F23] p-1 rounded-xl border border-white/[0.07]">
                                        <button
                                            type="button"
                                            onClick={() => setImportMode('merge')}
                                            className={`min-h-[38px] rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                                                importMode === 'merge' ? 'bg-[#FF1457] text-white' : 'text-zinc-400 hover:text-zinc-100'
                                            }`}
                                        >
                                            {t.backupModeMerge}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setImportMode('replace')}
                                            className={`min-h-[38px] rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                                                importMode === 'replace' ? 'bg-[#FF1457] text-white' : 'text-zinc-400 hover:text-zinc-100'
                                            }`}
                                        >
                                            {t.backupModeReplace}
                                        </button>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={importSelected.length === 0 || isImporting}
                                        onClick={handleConfirmImport}
                                        className="w-full min-h-[46px] bg-[#FF1457] hover:bg-[#e5124e] disabled:opacity-40 text-white font-semibold rounded-xl flex items-center justify-center gap-2 text-xs transition-colors cursor-pointer tabular-nums"
                                    >
                                        <Check size={16} />
                                        {lang === 'pt'
                                            ? `Importar selecionados (${importTotalSelected} itens)`
                                            : `Import selected (${importTotalSelected} items)`}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                </ModalPortal>
            )}

            {/* ============================================================== */}
            {/* MODAL 3: CONFIRMAÇÃO DUPLA — RESETAR TODO O APP                */}
            {/* ============================================================== */}
            {showResetModal && (
                <ModalPortal>
                <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 overscroll-contain">
                    <div className="bg-[#28292F] p-5 rounded-2xl border border-red-500/40 shadow-2xl max-w-sm w-full space-y-4">
                        <div className="flex items-start gap-3">
                            <span className="size-10 rounded-xl bg-red-500/15 text-red-400 flex items-center justify-center shrink-0">
                                <AlertTriangle size={20} />
                            </span>
                            <div className="space-y-1">
                                <h3 className="font-bold text-base text-white text-balance">
                                    {t.resetAppConfirmTitle}
                                </h3>
                                <p className="text-xs text-zinc-300 leading-relaxed text-pretty">
                                    {t.resetAppConfirmDesc}
                                </p>
                            </div>
                        </div>

                        <label className="flex items-center gap-2.5 bg-[#1E1F23] p-3 rounded-xl border border-white/[0.08] text-xs text-zinc-200 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={resetConfirmed}
                                onChange={e => setResetConfirmed(e.target.checked)}
                                className="accent-red-500 size-4 shrink-0"
                            />
                            <span className="font-medium leading-snug">{t.resetAppConfirmCheck}</span>
                        </label>

                        <div className="flex gap-2">
                            <button
                                type="button"
                                disabled={isResetting}
                                onClick={() => setShowResetModal(false)}
                                className="flex-1 min-h-[44px] bg-[#31323A] hover:bg-[#3A3B45] text-zinc-100 font-semibold rounded-xl text-xs cursor-pointer"
                            >
                                {t.cancel}
                            </button>
                            <button
                                type="button"
                                disabled={!resetConfirmed || isResetting}
                                onClick={handleConfirmReset}
                                className="flex-1 min-h-[44px] bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <Trash2 size={14} /> {t.resetAppConfirmAction}
                            </button>
                        </div>
                    </div>
                </div>
                </ModalPortal>
            )}
        </div>
    );
};

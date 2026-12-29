import React, { useState, useRef, useEffect } from 'react';
import {
    Music, Upload, FolderPlus, Folder, Tag, Search, X, Play, Pause, Square,
    Repeat, Volume2, Edit3, Trash2, Check, Plus, Loader2
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { ModalPortal } from '../components/ModalPortal';
import { saveAudioBlobToDB, getAudioBlobFromDB, deleteAudioBlobFromDB } from '../services/db';
import {
    BARD_TAG_COLORS,
    getTagColorClasses,
    stripFileExtension,
    formatAudioDuration,
    formatFileSize,
    createBardFolder,
    createBardTag,
    createBardTrackMeta,
    removeFolderFromTracks,
    removeTagFromTracks,
    filterBardTracks
} from '../utils/bardUtils';

const readAudioDuration = (file) => {
    return new Promise((resolve) => {
        if (!file || typeof Audio === 'undefined' || typeof URL === 'undefined') {
            resolve(0);
            return;
        }
        let settled = false;
        const url = URL.createObjectURL(file);
        const audio = new Audio();
        const cleanup = (dur) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            audio.onloadedmetadata = null;
            audio.onerror = null;
            audio.src = '';
            try { URL.revokeObjectURL(url); } catch { /* ignore */ }
            resolve(Number.isFinite(dur) && dur > 0 ? dur : 0);
        };
        const timer = setTimeout(() => cleanup(0), 2000);
        audio.preload = 'metadata';
        audio.onloadedmetadata = () => cleanup(audio.duration);
        audio.onerror = () => cleanup(0);
        audio.src = url;
    });
};

export const BardScreen = () => {
    const {
        t, lang,
        bardFolders, setBardFolders,
        bardTags, setBardTags,
        bardTracks, setBardTracks,
        showToast
    } = useAppContext();

    // Filtros ativos
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFolderId, setActiveFolderId] = useState('all'); // 'all' | 'unassigned' | folderId
    const [selectedTagId, setSelectedTagId] = useState('all'); // 'all' | tagId

    // Estado de reprodução multi-faixa
    const audioMapRef = useRef({}); // { [trackId]: { audio, url } }
    const loadingIdsRef = useRef(new Set());
    const mountedRef = useRef(true);
    const [playbackState, setPlaybackState] = useState({}); // { [trackId]: { playing, currentTime, duration, loading } }

    // Modal de Upload
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [pendingFiles, setPendingFiles] = useState([]);
    const [uploadName, setUploadName] = useState('');
    const [uploadFolderId, setUploadFolderId] = useState('');
    const [uploadTagIds, setUploadTagIds] = useState([]);
    const [uploadLoop, setUploadLoop] = useState(true);
    const [isSavingUpload, setIsSavingUpload] = useState(false);
    const [inlineTagInput, setInlineTagInput] = useState('');

    // Modal de Pasta (Criar ou Renomear)
    const [showFolderModal, setShowFolderModal] = useState(false);
    const [editingFolderId, setEditingFolderId] = useState(null);
    const [folderNameInput, setFolderNameInput] = useState('');

    // Modal de Tag (Criar)
    const [showTagModal, setShowTagModal] = useState(false);
    const [tagNameInput, setTagNameInput] = useState('');
    const [tagColorInput, setTagColorInput] = useState('magenta');

    // Modal de Editar Faixa
    const [editingTrack, setEditingTrack] = useState(null);
    const [editTrackName, setEditTrackName] = useState('');
    const [editTrackFolderId, setEditTrackFolderId] = useState('');
    const [editTrackTagIds, setEditTrackTagIds] = useState([]);
    const [editTrackLoop, setEditTrackLoop] = useState(true);

    // Modal de Confirmação de Exclusão
    const [confirmDelete, setConfirmDelete] = useState(null); // { type: 'track'|'folder'|'tag', id, name }

    // Limpa todas as instâncias de áudio e ObjectURLs ao sair da aba Bardo
    useEffect(() => {
        mountedRef.current = true;
        const mapRef = audioMapRef;
        const loadRef = loadingIdsRef;
        return () => {
            mountedRef.current = false;
            loadRef.current.clear();
            Object.values(mapRef.current).forEach(entry => {
                if (entry?.audio) {
                    try {
                        entry.audio.pause();
                        entry.audio.src = '';
                    } catch { /* ignore */ }
                }
                if (entry?.url) {
                    try { URL.revokeObjectURL(entry.url); } catch { /* ignore */ }
                }
            });
            mapRef.current = {};
        };
    }, []);

    // --- Controle de Reprodução ---
    const stopAndReleaseTrack = (trackId) => {
        const entry = audioMapRef.current[trackId];
        if (entry) {
            try {
                entry.audio.pause();
                entry.audio.src = '';
            } catch { /* ignore */ }
            if (entry.url) {
                try { URL.revokeObjectURL(entry.url); } catch { /* ignore */ }
            }
            delete audioMapRef.current[trackId];
        }
        setPlaybackState(prev => {
            if (!prev[trackId]) return prev;
            const next = { ...prev };
            delete next[trackId];
            return next;
        });
    };

    const handleStopAll = () => {
        Object.keys(audioMapRef.current).forEach(id => stopAndReleaseTrack(id));
    };

    const handleTogglePlay = async (track) => {
        if (!track?.id) return;
        const existing = audioMapRef.current[track.id];

        if (existing?.audio) {
            if (!existing.audio.paused) {
                existing.audio.pause();
            } else {
                try {
                    await existing.audio.play();
                } catch {
                    showToast(t.bardAudioLoadError);
                }
            }
            return;
        }

        // Evita condição de corrida ao clicar 2x rápido antes do Blob carregar
        if (loadingIdsRef.current.has(track.id)) return;
        loadingIdsRef.current.add(track.id);

        setPlaybackState(prev => ({
            ...prev,
            [track.id]: { playing: false, currentTime: 0, duration: track.duration || 0, loading: true }
        }));

        try {
            const record = await getAudioBlobFromDB(track.id);
            if (!mountedRef.current) return;
            if (!record?.blob) {
                setPlaybackState(prev => {
                    const next = { ...prev };
                    delete next[track.id];
                    return next;
                });
                showToast(t.bardAudioLoadError);
                return;
            }

            const url = URL.createObjectURL(record.blob);
            const audio = new Audio(url);
            audio.loop = !!track.loop;
            audio.volume = Number.isFinite(Number(track.volume)) ? Math.max(0, Math.min(1, Number(track.volume))) : 0.85;

            audio.addEventListener('play', () => {
                if (!mountedRef.current) return;
                setPlaybackState(prev => ({
                    ...prev,
                    [track.id]: {
                        ...(prev[track.id] || {}),
                        playing: true,
                        loading: false,
                        duration: Number.isFinite(audio.duration) ? audio.duration : (track.duration || 0)
                    }
                }));
            });

            audio.addEventListener('pause', () => {
                if (!mountedRef.current) return;
                setPlaybackState(prev => {
                    if (!prev[track.id]) return prev;
                    return {
                        ...prev,
                        [track.id]: { ...prev[track.id], playing: false, loading: false }
                    };
                });
            });

            audio.addEventListener('ended', () => {
                if (!mountedRef.current) return;
                setPlaybackState(prev => {
                    if (!prev[track.id]) return prev;
                    return {
                        ...prev,
                        [track.id]: { ...prev[track.id], playing: false, currentTime: 0 }
                    };
                });
            });

            audio.addEventListener('timeupdate', () => {
                if (!mountedRef.current) return;
                setPlaybackState(prev => {
                    if (!prev[track.id]) return prev;
                    return {
                        ...prev,
                        [track.id]: {
                            ...prev[track.id],
                            currentTime: audio.currentTime || 0,
                            duration: Number.isFinite(audio.duration) ? audio.duration : (prev[track.id].duration || track.duration || 0)
                        }
                    };
                });
            });

            audioMapRef.current[track.id] = { audio, url };
            await audio.play();
        } catch (err) {
            console.error('Error playing bard track:', err);
            stopAndReleaseTrack(track.id);
            if (mountedRef.current) showToast(t.bardAudioLoadError);
        } finally {
            loadingIdsRef.current.delete(track.id);
        }
    };

    const handleToggleLoop = (track) => {
        const nextLoop = !track.loop;
        const entry = audioMapRef.current[track.id];
        if (entry?.audio) {
            entry.audio.loop = nextLoop;
        }
        setBardTracks(prev => prev.map(tr => (tr.id === track.id ? { ...tr, loop: nextLoop } : tr)));
    };

    const handleVolumeChange = (trackId, rawVol) => {
        const safeVol = Math.max(0, Math.min(1, Number(rawVol)));
        const entry = audioMapRef.current[trackId];
        if (entry?.audio) {
            entry.audio.volume = safeVol;
        }
        setBardTracks(prev => prev.map(tr => (tr.id === trackId ? { ...tr, volume: safeVol } : tr)));
    };

    const handleSeek = (trackId, nextTime) => {
        const entry = audioMapRef.current[trackId];
        if (entry?.audio && Number.isFinite(Number(nextTime))) {
            entry.audio.currentTime = Math.max(0, Number(nextTime));
        }
    };

    // --- Upload de Áudios ---
    const openUploadModal = () => {
        setPendingFiles([]);
        setUploadName('');
        setUploadFolderId(activeFolderId !== 'all' && activeFolderId !== 'unassigned' ? activeFolderId : '');
        setUploadTagIds(selectedTagId !== 'all' ? [selectedTagId] : []);
        setUploadLoop(true);
        setInlineTagInput('');
        setShowUploadModal(true);
    };

    const handleFileInputChange = (e) => {
        const files = Array.from(e.target.files || []).filter(Boolean);
        setPendingFiles(files);
        if (files.length === 1) {
            setUploadName(stripFileExtension(files[0].name));
        } else {
            setUploadName('');
        }
    };

    const handleCreateInlineTag = (targetListSetter) => {
        const clean = inlineTagInput.trim();
        if (!clean) return;
        const created = createBardTag(clean, BARD_TAG_COLORS[bardTags.length % BARD_TAG_COLORS.length].id, bardTags);
        if (!created) return;
        setBardTags(prev => (prev.some(tg => tg.id === created.id) ? prev : [...prev, created]));
        targetListSetter(prev => (prev.includes(created.id) ? prev : [...prev, created.id]));
        setInlineTagInput('');
    };

    const handleSaveUpload = async (e) => {
        e.preventDefault();
        if (pendingFiles.length === 0 || isSavingUpload) return;

        setIsSavingUpload(true);
        const createdTracks = [];
        try {
            for (let i = 0; i < pendingFiles.length; i++) {
                const file = pendingFiles[i];
                if (!file || file.size === 0) continue;
                const duration = await readAudioDuration(file);
                const trackName = pendingFiles.length === 1 && uploadName.trim()
                    ? uploadName.trim()
                    : stripFileExtension(file.name);

                const trackMeta = createBardTrackMeta({
                    name: trackName,
                    fileName: file.name,
                    mimeType: file.type || 'audio/mpeg',
                    size: file.size || 0,
                    duration,
                    folderId: uploadFolderId || null,
                    tags: uploadTagIds,
                    loop: uploadLoop,
                    volume: 0.85
                });

                await saveAudioBlobToDB(trackMeta.id, file, {
                    mimeType: trackMeta.mimeType,
                    size: trackMeta.size
                });
                createdTracks.push(trackMeta);
            }

            if (createdTracks.length > 0) {
                setBardTracks(prev => [...createdTracks, ...prev]);
            }
            setShowUploadModal(false);
            setPendingFiles([]);
            setUploadName('');
            showToast(
                createdTracks.length > 1
                    ? (lang === 'pt' ? `${createdTracks.length} áudios salvos no Bardo!` : `${createdTracks.length} audio files saved!`)
                    : createdTracks.length === 1
                        ? t.bardAudioSavedToast
                        : (lang === 'pt' ? 'Nenhum arquivo de áudio válido selecionado.' : 'No valid audio file selected.')
            );
        } catch (err) {
            console.error('Error saving bard audio:', err);
            // Preserva faixas já gravadas no IndexedDB para não criar blobs órfãos
            if (createdTracks.length > 0) {
                setBardTracks(prev => [...createdTracks, ...prev]);
            }
            const isQuota = err?.name === 'QuotaExceededError';
            showToast(
                isQuota
                    ? (lang === 'pt' ? 'Armazenamento cheio no dispositivo.' : 'Device storage is full.')
                    : (lang === 'pt' ? 'Erro ao salvar áudio no aparelho.' : 'Failed to save audio on device.')
            );
        } finally {
            setIsSavingUpload(false);
        }
    };

    // --- Pastas ---
    const openCreateFolderModal = () => {
        setEditingFolderId(null);
        setFolderNameInput('');
        setShowFolderModal(true);
    };

    const openRenameFolderModal = (folder) => {
        setEditingFolderId(folder.id);
        setFolderNameInput(folder.name);
        setShowFolderModal(true);
    };

    const handleSaveFolder = (e) => {
        e.preventDefault();
        const clean = folderNameInput.trim();
        if (!clean) return;

        if (editingFolderId) {
            setBardFolders(prev => prev.map(f => (f.id === editingFolderId ? { ...f, name: clean } : f)));
        } else {
            const folder = createBardFolder(clean, bardFolders);
            if (folder && !bardFolders.some(f => f.id === folder.id)) {
                setBardFolders(prev => [...prev, folder]);
                setActiveFolderId(folder.id);
            }
        }
        setShowFolderModal(false);
        setEditingFolderId(null);
        setFolderNameInput('');
    };

    // --- Tags ---
    const handleSaveNewTag = (e) => {
        e.preventDefault();
        const created = createBardTag(tagNameInput, tagColorInput, bardTags);
        if (!created) return;
        if (!bardTags.some(tg => tg.id === created.id)) {
            setBardTags(prev => [...prev, created]);
        }
        setShowTagModal(false);
        setTagNameInput('');
        setTagColorInput('magenta');
    };

    // --- Editar Faixa ---
    const openEditTrackModal = (track) => {
        setEditingTrack(track);
        setEditTrackName(track.name || '');
        setEditTrackFolderId(track.folderId || '');
        setEditTrackTagIds(Array.isArray(track.tags) ? [...track.tags] : []);
        setEditTrackLoop(!!track.loop);
        setInlineTagInput('');
    };

    const handleSaveEditTrack = (e) => {
        e.preventDefault();
        if (!editingTrack) return;
        const cleanName = editTrackName.trim() || editingTrack.name;
        const entry = audioMapRef.current[editingTrack.id];
        if (entry?.audio) {
            entry.audio.loop = editTrackLoop;
        }
        setBardTracks(prev => prev.map(tr => (
            tr.id === editingTrack.id
                ? {
                    ...tr,
                    name: cleanName,
                    folderId: editTrackFolderId || null,
                    tags: Array.from(new Set(editTrackTagIds)),
                    loop: editTrackLoop
                }
                : tr
        )));
        setEditingTrack(null);
        showToast(lang === 'pt' ? 'Áudio atualizado!' : 'Audio updated!');
    };

    // --- Exclusão (Áudio, Pasta ou Tag) ---
    const handleConfirmDelete = async () => {
        if (!confirmDelete) return;
        const { type, id } = confirmDelete;
        if (type === 'track') {
            stopAndReleaseTrack(id);
            try {
                await deleteAudioBlobFromDB(id);
            } catch (err) {
                console.error('Failed deleting audio blob:', err);
            }
            setBardTracks(prev => prev.filter(tr => tr.id !== id));
            showToast(lang === 'pt' ? 'Áudio excluído.' : 'Audio deleted.');
        } else if (type === 'folder') {
            setBardFolders(prev => prev.filter(f => f.id !== id));
            setBardTracks(prev => removeFolderFromTracks(prev, id));
            if (activeFolderId === id) setActiveFolderId('all');
            showToast(lang === 'pt' ? 'Pasta excluída.' : 'Folder deleted.');
        } else if (type === 'tag') {
            setBardTags(prev => prev.filter(tg => tg.id !== id));
            setBardTracks(prev => removeTagFromTracks(prev, id));
            if (selectedTagId === id) setSelectedTagId('all');
            showToast(lang === 'pt' ? 'Tag excluída.' : 'Tag deleted.');
        }
        setConfirmDelete(null);
    };

    const filteredTracks = filterBardTracks(bardTracks, {
        searchQuery,
        folderId: activeFolderId,
        selectedTagId
    });

    const activePlayingTracks = bardTracks.filter(tr => playbackState[tr.id]?.playing);
    const activeFolderObj = bardFolders.find(f => f.id === activeFolderId) || null;
    const selectedTagObj = bardTags.find(tg => tg.id === selectedTagId) || null;
    const unassignedCount = bardTracks.filter(tr => !tr.folderId).length;

    const getFolderName = (fId) => {
        if (!fId) return null;
        return bardFolders.find(f => f.id === fId)?.name || null;
    };

    const getTrackTagObjects = (tagIds) => {
        if (!Array.isArray(tagIds)) return [];
        return tagIds
            .map(id => bardTags.find(tg => tg.id === id))
            .filter(Boolean);
    };

    return (
        <div className="p-4 pb-12 max-w-lg mx-auto space-y-4 animate-in fade-in">
            {/* Cabeçalho & Botões de Ação Principais */}
            <div className="space-y-2">
                <button
                    type="button"
                    onClick={openUploadModal}
                    className="w-full min-h-[48px] bg-[#FF1457] hover:bg-[#e5124e] active:scale-[0.99] text-white font-bold py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 text-sm transition-all cursor-pointer"
                >
                    <Upload size={18} /> {t.bardUploadAudio}
                </button>

                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={openCreateFolderModal}
                        className="min-h-[42px] bg-[#35313B] hover:bg-[#453745] border border-[#453745] text-gray-200 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        <FolderPlus size={15} className="text-[#FF1457]" /> {t.bardNewFolder}
                    </button>
                    <button
                        type="button"
                        onClick={() => { setTagNameInput(''); setTagColorInput('magenta'); setShowTagModal(true); }}
                        className="min-h-[42px] bg-[#35313B] hover:bg-[#453745] border border-[#453745] text-gray-200 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        <Tag size={15} className="text-[#FF1457]" /> {t.bardNewTag}
                    </button>
                </div>
            </div>

            {/* Mini-Mixer: Tocando Agora (mantém controle mesmo trocando pasta/filtro!) */}
            {activePlayingTracks.length > 0 && (
                <div className="bg-[#28292F] p-3.5 rounded-2xl border border-[#FF1457]/45 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                            <Music size={14} className="animate-pulse" /> {t.bardPlayingNow} ({activePlayingTracks.length})
                        </span>
                        <button
                            type="button"
                            onClick={handleStopAll}
                            className="min-h-[32px] px-2.5 bg-[#2B2C30] hover:bg-[#FF1457] text-gray-200 hover:text-white border border-[#FF1457]/40 rounded-lg text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer"
                        >
                            <Square size={10} fill="currentColor" /> {t.bardStopAll}
                        </button>
                    </div>

                    <div className="space-y-1.5">
                        {activePlayingTracks.map(tr => {
                            const pState = playbackState[tr.id] || {};
                            const dur = pState.duration || tr.duration || 0;
                            const cur = pState.currentTime || 0;
                            return (
                                <div key={tr.id} className="bg-[#2B2C30]/90 p-2.5 rounded-xl border border-[#453745] space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-white truncate flex-1">{tr.name}</span>
                                        <span className="text-[10px] text-gray-400 tabular-nums shrink-0">
                                            {formatAudioDuration(cur)} / {formatAudioDuration(dur)}
                                        </span>
                                        <button
                                            type="button"
                                            aria-label="Pause"
                                            onClick={() => handleTogglePlay(tr)}
                                            className="size-7 bg-[#FF1457] text-white rounded-lg flex items-center justify-center shrink-0 cursor-pointer"
                                        >
                                            <Pause size={12} fill="currentColor" />
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Volume2 size={12} className="text-[#FF1457] shrink-0" />
                                        <input
                                            type="range"
                                            min="0"
                                            max="1"
                                            step="0.05"
                                            aria-label="Volume"
                                            value={tr.volume ?? 0.85}
                                            onChange={e => handleVolumeChange(tr.id, e.target.value)}
                                            className="flex-1 h-1.5 bg-[#453745] rounded-lg accent-[#FF1457] cursor-pointer"
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Pastas de Áudio */}
            <div className="bg-[#35313B] p-3.5 rounded-2xl border border-[#453745] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black uppercase text-[#FF1457] flex items-center gap-1.5">
                        <Folder size={13} /> {lang === 'pt' ? 'Pastas' : 'Folders'}
                    </span>
                    {activeFolderObj && (
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                aria-label="Rename folder"
                                onClick={() => openRenameFolderModal(activeFolderObj)}
                                className="px-2 py-1 rounded-lg bg-[#2B2C30] hover:bg-[#453745] text-[10px] font-bold text-gray-300 hover:text-white border border-[#453745] flex items-center gap-1 cursor-pointer"
                            >
                                <Edit3 size={11} /> {lang === 'pt' ? 'Renomear' : 'Rename'}
                            </button>
                            <button
                                type="button"
                                aria-label="Delete folder"
                                onClick={() => setConfirmDelete({ type: 'folder', id: activeFolderObj.id, name: activeFolderObj.name })}
                                className="px-2 py-1 rounded-lg bg-[#2B2C30] hover:bg-[#FF1457]/20 text-[10px] font-bold text-gray-400 hover:text-[#FF1457] border border-[#453745] flex items-center gap-1 cursor-pointer"
                            >
                                <Trash2 size={11} />
                            </button>
                        </div>
                    )}
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-1">
                    <button
                        type="button"
                        onClick={() => setActiveFolderId('all')}
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-bold shrink-0 border flex items-center gap-1.5 transition-colors cursor-pointer ${
                            activeFolderId === 'all'
                                ? 'bg-[#FF1457] border-[#FF1457] text-white shadow'
                                : 'bg-[#2B2C30] border-[#453745] text-gray-300 hover:text-white'
                        }`}
                    >
                        {t.bardAllFolders} ({bardTracks.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveFolderId('unassigned')}
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-bold shrink-0 border flex items-center gap-1.5 transition-colors cursor-pointer ${
                            activeFolderId === 'unassigned'
                                ? 'bg-[#FF1457] border-[#FF1457] text-white shadow'
                                : 'bg-[#2B2C30] border-[#453745] text-gray-300 hover:text-white'
                        }`}
                    >
                        {t.bardNoFolder} ({unassignedCount})
                    </button>
                    {bardFolders.map(folder => {
                        const count = bardTracks.filter(tr => tr.folderId === folder.id).length;
                        const active = activeFolderId === folder.id;
                        return (
                            <button
                                key={folder.id}
                                type="button"
                                onClick={() => setActiveFolderId(folder.id)}
                                className={`min-h-[38px] px-3 rounded-xl text-xs font-bold shrink-0 border flex items-center gap-1.5 transition-colors cursor-pointer ${
                                    active
                                        ? 'bg-[#FF1457] border-[#FF1457] text-white shadow'
                                        : 'bg-[#2B2C30] border-[#453745] text-gray-300 hover:text-white'
                                }`}
                            >
                                <Folder size={13} className={active ? 'text-white' : 'text-[#FF1457]'} />
                                {folder.name} ({count})
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Pesquisa por Nome + Lista de Tags para Filtrar */}
            <div className="bg-[#35313B] p-3.5 rounded-2xl border border-[#453745] space-y-3">
                {/* Busca por nome do áudio */}
                <div className="relative flex items-center">
                    <Search size={16} className="absolute left-3 text-gray-400 pointer-events-none" />
                    <input
                        type="text"
                        placeholder={t.bardSearchPlaceholder}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl pl-9 pr-9 text-xs outline-none focus:border-[#FF1457]"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2.5 p-1 text-gray-400 hover:text-white cursor-pointer"
                        >
                            <X size={15} />
                        </button>
                    )}
                </div>

                {/* Lista de Tags (Filtro clicável) */}
                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase text-gray-400 flex items-center gap-1">
                            <Tag size={11} className="text-[#FF1457]" /> {t.bardManageTags} ({bardTags.length})
                        </span>
                        {selectedTagObj && (
                            <button
                                type="button"
                                onClick={() => setConfirmDelete({ type: 'tag', id: selectedTagObj.id, name: selectedTagObj.name })}
                                className="text-[10px] font-bold text-gray-400 hover:text-[#FF1457] flex items-center gap-1 cursor-pointer"
                            >
                                <Trash2 size={11} /> {lang === 'pt' ? `Excluir "${selectedTagObj.name}"` : `Delete "${selectedTagObj.name}"`}
                            </button>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                        <button
                            type="button"
                            onClick={() => setSelectedTagId('all')}
                            className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                selectedTagId === 'all'
                                    ? 'bg-[#FF1457] border-[#FF1457] text-white'
                                    : 'bg-[#2B2C30] border-[#453745] text-gray-300 hover:text-white'
                            }`}
                        >
                            {t.bardAllTags}
                        </button>
                        {bardTags.map(tag => {
                            const active = selectedTagId === tag.id;
                            const style = getTagColorClasses(tag.color);
                            const count = bardTracks.filter(tr => Array.isArray(tr.tags) && tr.tags.includes(tag.id)).length;
                            return (
                                <button
                                    key={tag.id}
                                    type="button"
                                    onClick={() => setSelectedTagId(active ? 'all' : tag.id)}
                                    className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                                        active ? style.active : style.pill
                                    }`}
                                >
                                    <span>#{tag.name}</span>
                                    <span className="opacity-75 text-[10px] tabular-nums">({count})</span>
                                </button>
                            );
                        })}
                        <button
                            type="button"
                            onClick={() => { setTagNameInput(''); setTagColorInput('magenta'); setShowTagModal(true); }}
                            className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold bg-[#2B2C30] hover:bg-[#453745] border border-dashed border-[#613C4C] text-[#FF1457] flex items-center gap-1 cursor-pointer"
                        >
                            <Plus size={12} /> {t.bardNewTag}
                        </button>
                    </div>
                </div>
            </div>

            {/* Lista de Áudios */}
            {filteredTracks.length === 0 ? (
                <div className="bg-[#35313B] p-8 rounded-2xl border border-[#453745] border-dashed text-center space-y-3">
                    <div className="size-12 mx-auto rounded-2xl bg-[#2B2C30] border border-[#FF1457]/40 flex items-center justify-center text-[#FF1457]">
                        <Music size={24} />
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed max-w-xs mx-auto text-pretty">
                        {bardTracks.length === 0
                            ? t.bardNoTracks
                            : (lang === 'pt' ? 'Nenhum áudio encontrado com os filtros atuais.' : 'No audio files match the current filters.')}
                    </p>
                    {bardTracks.length === 0 && (
                        <button
                            type="button"
                            onClick={openUploadModal}
                            className="min-h-[42px] px-5 bg-[#FF1457] text-white font-bold text-xs rounded-xl inline-flex items-center gap-1.5 shadow cursor-pointer"
                        >
                            <Upload size={15} /> {t.bardUploadAudio}
                        </button>
                    )}
                </div>
            ) : (
                <div className="space-y-2.5">
                    {filteredTracks.map(track => {
                        const pState = playbackState[track.id];
                        const isPlaying = !!pState?.playing;
                        const isLoading = !!pState?.loading;
                        const hasSession = !!pState;
                        const dur = pState?.duration || track.duration || 0;
                        const cur = pState?.currentTime || 0;
                        const folderName = getFolderName(track.folderId);
                        const trackTags = getTrackTagObjects(track.tags);

                        return (
                            <div
                                key={track.id}
                                className={`bg-[#35313B] p-3.5 rounded-2xl border transition-all shadow-md space-y-2.5 ${
                                    isPlaying ? 'border-[#FF1457] shadow-[#FF1457]/20' : 'border-[#453745]'
                                }`}
                            >
                                <div className="flex items-start gap-3">
                                    {/* Botão Play / Pause */}
                                    <button
                                        type="button"
                                        aria-label={isPlaying ? 'Pause' : 'Play'}
                                        onClick={() => handleTogglePlay(track)}
                                        className={`size-11 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                                            isPlaying
                                                ? 'bg-[#FF1457] text-white shadow-lg shadow-[#FF1457]/30'
                                                : 'bg-[#2B2C30] hover:bg-[#FF1457] text-[#FF1457] hover:text-white border border-[#FF1457]/40'
                                        }`}
                                    >
                                        {isLoading ? (
                                            <Loader2 size={18} className="animate-spin" />
                                        ) : isPlaying ? (
                                            <Pause size={18} fill="currentColor" />
                                        ) : (
                                            <Play size={18} fill="currentColor" className="ml-0.5" />
                                        )}
                                    </button>

                                    {/* Informações do Áudio */}
                                    <div className="min-w-0 flex-1 space-y-1">
                                        <h3 className="font-bold text-white text-sm leading-snug truncate">
                                            {track.name}
                                        </h3>
                                        <div className="flex items-center gap-2 flex-wrap text-[10px] text-gray-400 tabular-nums">
                                            {folderName && (
                                                <span className="inline-flex items-center gap-1 bg-[#2B2C30] text-gray-300 px-2 py-0.5 rounded-md border border-[#453745]">
                                                    <Folder size={10} className="text-[#FF1457]" /> {folderName}
                                                </span>
                                            )}
                                            <span>{formatAudioDuration(dur)}</span>
                                            {track.size > 0 && <span>• {formatFileSize(track.size)}</span>}
                                        </div>

                                        {trackTags.length > 0 && (
                                            <div className="flex flex-wrap gap-1 pt-0.5">
                                                {trackTags.map(tg => {
                                                    const style = getTagColorClasses(tg.color);
                                                    return (
                                                        <button
                                                            key={tg.id}
                                                            type="button"
                                                            onClick={() => setSelectedTagId(tg.id)}
                                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border cursor-pointer ${style.pill}`}
                                                        >
                                                            #{tg.name}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    {/* Botões Loop / Editar / Excluir */}
                                    <div className="flex items-center gap-1 shrink-0">
                                        <button
                                            type="button"
                                            aria-label={t.bardLoop}
                                            title={t.bardLoop}
                                            onClick={() => handleToggleLoop(track)}
                                            className={`size-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                                                track.loop
                                                    ? 'bg-[#FF1457]/20 border-[#FF1457] text-[#FF1457]'
                                                    : 'bg-[#2B2C30] border-[#453745] text-gray-500 hover:text-white'
                                            }`}
                                        >
                                            <Repeat size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={t.bardEditTrack}
                                            title={t.bardEditTrack}
                                            onClick={() => openEditTrackModal(track)}
                                            className="size-9 rounded-lg bg-[#2B2C30] hover:bg-[#453745] border border-[#453745] text-gray-300 hover:text-white flex items-center justify-center cursor-pointer"
                                        >
                                            <Edit3 size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="Delete audio"
                                            onClick={() => setConfirmDelete({ type: 'track', id: track.id, name: track.name })}
                                            className="size-9 rounded-lg bg-[#2B2C30] hover:bg-[#FF1457]/20 border border-[#453745] text-gray-400 hover:text-[#FF1457] flex items-center justify-center cursor-pointer"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>

                                {/* Barra de Progresso & Volume quando o áudio foi carregado/tocando */}
                                {hasSession && (
                                    <div className="pt-2 border-t border-[#453745]/70 space-y-2">
                                        {dur > 0 && (
                                            <div className="flex items-center gap-2 text-[10px] text-gray-400 tabular-nums">
                                                <span>{formatAudioDuration(cur)}</span>
                                                <input
                                                    type="range"
                                                    min="0"
                                                    max={dur}
                                                    step="0.5"
                                                    value={Math.min(cur, dur)}
                                                    onChange={e => handleSeek(track.id, e.target.value)}
                                                    className="flex-1 h-1.5 bg-[#2B2C30] rounded-lg accent-[#FF1457] cursor-pointer"
                                                />
                                                <span>{formatAudioDuration(dur)}</span>
                                            </div>
                                        )}
                                        <div className="flex items-center gap-2">
                                            <Volume2 size={13} className="text-[#FF1457] shrink-0" />
                                            <input
                                                type="range"
                                                min="0"
                                                max="1"
                                                step="0.05"
                                                value={track.volume ?? 0.85}
                                                onChange={e => handleVolumeChange(track.id, e.target.value)}
                                                className="flex-1 h-1.5 bg-[#2B2C30] rounded-lg accent-[#FF1457] cursor-pointer"
                                            />
                                            <span className="text-[10px] font-bold text-gray-400 w-8 text-right tabular-nums">
                                                {Math.round((track.volume ?? 0.85) * 100)}%
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ============================================================== */}
            {/* MODAL 1: ENVIAR ARQUIVO(S) DE ÁUDIO                            */}
            {/* ============================================================== */}
            {showUploadModal && (
                <ModalPortal>
                <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                    <form
                        onSubmit={handleSaveUpload}
                        className="bg-[#35313B] p-5 rounded-2xl border-2 border-[#FF1457]/60 shadow-2xl max-w-md w-full space-y-4 max-h-[88dvh] overflow-y-auto overscroll-contain"
                    >
                        <div className="flex items-center justify-between border-b border-[#453745] pb-3">
                            <h3 className="font-black text-white text-sm uppercase flex items-center gap-2">
                                <Upload size={16} className="text-[#FF1457]" /> {t.bardUploadAudio}
                            </h3>
                            <button
                                type="button"
                                aria-label="Close"
                                onClick={() => setShowUploadModal(false)}
                                className="p-1.5 text-gray-400 hover:text-white cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1.5 block">
                                {lang === 'pt' ? 'Selecione um ou mais arquivos de áudio (MP3, WAV, OGG, M4A...)' : 'Select one or more audio files (MP3, WAV, OGG, M4A...)'}
                            </label>
                            <input
                                type="file"
                                accept="audio/*"
                                multiple
                                required
                                onChange={handleFileInputChange}
                                className="w-full text-xs text-gray-300 bg-[#2B2C30] border border-[#453745] rounded-xl p-2.5 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#FF1457] file:text-white cursor-pointer"
                            />
                            {pendingFiles.length > 0 && (
                                <p className="text-[11px] text-emerald-400 font-bold mt-1.5">
                                    {pendingFiles.length === 1
                                        ? `${pendingFiles[0].name} (${formatFileSize(pendingFiles[0].size)})`
                                        : (lang === 'pt' ? `${pendingFiles.length} arquivos selecionados` : `${pendingFiles.length} files selected`)}
                                </p>
                            )}
                        </div>

                        {pendingFiles.length <= 1 && (
                            <div>
                                <label className="text-xs text-gray-400 font-semibold mb-1 block">
                                    {lang === 'pt' ? 'Nome do Áudio' : 'Audio Name'}
                                </label>
                                <input
                                    type="text"
                                    placeholder={lang === 'pt' ? 'Ex: Taverna Aconchegante, Boss Final...' : 'e.g., Cozy Tavern, Boss Battle...'}
                                    value={uploadName}
                                    onChange={e => setUploadName(e.target.value)}
                                    className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                                />
                            </div>
                        )}

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.bardMoveToFolder}</label>
                            <select
                                value={uploadFolderId}
                                onChange={e => setUploadFolderId(e.target.value)}
                                className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                            >
                                <option value="">{t.bardNoFolder}</option>
                                {bardFolders.map(f => (
                                    <option key={f.id} value={f.id}>{f.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Seleção & Criação Rápida de Tags */}
                        <div className="space-y-2">
                            <label className="text-xs text-gray-400 font-semibold block">{t.bardManageTags}</label>
                            <div className="flex flex-wrap gap-1.5">
                                {bardTags.map(tag => {
                                    const active = uploadTagIds.includes(tag.id);
                                    const style = getTagColorClasses(tag.color);
                                    return (
                                        <button
                                            key={tag.id}
                                            type="button"
                                            onClick={() => setUploadTagIds(prev => (active ? prev.filter(id => id !== tag.id) : [...prev, tag.id]))}
                                            className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                                active ? style.active : style.pill
                                            }`}
                                        >
                                            {active ? '✓ ' : ''}#{tag.name}
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="flex gap-1.5">
                                <input
                                    type="text"
                                    placeholder={lang === 'pt' ? '+ Criar nova tag rápida...' : '+ Create quick tag...'}
                                    value={inlineTagInput}
                                    onChange={e => setInlineTagInput(e.target.value)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleCreateInlineTag(setUploadTagIds);
                                        }
                                    }}
                                    className="flex-1 min-h-[38px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs outline-none focus:border-[#FF1457]"
                                />
                                <button
                                    type="button"
                                    onClick={() => handleCreateInlineTag(setUploadTagIds)}
                                    className="min-h-[38px] px-3 bg-[#453745] hover:bg-[#613C4C] text-white rounded-xl font-bold text-xs cursor-pointer"
                                >
                                    <Plus size={14} />
                                </button>
                            </div>
                        </div>

                        <label className="flex items-center gap-2 text-xs text-gray-200 bg-[#2B2C30] p-3 rounded-xl border border-[#453745] cursor-pointer">
                            <input
                                type="checkbox"
                                checked={uploadLoop}
                                onChange={e => setUploadLoop(e.target.checked)}
                                className="accent-[#FF1457] size-4"
                            />
                            <Repeat size={14} className="text-[#FF1457]" />
                            <span className="font-bold">{lang === 'pt' ? 'Repetir continuamente (Loop)' : 'Repeat continuously (Loop)'}</span>
                        </label>

                        <div className="flex gap-2 pt-1">
                            <button
                                type="button"
                                onClick={() => setShowUploadModal(false)}
                                className="flex-1 min-h-[44px] bg-[#453745] text-white font-bold rounded-xl text-xs cursor-pointer"
                            >
                                {t.cancel}
                            </button>
                            <button
                                type="submit"
                                disabled={pendingFiles.length === 0 || isSavingUpload}
                                className="flex-1 min-h-[44px] bg-[#FF1457] hover:bg-[#e5124e] disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                                {isSavingUpload ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                                {t.save}
                            </button>
                        </div>
                    </form>
                </div>
                </ModalPortal>
            )}

            {/* ============================================================== */}
            {/* MODAL 2: CRIAR / RENOMEAR PASTA                                */}
            {/* ============================================================== */}
            {showFolderModal && (
                <ModalPortal>
                <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                    <form onSubmit={handleSaveFolder} className="bg-[#35313B] p-5 rounded-2xl border-2 border-[#FF1457]/60 shadow-2xl max-w-sm w-full space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-black text-white text-sm uppercase flex items-center gap-1.5">
                                <FolderPlus size={16} className="text-[#FF1457]" />
                                {editingFolderId ? (lang === 'pt' ? 'Renomear Pasta' : 'Rename Folder') : t.bardNewFolder}
                            </h3>
                            <button type="button" aria-label="Close" onClick={() => setShowFolderModal(false)} className="p-1 text-gray-400 hover:text-white cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>
                        <input
                            type="text"
                            required
                            autoFocus
                            placeholder={t.bardFolderName}
                            value={folderNameInput}
                            onChange={e => setFolderNameInput(e.target.value)}
                            className="w-full min-h-[44px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-sm font-bold outline-none focus:border-[#FF1457]"
                        />
                        <div className="flex gap-2">
                            <button type="button" onClick={() => setShowFolderModal(false)} className="flex-1 min-h-[42px] bg-[#453745] text-white font-bold rounded-xl text-xs cursor-pointer">
                                {t.cancel}
                            </button>
                            <button type="submit" className="flex-1 min-h-[42px] bg-[#FF1457] text-white font-black rounded-xl text-xs cursor-pointer">
                                {t.save}
                            </button>
                        </div>
                    </form>
                </div>
                </ModalPortal>
            )}

            {/* ============================================================== */}
            {/* MODAL 3: CRIAR NOVA TAG                                        */}
            {/* ============================================================== */}
            {showTagModal && (
                <ModalPortal>
                <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                    <form onSubmit={handleSaveNewTag} className="bg-[#35313B] p-5 rounded-2xl border-2 border-[#FF1457]/60 shadow-2xl max-w-sm w-full space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-black text-white text-sm uppercase flex items-center gap-1.5">
                                <Tag size={16} className="text-[#FF1457]" /> {t.bardNewTag}
                            </h3>
                            <button type="button" aria-label="Close" onClick={() => setShowTagModal(false)} className="p-1 text-gray-400 hover:text-white cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>
                        <input
                            type="text"
                            required
                            autoFocus
                            placeholder={lang === 'pt' ? 'Ex: Combate, Taverna, Chuva, Chefe...' : 'e.g., Combat, Tavern, Rain, Boss...'}
                            value={tagNameInput}
                            onChange={e => setTagNameInput(e.target.value)}
                            className="w-full min-h-[44px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-sm font-bold outline-none focus:border-[#FF1457]"
                        />
                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1.5 block">
                                {lang === 'pt' ? 'Cor da Tag' : 'Tag Color'}
                            </label>
                            <div className="grid grid-cols-3 gap-1.5">
                                {BARD_TAG_COLORS.map(c => (
                                    <button
                                        key={c.id}
                                        type="button"
                                        onClick={() => setTagColorInput(c.id)}
                                        className={`min-h-[34px] rounded-lg text-[11px] font-bold border cursor-pointer ${
                                            tagColorInput === c.id ? c.active : c.pill
                                        }`}
                                    >
                                        {lang === 'pt' ? c.labelPt : c.labelEn}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button type="button" onClick={() => setShowTagModal(false)} className="flex-1 min-h-[42px] bg-[#453745] text-white font-bold rounded-xl text-xs cursor-pointer">
                                {t.cancel}
                            </button>
                            <button type="submit" className="flex-1 min-h-[42px] bg-[#FF1457] text-white font-black rounded-xl text-xs cursor-pointer">
                                {t.save}
                            </button>
                        </div>
                    </form>
                </div>
                </ModalPortal>
            )}

            {/* ============================================================== */}
            {/* MODAL 4: EDITAR ÁUDIO (NOME, PASTA, TAGS, LOOP)                */}
            {/* ============================================================== */}
            {editingTrack && (
                <ModalPortal>
                <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                    <form
                        onSubmit={handleSaveEditTrack}
                        className="bg-[#35313B] p-5 rounded-2xl border-2 border-[#FF1457]/60 shadow-2xl max-w-md w-full space-y-4 max-h-[88dvh] overflow-y-auto overscroll-contain"
                    >
                        <div className="flex items-center justify-between border-b border-[#453745] pb-3">
                            <h3 className="font-black text-white text-sm uppercase flex items-center gap-1.5">
                                <Edit3 size={15} className="text-[#FF1457]" /> {t.bardEditTrack}
                            </h3>
                            <button type="button" aria-label="Close" onClick={() => setEditingTrack(null)} className="p-1 text-gray-400 hover:text-white cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.name}</label>
                            <input
                                type="text"
                                required
                                value={editTrackName}
                                onChange={e => setEditTrackName(e.target.value)}
                                className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                            />
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.bardMoveToFolder}</label>
                            <select
                                value={editTrackFolderId}
                                onChange={e => setEditTrackFolderId(e.target.value)}
                                className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                            >
                                <option value="">{t.bardNoFolder}</option>
                                {bardFolders.map(f => (
                                    <option key={f.id} value={f.id}>{f.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs text-gray-400 font-semibold block">{t.bardManageTags}</label>
                            <div className="flex flex-wrap gap-1.5">
                                {bardTags.map(tag => {
                                    const active = editTrackTagIds.includes(tag.id);
                                    const style = getTagColorClasses(tag.color);
                                    return (
                                        <button
                                            key={tag.id}
                                            type="button"
                                            onClick={() => setEditTrackTagIds(prev => (active ? prev.filter(id => id !== tag.id) : [...prev, tag.id]))}
                                            className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                                active ? style.active : style.pill
                                            }`}
                                        >
                                            {active ? '✓ ' : ''}#{tag.name}
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="flex gap-1.5">
                                <input
                                    type="text"
                                    placeholder={lang === 'pt' ? '+ Criar nova tag rápida...' : '+ Create quick tag...'}
                                    value={inlineTagInput}
                                    onChange={e => setInlineTagInput(e.target.value)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleCreateInlineTag(setEditTrackTagIds);
                                        }
                                    }}
                                    className="flex-1 min-h-[38px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs outline-none focus:border-[#FF1457]"
                                />
                                <button
                                    type="button"
                                    onClick={() => handleCreateInlineTag(setEditTrackTagIds)}
                                    className="min-h-[38px] px-3 bg-[#453745] hover:bg-[#613C4C] text-white rounded-xl font-bold text-xs cursor-pointer"
                                >
                                    <Plus size={14} />
                                </button>
                            </div>
                        </div>

                        <label className="flex items-center gap-2 text-xs text-gray-200 bg-[#2B2C30] p-3 rounded-xl border border-[#453745] cursor-pointer">
                            <input
                                type="checkbox"
                                checked={editTrackLoop}
                                onChange={e => setEditTrackLoop(e.target.checked)}
                                className="accent-[#FF1457] size-4"
                            />
                            <Repeat size={14} className="text-[#FF1457]" />
                            <span className="font-bold">{lang === 'pt' ? 'Repetir continuamente (Loop)' : 'Repeat continuously (Loop)'}</span>
                        </label>

                        <div className="flex gap-2">
                            <button type="button" onClick={() => setEditingTrack(null)} className="flex-1 min-h-[42px] bg-[#453745] text-white font-bold rounded-xl text-xs cursor-pointer">
                                {t.cancel}
                            </button>
                            <button type="submit" className="flex-1 min-h-[42px] bg-[#FF1457] text-white font-black rounded-xl text-xs cursor-pointer">
                                {t.save}
                            </button>
                        </div>
                    </form>
                </div>
                </ModalPortal>
            )}

            {/* ============================================================== */}
            {/* MODAL 5: CONFIRMAÇÃO DE EXCLUSÃO (ÁUDIO / PASTA / TAG)         */}
            {/* ============================================================== */}
            {confirmDelete && (
                <ModalPortal>
                <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                    <div className="bg-[#35313B] p-5 rounded-2xl border-2 border-[#FF1457]/60 shadow-2xl max-w-sm w-full space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-black text-sm uppercase text-[#FF1457] truncate">
                                {confirmDelete.name}
                            </h3>
                            <button type="button" aria-label="Close" onClick={() => setConfirmDelete(null)} className="p-1 text-gray-400 hover:text-white cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>
                        <p className="text-xs text-gray-300 leading-relaxed">
                            {confirmDelete.type === 'folder'
                                ? t.bardDeleteFolderConfirm
                                : confirmDelete.type === 'tag'
                                    ? t.bardDeleteTagConfirm
                                    : t.bardDeleteTrackConfirm}
                        </p>
                        <div className="flex gap-2">
                            <button type="button" onClick={() => setConfirmDelete(null)} className="flex-1 min-h-[42px] bg-[#453745] text-white font-bold rounded-xl text-xs cursor-pointer">
                                {t.cancel}
                            </button>
                            <button type="button" onClick={handleConfirmDelete} className="flex-1 min-h-[42px] bg-[#FF1457] text-white font-black rounded-xl text-xs cursor-pointer">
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

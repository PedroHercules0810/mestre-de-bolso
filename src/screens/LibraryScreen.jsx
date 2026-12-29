import React, { useState } from 'react';
import {
    BookMarked, FileText, Upload, FolderPlus, Folder, Tag, Search, X,
    Share2, Edit3, Trash2, Check, Plus, Loader2, Bookmark
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { savePdfBlobToDB, getPdfBlobFromDB, deletePdfBlobFromDB } from '../services/db';
import { PdfCanvasViewer } from '../components/PdfCanvasViewer';
import { ModalPortal } from '../components/ModalPortal';
import {
    LIBRARY_TAG_COLORS,
    getLibraryTagColorClasses,
    stripPdfExtension,
    formatPdfSize,
    createLibraryFolder,
    createLibraryTag,
    createLibraryDocMeta,
    removeFolderFromDocs,
    removeTagFromDocs,
    filterLibraryDocs
} from '../utils/libraryUtils';

export const LibraryScreen = () => {
    const {
        t, lang,
        libraryFolders, setLibraryFolders,
        libraryTags, setLibraryTags,
        libraryDocs, setLibraryDocs,
        showToast
    } = useAppContext();

    // Filtros ativos
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFolderId, setActiveFolderId] = useState('all'); // 'all' | 'unassigned' | folderId
    const [selectedTagId, setSelectedTagId] = useState('all'); // 'all' | tagId

    // Visualizador de PDF (Canvas nativo offline com pdfjs-dist)
    const [viewerDoc, setViewerDoc] = useState(null);
    const [viewerBlob, setViewerBlob] = useState(null);
    const [loadingDocId, setLoadingDocId] = useState(null);

    // Modal de Upload
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [pendingFiles, setPendingFiles] = useState([]);
    const [uploadName, setUploadName] = useState('');
    const [uploadFolderId, setUploadFolderId] = useState('');
    const [uploadTagIds, setUploadTagIds] = useState([]);
    const [uploadBookmark, setUploadBookmark] = useState('');
    const [uploadNotes, setUploadNotes] = useState('');
    const [isSavingUpload, setIsSavingUpload] = useState(false);
    const [inlineTagInput, setInlineTagInput] = useState('');

    // Modal de Pasta
    const [showFolderModal, setShowFolderModal] = useState(false);
    const [editingFolderId, setEditingFolderId] = useState(null);
    const [folderNameInput, setFolderNameInput] = useState('');

    // Modal de Tag
    const [showTagModal, setShowTagModal] = useState(false);
    const [tagNameInput, setTagNameInput] = useState('');
    const [tagColorInput, setTagColorInput] = useState('magenta');

    // Modal de Editar Documento
    const [editingDoc, setEditingDoc] = useState(null);
    const [editDocName, setEditDocName] = useState('');
    const [editDocFolderId, setEditDocFolderId] = useState('');
    const [editDocTagIds, setEditDocTagIds] = useState([]);
    const [editDocBookmark, setEditDocBookmark] = useState('');
    const [editDocNotes, setEditDocNotes] = useState('');

    // Modal de Confirmação de Exclusão
    const [confirmDelete, setConfirmDelete] = useState(null); // { type: 'doc'|'folder'|'tag', id, name }

    const closeViewer = () => {
        setViewerBlob(null);
        setViewerDoc(null);
    };

    const handleOpenPdf = async (doc) => {
        if (!doc?.id || loadingDocId === doc.id) return;
        setLoadingDocId(doc.id);
        try {
            const record = await getPdfBlobFromDB(doc.id);
            if (!record?.blob) {
                showToast(t.pdfLoadError);
                return;
            }
            const pdfBlob = record.blob.type === 'application/pdf'
                ? record.blob
                : new Blob([record.blob], { type: 'application/pdf' });
            setViewerBlob(pdfBlob);
            setViewerDoc(doc);
        } catch (err) {
            console.error('Error opening PDF:', err);
            showToast(t.pdfLoadError);
        } finally {
            setLoadingDocId(null);
        }
    };

    const handleDownloadOrOpenExternal = async (doc) => {
        if (!doc?.id) return;
        try {
            let blob = viewerDoc?.id === doc.id && viewerBlob ? viewerBlob : null;
            if (!blob) {
                const record = await getPdfBlobFromDB(doc.id);
                if (!record?.blob) {
                    showToast(t.pdfLoadError);
                    return;
                }
                blob = record.blob.type === 'application/pdf'
                    ? record.blob
                    : new Blob([record.blob], { type: 'application/pdf' });
            }

            const rawFileName = String(doc.fileName || `${doc.name}.pdf`);
            const safeBase = rawFileName.replace(/[\\/:*?"<>|]+/g, '_').replace(/^\.+/, '').trim() || 'documento.pdf';
            const fileName = safeBase.toLowerCase().endsWith('.pdf') ? safeBase : `${safeBase}.pdf`;

            // 1. No Android / Mobile: usa a Web Share API nativa com o arquivo File
            if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined') {
                const pdfFile = new File([blob], fileName, { type: 'application/pdf' });
                if (!navigator.canShare || navigator.canShare({ files: [pdfFile] })) {
                    try {
                        await navigator.share({ files: [pdfFile], title: doc.name });
                        return;
                    } catch (shareErr) {
                        if (shareErr?.name === 'AbortError') return;
                    }
                }
            }

            // 2. Fallback para navegador Desktop
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => {
                try { URL.revokeObjectURL(url); } catch { /* ignore */ }
            }, 10000);
        } catch (err) {
            console.error('Error exporting PDF:', err);
            showToast(t.pdfLoadError);
        }
    };

    const handleSaveViewerBookmark = (pageNum) => {
        if (!viewerDoc) return;
        const parsed = parseInt(pageNum, 10);
        const safePage = !Number.isNaN(parsed) && parsed > 0 ? Math.min(99999, parsed) : null;
        setLibraryDocs(prev => prev.map(d => (d.id === viewerDoc.id ? { ...d, bookmarkPage: safePage } : d)));
        setViewerDoc(prev => (prev ? { ...prev, bookmarkPage: safePage } : prev));
        showToast(
            safePage
                ? (lang === 'pt' ? `Página ${safePage} marcada!` : `Page ${safePage} bookmarked!`)
                : (lang === 'pt' ? 'Marcador limpo.' : 'Bookmark cleared.')
        );
    };

    // --- Upload de PDFs ---
    const openUploadModal = () => {
        setPendingFiles([]);
        setUploadName('');
        setUploadFolderId(activeFolderId !== 'all' && activeFolderId !== 'unassigned' ? activeFolderId : '');
        setUploadTagIds(selectedTagId !== 'all' ? [selectedTagId] : []);
        setUploadBookmark('');
        setUploadNotes('');
        setInlineTagInput('');
        setShowUploadModal(true);
    };

    const handleFileInputChange = (e) => {
        const files = Array.from(e.target.files || []).filter(Boolean);
        setPendingFiles(files);
        if (files.length === 1) {
            setUploadName(stripPdfExtension(files[0].name));
        } else {
            setUploadName('');
        }
    };

    const handleCreateInlineTag = (targetListSetter) => {
        const clean = inlineTagInput.trim();
        if (!clean) return;
        const created = createLibraryTag(clean, LIBRARY_TAG_COLORS[libraryTags.length % LIBRARY_TAG_COLORS.length].id, libraryTags);
        if (!created) return;
        setLibraryTags(prev => (prev.some(tg => tg.id === created.id) ? prev : [...prev, created]));
        targetListSetter(prev => (prev.includes(created.id) ? prev : [...prev, created.id]));
        setInlineTagInput('');
    };

    const handleSaveUpload = async (e) => {
        e.preventDefault();
        if (pendingFiles.length === 0 || isSavingUpload) return;

        setIsSavingUpload(true);
        const createdDocs = [];
        try {
            for (let i = 0; i < pendingFiles.length; i++) {
                const file = pendingFiles[i];
                if (!file || file.size === 0) continue;
                const docName = pendingFiles.length === 1 && uploadName.trim()
                    ? uploadName.trim()
                    : stripPdfExtension(file.name);

                const docMeta = createLibraryDocMeta({
                    name: docName,
                    fileName: file.name,
                    mimeType: file.type || 'application/pdf',
                    size: file.size || 0,
                    folderId: uploadFolderId || null,
                    tags: uploadTagIds,
                    bookmarkPage: pendingFiles.length === 1 ? uploadBookmark : '',
                    notes: pendingFiles.length === 1 ? uploadNotes : ''
                });

                await savePdfBlobToDB(docMeta.id, file, {
                    mimeType: docMeta.mimeType,
                    size: docMeta.size
                });
                createdDocs.push(docMeta);
            }

            if (createdDocs.length > 0) {
                setLibraryDocs(prev => [...createdDocs, ...prev]);
            }
            setShowUploadModal(false);
            setPendingFiles([]);
            setUploadName('');
            showToast(
                createdDocs.length > 1
                    ? (lang === 'pt' ? `${createdDocs.length} PDFs salvos na Biblioteca!` : `${createdDocs.length} PDFs saved to Library!`)
                    : createdDocs.length === 1
                        ? t.pdfSavedToast
                        : (lang === 'pt' ? 'Nenhum arquivo PDF válido selecionado.' : 'No valid PDF file selected.')
            );
        } catch (err) {
            console.error('Error saving PDF:', err);
            if (createdDocs.length > 0) {
                setLibraryDocs(prev => [...createdDocs, ...prev]);
            }
            const isQuota = err?.name === 'QuotaExceededError';
            showToast(
                isQuota
                    ? (lang === 'pt' ? 'Armazenamento cheio no dispositivo.' : 'Device storage is full.')
                    : (lang === 'pt' ? 'Erro ao salvar PDF no aparelho.' : 'Failed to save PDF on device.')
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
            setLibraryFolders(prev => prev.map(f => (f.id === editingFolderId ? { ...f, name: clean } : f)));
        } else {
            const folder = createLibraryFolder(clean, libraryFolders);
            if (folder && !libraryFolders.some(f => f.id === folder.id)) {
                setLibraryFolders(prev => [...prev, folder]);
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
        const created = createLibraryTag(tagNameInput, tagColorInput, libraryTags);
        if (!created) return;
        if (!libraryTags.some(tg => tg.id === created.id)) {
            setLibraryTags(prev => [...prev, created]);
        }
        setShowTagModal(false);
        setTagNameInput('');
        setTagColorInput('magenta');
    };

    // --- Editar Documento ---
    const openEditDocModal = (doc) => {
        setEditingDoc(doc);
        setEditDocName(doc.name || '');
        setEditDocFolderId(doc.folderId || '');
        setEditDocTagIds(Array.isArray(doc.tags) ? [...doc.tags] : []);
        setEditDocBookmark(doc.bookmarkPage ? String(doc.bookmarkPage) : '');
        setEditDocNotes(doc.notes || '');
        setInlineTagInput('');
    };

    const handleSaveEditDoc = (e) => {
        e.preventDefault();
        if (!editingDoc) return;
        const cleanName = editDocName.trim() || editingDoc.name;
        const parsedPage = parseInt(editDocBookmark, 10);
        const safePage = !Number.isNaN(parsedPage) && parsedPage > 0 ? Math.min(99999, parsedPage) : null;

        setLibraryDocs(prev => prev.map(d => (
            d.id === editingDoc.id
                ? {
                    ...d,
                    name: cleanName,
                    folderId: editDocFolderId || null,
                    tags: Array.from(new Set(editDocTagIds)),
                    bookmarkPage: safePage,
                    notes: editDocNotes.trim()
                }
                : d
        )));
        setEditingDoc(null);
        showToast(lang === 'pt' ? 'PDF atualizado!' : 'PDF updated!');
    };

    // --- Exclusão (PDF, Pasta ou Tag) ---
    const handleConfirmDelete = async () => {
        if (!confirmDelete) return;
        const { type, id } = confirmDelete;
        if (type === 'doc') {
            if (viewerDoc?.id === id) closeViewer();
            try {
                await deletePdfBlobFromDB(id);
            } catch (err) {
                console.error('Failed deleting PDF blob:', err);
            }
            setLibraryDocs(prev => prev.filter(d => d.id !== id));
            showToast(lang === 'pt' ? 'PDF excluído.' : 'PDF deleted.');
        } else if (type === 'folder') {
            setLibraryFolders(prev => prev.filter(f => f.id !== id));
            setLibraryDocs(prev => removeFolderFromDocs(prev, id));
            if (activeFolderId === id) setActiveFolderId('all');
            showToast(lang === 'pt' ? 'Pasta excluída.' : 'Folder deleted.');
        } else if (type === 'tag') {
            setLibraryTags(prev => prev.filter(tg => tg.id !== id));
            setLibraryDocs(prev => removeTagFromDocs(prev, id));
            if (selectedTagId === id) setSelectedTagId('all');
            showToast(lang === 'pt' ? 'Tag excluída.' : 'Tag deleted.');
        }
        setConfirmDelete(null);
    };

    const filteredDocs = filterLibraryDocs(libraryDocs, {
        searchQuery,
        folderId: activeFolderId,
        selectedTagId
    });

    const activeFolderObj = libraryFolders.find(f => f.id === activeFolderId) || null;
    const selectedTagObj = libraryTags.find(tg => tg.id === selectedTagId) || null;
    const unassignedCount = libraryDocs.filter(d => !d.folderId).length;

    const getFolderName = (fId) => {
        if (!fId) return null;
        return libraryFolders.find(f => f.id === fId)?.name || null;
    };

    const getDocTagObjects = (tagIds) => {
        if (!Array.isArray(tagIds)) return [];
        return tagIds.map(id => libraryTags.find(tg => tg.id === id)).filter(Boolean);
    };

    return (
        <div className="p-4 pb-12 max-w-lg mx-auto space-y-4 animate-in fade-in">
            {/* Ações Principais */}
            <div className="space-y-2">
                <button
                    type="button"
                    onClick={openUploadModal}
                    className="w-full min-h-[48px] bg-[#FF1457] hover:bg-[#e5124e] active:scale-[0.99] text-white font-bold py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 text-sm transition-all cursor-pointer"
                >
                    <Upload size={18} /> {t.pdfUploadBtn}
                </button>

                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={openCreateFolderModal}
                        className="min-h-[42px] bg-[#35313B] hover:bg-[#453745] border border-[#453745] text-gray-200 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        <FolderPlus size={15} className="text-[#FF1457]" /> {t.pdfNewFolder}
                    </button>
                    <button
                        type="button"
                        onClick={() => { setTagNameInput(''); setTagColorInput('magenta'); setShowTagModal(true); }}
                        className="min-h-[42px] bg-[#35313B] hover:bg-[#453745] border border-[#453745] text-gray-200 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        <Tag size={15} className="text-[#FF1457]" /> {t.pdfNewTag}
                    </button>
                </div>
            </div>

            {/* Pastas da Biblioteca */}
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
                        {t.pdfAllFolders} ({libraryDocs.length})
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
                        {t.pdfNoFolder} ({unassignedCount})
                    </button>
                    {libraryFolders.map(folder => {
                        const count = libraryDocs.filter(d => d.folderId === folder.id).length;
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
                <div className="relative flex items-center">
                    <Search size={16} className="absolute left-3 text-gray-400 pointer-events-none" />
                    <input
                        type="text"
                        placeholder={t.pdfSearchPlaceholder}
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

                {/* Lista Clicável de Tags */}
                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase text-gray-400 flex items-center gap-1">
                            <Tag size={11} className="text-[#FF1457]" /> {t.pdfManageTags} ({libraryTags.length})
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
                            {t.pdfAllTags}
                        </button>
                        {libraryTags.map(tag => {
                            const active = selectedTagId === tag.id;
                            const style = getLibraryTagColorClasses(tag.color);
                            const count = libraryDocs.filter(d => Array.isArray(d.tags) && d.tags.includes(tag.id)).length;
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
                            <Plus size={12} /> {t.pdfNewTag}
                        </button>
                    </div>
                </div>
            </div>

            {/* Lista de PDFs */}
            {filteredDocs.length === 0 ? (
                <div className="bg-[#35313B] p-8 rounded-2xl border border-[#453745] border-dashed text-center space-y-3">
                    <div className="size-12 mx-auto rounded-2xl bg-[#2B2C30] border border-[#FF1457]/40 flex items-center justify-center text-[#FF1457]">
                        <BookMarked size={24} />
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed max-w-xs mx-auto text-pretty">
                        {libraryDocs.length === 0
                            ? t.pdfNoDocs
                            : (lang === 'pt' ? 'Nenhum PDF encontrado com os filtros atuais.' : 'No PDFs match the current filters.')}
                    </p>
                    {libraryDocs.length === 0 && (
                        <button
                            type="button"
                            onClick={openUploadModal}
                            className="min-h-[42px] px-5 bg-[#FF1457] text-white font-bold text-xs rounded-xl inline-flex items-center gap-1.5 shadow cursor-pointer"
                        >
                            <Upload size={15} /> {t.pdfUploadBtn}
                        </button>
                    )}
                </div>
            ) : (
                <div className="space-y-2.5">
                    {filteredDocs.map(doc => {
                        const folderName = getFolderName(doc.folderId);
                        const docTags = getDocTagObjects(doc.tags);
                        const isLoading = loadingDocId === doc.id;

                        return (
                            <div
                                key={doc.id}
                                className="bg-[#35313B] rounded-2xl border border-[#453745] hover:border-[#FF1457]/50 transition-colors overflow-hidden shadow-md"
                            >
                                <div className="p-3.5 space-y-2">
                                    <div className="flex items-start gap-3">
                                        <button
                                            type="button"
                                            aria-label={t.pdfOpenBtn}
                                            onClick={() => handleOpenPdf(doc)}
                                            className="size-11 rounded-xl bg-[#2B2C30] hover:bg-[#FF1457] text-[#FF1457] hover:text-white border border-[#FF1457]/40 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                                        >
                                            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <FileText size={19} />}
                                        </button>

                                        <div className="min-w-0 flex-1 space-y-1">
                                            <button
                                                type="button"
                                                onClick={() => handleOpenPdf(doc)}
                                                className="text-left w-full cursor-pointer"
                                            >
                                                <h3 className="font-bold text-white text-sm leading-snug hover:text-[#FF1457] transition-colors truncate">
                                                    {doc.name}
                                                </h3>
                                            </button>

                                            <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-gray-400 tabular-nums">
                                                {folderName && (
                                                    <span className="inline-flex items-center gap-1 bg-[#2B2C30] text-gray-300 px-2 py-0.5 rounded-md border border-[#453745]">
                                                        <Folder size={10} className="text-[#FF1457]" /> {folderName}
                                                    </span>
                                                )}
                                                {doc.bookmarkPage && (
                                                    <span className="inline-flex items-center gap-1 bg-amber-500/15 text-amber-300 px-2 py-0.5 rounded-md border border-amber-500/30 font-bold">
                                                        <Bookmark size={10} /> {lang === 'pt' ? `Pág. ${doc.bookmarkPage}` : `Pg. ${doc.bookmarkPage}`}
                                                    </span>
                                                )}
                                                {doc.size > 0 && <span>{formatPdfSize(doc.size)}</span>}
                                            </div>

                                            {docTags.length > 0 && (
                                                <div className="flex flex-wrap gap-1 pt-0.5">
                                                    {docTags.map(tg => {
                                                        const style = getLibraryTagColorClasses(tg.color);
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

                                            {doc.notes && (
                                                <p className="text-[11px] text-gray-400 bg-[#2B2C30]/70 px-2.5 py-1.5 rounded-lg border border-[#453745]/70 line-clamp-2 leading-snug">
                                                    {doc.notes}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Barra de Ações do PDF */}
                                <div className="px-3 pb-3 pt-1.5 border-t border-[#453745]/60 bg-[#2B2C30]/50 flex items-center justify-between gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleOpenPdf(doc)}
                                        className="flex-1 min-h-[38px] bg-[#FF1457]/15 hover:bg-[#FF1457] text-[#FF1457] hover:text-white border border-[#FF1457]/40 rounded-xl px-3 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                        <FileText size={13} /> {t.pdfOpenBtn}
                                    </button>

                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            aria-label={t.pdfDownloadBtn}
                                            title={t.pdfDownloadBtn}
                                            onClick={() => handleDownloadOrOpenExternal(doc)}
                                            className="size-9 bg-[#35313B] hover:bg-[#453745] text-gray-300 hover:text-white rounded-xl border border-[#453745] flex items-center justify-center cursor-pointer"
                                        >
                                            <Share2 size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={t.pdfEditDoc}
                                            title={t.pdfEditDoc}
                                            onClick={() => openEditDocModal(doc)}
                                            className="size-9 bg-[#35313B] hover:bg-[#453745] text-gray-300 hover:text-white rounded-xl border border-[#453745] flex items-center justify-center cursor-pointer"
                                        >
                                            <Edit3 size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="Delete PDF"
                                            onClick={() => setConfirmDelete({ type: 'doc', id: doc.id, name: doc.name })}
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

            {/* ============================================================== */}
            {/* VISUALIZADOR DE PDF EM TELA CHEIA (CANVAS NATIVO OFFLINE)      */}
            {/* ============================================================== */}
            {viewerDoc && viewerBlob && (
                <PdfCanvasViewer
                    doc={viewerDoc}
                    pdfBlob={viewerBlob}
                    onClose={closeViewer}
                    onSaveBookmark={handleSaveViewerBookmark}
                    onShareOrDownload={() => handleDownloadOrOpenExternal(viewerDoc)}
                    lang={lang}
                    t={t}
                />
            )}

            {/* ============================================================== */}
            {/* MODAL 1: ENVIAR PDF(S)                                         */}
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
                                <Upload size={16} className="text-[#FF1457]" /> {t.pdfUploadBtn}
                            </h3>
                            <button type="button" aria-label="Close" onClick={() => setShowUploadModal(false)} className="p-1.5 text-gray-400 hover:text-white cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1.5 block">
                                {lang === 'pt' ? 'Selecione um ou mais arquivos PDF (Livros, Fichas, Aventuras...)' : 'Select one or more PDF files (Books, Sheets, Adventures...)'}
                            </label>
                            <input
                                type="file"
                                accept="application/pdf,.pdf"
                                multiple
                                required
                                onChange={handleFileInputChange}
                                className="w-full text-xs text-gray-300 bg-[#2B2C30] border border-[#453745] rounded-xl p-2.5 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#FF1457] file:text-white cursor-pointer"
                            />
                            {pendingFiles.length > 0 && (
                                <p className="text-[11px] text-emerald-400 font-bold mt-1.5">
                                    {pendingFiles.length === 1
                                        ? `${pendingFiles[0].name} (${formatPdfSize(pendingFiles[0].size)})`
                                        : (lang === 'pt' ? `${pendingFiles.length} arquivos selecionados` : `${pendingFiles.length} files selected`)}
                                </p>
                            )}
                        </div>

                        {pendingFiles.length <= 1 && (
                            <div>
                                <label className="text-xs text-gray-400 font-semibold mb-1 block">
                                    {lang === 'pt' ? 'Título do Livro / PDF' : 'Book / PDF Title'}
                                </label>
                                <input
                                    type="text"
                                    placeholder={lang === 'pt' ? 'Ex: Livro do Jogador 2024, Ficha do Kaelen...' : 'e.g., Player’s Handbook 2024, Kaelen Sheet...'}
                                    value={uploadName}
                                    onChange={e => setUploadName(e.target.value)}
                                    className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                                />
                            </div>
                        )}

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.pdfMoveToFolder}</label>
                            <select
                                value={uploadFolderId}
                                onChange={e => setUploadFolderId(e.target.value)}
                                className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                            >
                                <option value="">{t.pdfNoFolder}</option>
                                {libraryFolders.map(f => (
                                    <option key={f.id} value={f.id}>{f.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Seleção & Criação Rápida de Tags */}
                        <div className="space-y-2">
                            <label className="text-xs text-gray-400 font-semibold block">{t.pdfManageTags}</label>
                            <div className="flex flex-wrap gap-1.5">
                                {libraryTags.map(tag => {
                                    const active = uploadTagIds.includes(tag.id);
                                    const style = getLibraryTagColorClasses(tag.color);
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

                        {pendingFiles.length <= 1 && (
                            <>
                                <div>
                                    <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.pdfBookmarkPage} ({lang === 'pt' ? 'Opcional' : 'Optional'})</label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={99999}
                                        placeholder="Ex: 14"
                                        value={uploadBookmark}
                                        onChange={e => setUploadBookmark(e.target.value)}
                                        className="w-full min-h-[40px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                                    />
                                </div>

                                <div>
                                    <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.pdfNotesLabel}</label>
                                    <textarea
                                        rows={2}
                                        placeholder={lang === 'pt' ? 'Ex: Regras de viagem p.112, Tabela de tesouros p.135...' : 'e.g., Travel rules p.112, Treasure table p.135...'}
                                        value={uploadNotes}
                                        onChange={e => setUploadNotes(e.target.value)}
                                        className="w-full bg-[#2B2C30] border border-[#453745] text-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#FF1457]"
                                    />
                                </div>
                            </>
                        )}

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
                                {editingFolderId ? (lang === 'pt' ? 'Renomear Pasta' : 'Rename Folder') : t.pdfNewFolder}
                            </h3>
                            <button type="button" aria-label="Close" onClick={() => setShowFolderModal(false)} className="p-1 text-gray-400 hover:text-white cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>
                        <input
                            type="text"
                            required
                            autoFocus
                            placeholder={lang === 'pt' ? 'Ex: Livros Base, Aventuras, Fichas...' : 'e.g., Core Books, Adventures, Sheets...'}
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
                                <Tag size={16} className="text-[#FF1457]" /> {t.pdfNewTag}
                            </h3>
                            <button type="button" aria-label="Close" onClick={() => setShowTagModal(false)} className="p-1 text-gray-400 hover:text-white cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>
                        <input
                            type="text"
                            required
                            autoFocus
                            placeholder={lang === 'pt' ? 'Ex: Regras, Ficha, Campanha, Homebrew...' : 'e.g., Rules, Sheet, Campaign, Homebrew...'}
                            value={tagNameInput}
                            onChange={e => setTagNameInput(e.target.value)}
                            className="w-full min-h-[44px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-sm font-bold outline-none focus:border-[#FF1457]"
                        />
                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1.5 block">
                                {lang === 'pt' ? 'Cor da Tag' : 'Tag Color'}
                            </label>
                            <div className="grid grid-cols-3 gap-1.5">
                                {LIBRARY_TAG_COLORS.map(c => (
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
            {/* MODAL 4: EDITAR PDF (TÍTULO, PASTA, TAGS, PÁGINA E NOTAS)      */}
            {/* ============================================================== */}
            {editingDoc && (
                <ModalPortal>
                <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
                    <form
                        onSubmit={handleSaveEditDoc}
                        className="bg-[#35313B] p-5 rounded-2xl border-2 border-[#FF1457]/60 shadow-2xl max-w-md w-full space-y-4 max-h-[88dvh] overflow-y-auto overscroll-contain"
                    >
                        <div className="flex items-center justify-between border-b border-[#453745] pb-3">
                            <h3 className="font-black text-white text-sm uppercase flex items-center gap-1.5">
                                <Edit3 size={15} className="text-[#FF1457]" /> {t.pdfEditDoc}
                            </h3>
                            <button type="button" aria-label="Close" onClick={() => setEditingDoc(null)} className="p-1 text-gray-400 hover:text-white cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.name}</label>
                            <input
                                type="text"
                                required
                                value={editDocName}
                                onChange={e => setEditDocName(e.target.value)}
                                className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                            />
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.pdfMoveToFolder}</label>
                            <select
                                value={editDocFolderId}
                                onChange={e => setEditDocFolderId(e.target.value)}
                                className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                            >
                                <option value="">{t.pdfNoFolder}</option>
                                {libraryFolders.map(f => (
                                    <option key={f.id} value={f.id}>{f.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs text-gray-400 font-semibold block">{t.pdfManageTags}</label>
                            <div className="flex flex-wrap gap-1.5">
                                {libraryTags.map(tag => {
                                    const active = editDocTagIds.includes(tag.id);
                                    const style = getLibraryTagColorClasses(tag.color);
                                    return (
                                        <button
                                            key={tag.id}
                                            type="button"
                                            onClick={() => setEditDocTagIds(prev => (active ? prev.filter(id => id !== tag.id) : [...prev, tag.id]))}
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
                                            handleCreateInlineTag(setEditDocTagIds);
                                        }
                                    }}
                                    className="flex-1 min-h-[38px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs outline-none focus:border-[#FF1457]"
                                />
                                <button
                                    type="button"
                                    onClick={() => handleCreateInlineTag(setEditDocTagIds)}
                                    className="min-h-[38px] px-3 bg-[#453745] hover:bg-[#613C4C] text-white rounded-xl font-bold text-xs cursor-pointer"
                                >
                                    <Plus size={14} />
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.pdfBookmarkPage}</label>
                            <input
                                type="number"
                                min={1}
                                max={99999}
                                placeholder="Ex: 42"
                                value={editDocBookmark}
                                onChange={e => setEditDocBookmark(e.target.value)}
                                className="w-full min-h-[40px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                            />
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.pdfNotesLabel}</label>
                            <textarea
                                rows={3}
                                value={editDocNotes}
                                onChange={e => setEditDocNotes(e.target.value)}
                                className="w-full bg-[#2B2C30] border border-[#453745] text-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#FF1457]"
                            />
                        </div>

                        <div className="flex gap-2">
                            <button type="button" onClick={() => setEditingDoc(null)} className="flex-1 min-h-[42px] bg-[#453745] text-white font-bold rounded-xl text-xs cursor-pointer">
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
            {/* MODAL 5: CONFIRMAÇÃO DE EXCLUSÃO (PDF / PASTA / TAG)           */}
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
                                ? t.pdfDeleteFolderConfirm
                                : confirmDelete.type === 'tag'
                                    ? t.pdfDeleteTagConfirm
                                    : t.pdfDeleteDocConfirm}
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

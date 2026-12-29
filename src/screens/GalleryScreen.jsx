import React, { useState, useRef, useEffect } from 'react';
import {
    Image, Upload, FolderPlus, Folder, Tag, Search, X, Link2,
    Edit3, Trash2, Check, Plus, Loader2, ZoomIn, ZoomOut, RotateCcw
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { ModalPortal } from '../components/ModalPortal';
import { saveImageBlobToDB, getImageBlobFromDB, deleteImageBlobFromDB } from '../services/db';
import { safeText } from '../utils/helpers';
import { normalizeForSearch, translateName, translateSpellName } from '../utils/translators';
import {
    GALLERY_TAG_COLORS,
    LINK_ENTITY_TYPES,
    getGalleryTagColorClasses,
    getLinkTypeLabel,
    stripImageExtension,
    formatImageSize,
    createGalleryFolder,
    createGalleryTag,
    createGalleryImageMeta,
    removeFolderFromImages,
    removeTagFromImages,
    filterGalleryImages
} from '../utils/galleryUtils';

/**
 * Seletor reutilizável para vincular uma imagem a Fichas, Monstros, Itens ou Magias
 * com pesquisa instantânea bilíngue sem acentos.
 */
const EntityLinkSelector = ({
    links = [],
    onChangeLinks,
    characters = [],
    monsters = [],
    items = [],
    spells = [],
    lang = 'pt'
}) => {
    const [activeType, setActiveType] = useState('character');
    const [search, setSearch] = useState('');

    const normQuery = normalizeForSearch(search);

    const buildCandidates = () => {
        if (activeType === 'character') {
            return characters.map(c => ({
                type: 'character',
                id: String(c.id),
                label: c.name || 'Sem Nome',
                searchKey: normalizeForSearch(c.name)
            }));
        }
        if (activeType === 'monster') {
            return monsters.map(m => {
                const raw = safeText(m.name);
                const loc = translateName(raw, lang);
                const pt = translateName(raw, 'pt');
                return {
                    type: 'monster',
                    id: String(m.slug),
                    label: loc,
                    searchKey: `${normalizeForSearch(raw)} ${normalizeForSearch(pt)}`
                };
            });
        }
        if (activeType === 'item') {
            return items.map(it => {
                const raw = safeText(it.name);
                const loc = translateName(raw, lang);
                const pt = translateName(raw, 'pt');
                return {
                    type: 'item',
                    id: String(it.slug),
                    label: loc,
                    searchKey: `${normalizeForSearch(raw)} ${normalizeForSearch(pt)}`
                };
            });
        }
        return spells.map(sp => {
            const raw = safeText(sp.name);
            const loc = translateSpellName(raw, lang);
            const pt = translateSpellName(raw, 'pt');
            return {
                type: 'spell',
                id: String(sp.slug),
                label: loc,
                searchKey: `${normalizeForSearch(raw)} ${normalizeForSearch(pt)}`
            };
        });
    };

    const allCandidates = buildCandidates();
    const shouldShowList = activeType === 'character' || normQuery.length > 0;
    const filteredCandidates = shouldShowList
        ? allCandidates
            .filter(c => !normQuery || c.searchKey.includes(normQuery))
            .slice(0, 18)
        : [];

    const isLinked = (type, id) => links.some(l => l.type === type && l.id === id);

    const handleToggleCandidate = (cand) => {
        if (isLinked(cand.type, cand.id)) {
            onChangeLinks(links.filter(l => !(l.type === cand.type && l.id === cand.id)));
        } else {
            onChangeLinks([...links, { type: cand.type, id: cand.id, label: cand.label }]);
        }
    };

    return (
        <div className="space-y-2 bg-[#2B2C30] p-3 rounded-xl border border-[#453745]">
            {/* Abas de tipo: Ficha | Monstro | Item | Magia */}
            <div className="grid grid-cols-4 gap-1">
                {LINK_ENTITY_TYPES.map(tp => {
                    const active = activeType === tp.id;
                    return (
                        <button
                            key={tp.id}
                            type="button"
                            onClick={() => { setActiveType(tp.id); setSearch(''); }}
                            className={`min-h-[34px] px-1.5 rounded-lg text-[10px] font-black uppercase border transition-colors cursor-pointer ${
                                active
                                    ? 'bg-[#FF1457] border-[#FF1457] text-white'
                                    : 'bg-[#35313B] border-[#453745] text-gray-300 hover:text-white'
                            }`}
                        >
                            {lang === 'pt' ? tp.pluralPt : tp.pluralEn}
                        </button>
                    );
                })}
            </div>

            {/* Busca da entidade */}
            <div className="relative flex items-center">
                <Search size={14} className="absolute left-2.5 text-gray-400 pointer-events-none" />
                <input
                    type="text"
                    placeholder={
                        lang === 'pt'
                            ? `Pesquisar ${getLinkTypeLabel(activeType, 'pt').toLowerCase()} para vincular...`
                            : `Search ${getLinkTypeLabel(activeType, 'en').toLowerCase()} to link...`
                    }
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full min-h-[38px] bg-[#35313B] border border-[#453745] text-white rounded-lg pl-8 pr-8 text-xs outline-none focus:border-[#FF1457]"
                />
                {search && (
                    <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => setSearch('')}
                        className="absolute right-2 p-1 text-gray-400 hover:text-white cursor-pointer"
                    >
                        <X size={13} />
                    </button>
                )}
            </div>

            {/* Resultados */}
            {shouldShowList ? (
                filteredCandidates.length > 0 ? (
                    <div className="max-h-40 overflow-y-auto divide-y divide-[#453745]/50 bg-[#35313B] rounded-lg border border-[#453745]">
                        {filteredCandidates.map(cand => {
                            const active = isLinked(cand.type, cand.id);
                            return (
                                <button
                                    key={`${cand.type}-${cand.id}`}
                                    type="button"
                                    onClick={() => handleToggleCandidate(cand)}
                                    className={`w-full min-h-[36px] px-2.5 py-1.5 text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                        active ? 'bg-[#FF1457]/15 text-white font-bold' : 'text-gray-300 hover:bg-[#453745]/50'
                                    }`}
                                >
                                    <span className="truncate">{cand.label}</span>
                                    <span className={`shrink-0 text-[10px] font-black px-1.5 py-0.5 rounded ${
                                        active ? 'bg-[#FF1457] text-white' : 'bg-[#2B2C30] text-[#FF1457]'
                                    }`}>
                                        {active ? '✓' : '+'}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <p className="text-[11px] text-gray-500 text-center py-2">
                        {lang === 'pt' ? 'Nenhum registro encontrado.' : 'No entries found.'}
                    </p>
                )
            ) : (
                <p className="text-[10px] text-gray-500 px-1">
                    {lang === 'pt'
                        ? `Digite para pesquisar entre ${allCandidates.length} registros disponíveis.`
                        : `Type to search among ${allCandidates.length} available entries.`}
                </p>
            )}

            {/* Chips dos Vínculos Selecionados */}
            {links.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                    {links.map(lk => (
                        <span
                            key={`${lk.type}-${lk.id}`}
                            className="bg-[#35313B] text-white text-[10px] font-bold px-2 py-1 rounded-lg border border-[#FF1457]/40 inline-flex items-center gap-1"
                        >
                            <span className="text-[#FF1457] uppercase">{getLinkTypeLabel(lk.type, lang)}:</span>
                            <span className="max-w-[140px] truncate">{lk.label}</span>
                            <button
                                type="button"
                                aria-label="Remove link"
                                onClick={() => onChangeLinks(links.filter(l => !(l.type === lk.type && l.id === lk.id)))}
                                className="text-gray-400 hover:text-[#FF1457] cursor-pointer"
                            >
                                <X size={11} />
                            </button>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
};

export const GalleryScreen = () => {
    const {
        t, lang,
        galleryFolders, setGalleryFolders,
        galleryTags, setGalleryTags,
        galleryImages, setGalleryImages,
        characters, monsters, items, spells,
        showToast
    } = useAppContext();

    // Filtros ativos
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFolderId, setActiveFolderId] = useState('all'); // 'all' | 'unassigned' | folderId
    const [selectedTagId, setSelectedTagId] = useState('all'); // 'all' | tagId

    // Cache de ObjectURLs para miniaturas + Lightbox
    const urlsRef = useRef({});
    const [urlsMap, setUrlsMap] = useState({});
    const [lightboxImg, setLightboxImg] = useState(null);
    const [lightboxZoom, setLightboxZoom] = useState(1);

    // Modal de Upload
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [pendingFiles, setPendingFiles] = useState([]);
    const [uploadName, setUploadName] = useState('');
    const [uploadFolderId, setUploadFolderId] = useState('');
    const [uploadTagIds, setUploadTagIds] = useState([]);
    const [uploadNotes, setUploadNotes] = useState('');
    const [uploadLinks, setUploadLinks] = useState([]);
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

    // Modal de Editar Imagem + Vínculos
    const [editingImg, setEditingImg] = useState(null);
    const [editImgName, setEditImgName] = useState('');
    const [editImgFolderId, setEditImgFolderId] = useState('');
    const [editImgTagIds, setEditImgTagIds] = useState([]);
    const [editImgNotes, setEditImgNotes] = useState('');
    const [editImgLinks, setEditImgLinks] = useState([]);

    // Modal de Confirmação de Exclusão
    const [confirmDelete, setConfirmDelete] = useState(null);

    const imageIdsKey = galleryImages.map(i => i.id).join(',');

    // Carrega miniaturas do IndexedDB sob demanda
    useEffect(() => {
        let cancelled = false;
        const loadThumbnails = async () => {
            const newlyLoaded = {};
            for (const img of galleryImages) {
                if (!img?.id || urlsRef.current[img.id]) continue;
                try {
                    const rec = await getImageBlobFromDB(img.id);
                    if (cancelled) return;
                    if (rec?.blob) {
                        const url = URL.createObjectURL(rec.blob);
                        urlsRef.current[img.id] = url;
                        newlyLoaded[img.id] = url;
                    }
                } catch {
                    // ignore missing blob
                }
            }
            if (!cancelled && Object.keys(newlyLoaded).length > 0) {
                setUrlsMap(prev => ({ ...prev, ...newlyLoaded }));
            }
        };

        if (galleryImages.length > 0) {
            loadThumbnails();
        }
        return () => { cancelled = true; };
    }, [imageIdsKey]); // eslint-disable-line react-hooks/exhaustive-deps

    // Limpeza de memória ao sair da tela
    useEffect(() => {
        const ref = urlsRef;
        return () => {
            Object.values(ref.current).forEach(u => {
                try { URL.revokeObjectURL(u); } catch { /* ignore */ }
            });
            ref.current = {};
        };
    }, []);

    // --- Upload de Imagens ---
    const openUploadModal = () => {
        setPendingFiles([]);
        setUploadName('');
        setUploadFolderId(activeFolderId !== 'all' && activeFolderId !== 'unassigned' ? activeFolderId : '');
        setUploadTagIds(selectedTagId !== 'all' ? [selectedTagId] : []);
        setUploadNotes('');
        setUploadLinks([]);
        setInlineTagInput('');
        setShowUploadModal(true);
    };

    const handleFileInputChange = (e) => {
        const rawFiles = Array.from(e.target.files || []).filter(Boolean);
        // Bloqueia SVG (risco de script embutido) e arquivos vazios
        const safeFiles = rawFiles.filter(f => {
            const mime = String(f.type || '').toLowerCase();
            const ext = String(f.name || '').toLowerCase();
            if (mime === 'image/svg+xml' || ext.endsWith('.svg')) return false;
            return f.size > 0 && (!mime || mime.startsWith('image/'));
        });
        if (safeFiles.length < rawFiles.length) {
            showToast(lang === 'pt' ? 'Use imagens PNG, JPG, WEBP ou GIF (SVG bloqueado por segurança).' : 'Use PNG, JPG, WEBP, or GIF images (SVG blocked for security).');
        }
        setPendingFiles(safeFiles);
        if (safeFiles.length === 1) {
            setUploadName(stripImageExtension(safeFiles[0].name));
        } else {
            setUploadName('');
        }
    };

    const handleCreateInlineTag = (targetListSetter) => {
        const clean = inlineTagInput.trim();
        if (!clean) return;
        const created = createGalleryTag(clean, GALLERY_TAG_COLORS[galleryTags.length % GALLERY_TAG_COLORS.length].id, galleryTags);
        if (!created) return;
        setGalleryTags(prev => (prev.some(tg => tg.id === created.id) ? prev : [...prev, created]));
        targetListSetter(prev => (prev.includes(created.id) ? prev : [...prev, created.id]));
        setInlineTagInput('');
    };

    const handleSaveUpload = async (e) => {
        e.preventDefault();
        if (pendingFiles.length === 0 || isSavingUpload) return;

        setIsSavingUpload(true);
        const createdImages = [];
        const newUrls = {};
        try {
            for (let i = 0; i < pendingFiles.length; i++) {
                const file = pendingFiles[i];
                if (!file || file.size === 0) continue;
                const imgName = pendingFiles.length === 1 && uploadName.trim()
                    ? uploadName.trim()
                    : stripImageExtension(file.name);

                const imgMeta = createGalleryImageMeta({
                    name: imgName,
                    fileName: file.name,
                    mimeType: file.type || 'image/png',
                    size: file.size || 0,
                    folderId: uploadFolderId || null,
                    tags: uploadTagIds,
                    notes: pendingFiles.length === 1 ? uploadNotes : '',
                    links: uploadLinks
                });

                await saveImageBlobToDB(imgMeta.id, file, {
                    mimeType: imgMeta.mimeType,
                    size: imgMeta.size
                });
                const url = URL.createObjectURL(file);
                urlsRef.current[imgMeta.id] = url;
                newUrls[imgMeta.id] = url;
                createdImages.push(imgMeta);
            }

            if (createdImages.length > 0) {
                setUrlsMap(prev => ({ ...prev, ...newUrls }));
                setGalleryImages(prev => [...createdImages, ...prev]);
            }
            setShowUploadModal(false);
            setPendingFiles([]);
            setUploadName('');
            showToast(
                createdImages.length > 1
                    ? (lang === 'pt' ? `${createdImages.length} imagens salvas!` : `${createdImages.length} images saved!`)
                    : t.gallerySavedToast
            );
        } catch (err) {
            console.error('Error saving gallery image:', err);
            if (createdImages.length > 0) {
                setUrlsMap(prev => ({ ...prev, ...newUrls }));
                setGalleryImages(prev => [...createdImages, ...prev]);
            }
            const isQuota = err?.name === 'QuotaExceededError';
            showToast(
                isQuota
                    ? (lang === 'pt' ? 'Armazenamento cheio no dispositivo.' : 'Device storage is full.')
                    : (lang === 'pt' ? 'Erro ao salvar imagem no aparelho.' : 'Failed to save image on device.')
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
            setGalleryFolders(prev => prev.map(f => (f.id === editingFolderId ? { ...f, name: clean } : f)));
        } else {
            const folder = createGalleryFolder(clean, galleryFolders);
            if (folder && !galleryFolders.some(f => f.id === folder.id)) {
                setGalleryFolders(prev => [...prev, folder]);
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
        const created = createGalleryTag(tagNameInput, tagColorInput, galleryTags);
        if (!created) return;
        if (!galleryTags.some(tg => tg.id === created.id)) {
            setGalleryTags(prev => [...prev, created]);
        }
        setShowTagModal(false);
        setTagNameInput('');
        setTagColorInput('magenta');
    };

    // --- Editar Imagem & Vínculos ---
    const openEditImageModal = (img) => {
        setEditingImg(img);
        setEditImgName(img.name || '');
        setEditImgFolderId(img.folderId || '');
        setEditImgTagIds(Array.isArray(img.tags) ? [...img.tags] : []);
        setEditImgNotes(img.notes || '');
        setEditImgLinks(Array.isArray(img.links) ? [...img.links] : []);
        setInlineTagInput('');
    };

    const handleSaveEditImage = (e) => {
        e.preventDefault();
        if (!editingImg) return;
        const cleanName = editImgName.trim() || editingImg.name;
        const updated = {
            ...editingImg,
            name: cleanName,
            folderId: editImgFolderId || null,
            tags: Array.from(new Set(editImgTagIds)),
            notes: editImgNotes.trim(),
            links: editImgLinks
        };
        setGalleryImages(prev => prev.map(i => (i.id === editingImg.id ? updated : i)));
        if (lightboxImg?.id === editingImg.id) setLightboxImg(updated);
        setEditingImg(null);
        showToast(lang === 'pt' ? 'Imagem atualizada!' : 'Image updated!');
    };

    // --- Exclusão ---
    const handleConfirmDelete = async () => {
        if (!confirmDelete) return;
        const { type, id } = confirmDelete;
        if (type === 'image') {
            if (lightboxImg?.id === id) setLightboxImg(null);
            if (urlsRef.current[id]) {
                try { URL.revokeObjectURL(urlsRef.current[id]); } catch { /* ignore */ }
                delete urlsRef.current[id];
                setUrlsMap(prev => {
                    const next = { ...prev };
                    delete next[id];
                    return next;
                });
            }
            try {
                await deleteImageBlobFromDB(id);
            } catch (err) {
                console.error('Failed deleting image blob:', err);
            }
            setGalleryImages(prev => prev.filter(i => i.id !== id));
            showToast(lang === 'pt' ? 'Imagem excluída.' : 'Image deleted.');
        } else if (type === 'folder') {
            setGalleryFolders(prev => prev.filter(f => f.id !== id));
            setGalleryImages(prev => removeFolderFromImages(prev, id));
            if (activeFolderId === id) setActiveFolderId('all');
            showToast(lang === 'pt' ? 'Pasta excluída.' : 'Folder deleted.');
        } else if (type === 'tag') {
            setGalleryTags(prev => prev.filter(tg => tg.id !== id));
            setGalleryImages(prev => removeTagFromImages(prev, id));
            if (selectedTagId === id) setSelectedTagId('all');
            showToast(lang === 'pt' ? 'Tag excluída.' : 'Tag deleted.');
        }
        setConfirmDelete(null);
    };

    const filteredImages = filterGalleryImages(galleryImages, {
        searchQuery,
        folderId: activeFolderId,
        selectedTagId
    });

    const activeFolderObj = galleryFolders.find(f => f.id === activeFolderId) || null;
    const selectedTagObj = galleryTags.find(tg => tg.id === selectedTagId) || null;
    const unassignedCount = galleryImages.filter(i => !i.folderId).length;

    const getFolderName = (fId) => (fId ? (galleryFolders.find(f => f.id === fId)?.name || null) : null);
    const getImgTagObjects = (tagIds) => (Array.isArray(tagIds) ? tagIds.map(id => galleryTags.find(tg => tg.id === id)).filter(Boolean) : []);

    return (
        <div className="p-4 pb-12 max-w-lg mx-auto space-y-4 animate-in fade-in">
            {/* Ações Principais */}
            <div className="space-y-2">
                <button
                    type="button"
                    onClick={openUploadModal}
                    className="w-full min-h-[48px] bg-[#FF1457] hover:bg-[#e5124e] active:scale-[0.99] text-white font-bold py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 text-sm transition-all cursor-pointer"
                >
                    <Upload size={18} /> {t.galleryUploadBtn}
                </button>

                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={openCreateFolderModal}
                        className="min-h-[42px] bg-[#35313B] hover:bg-[#453745] border border-[#453745] text-gray-200 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        <FolderPlus size={15} className="text-[#FF1457]" /> {t.galleryNewFolder}
                    </button>
                    <button
                        type="button"
                        onClick={() => { setTagNameInput(''); setTagColorInput('magenta'); setShowTagModal(true); }}
                        className="min-h-[42px] bg-[#35313B] hover:bg-[#453745] border border-[#453745] text-gray-200 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        <Tag size={15} className="text-[#FF1457]" /> {t.galleryNewTag}
                    </button>
                </div>
            </div>

            {/* Pastas de Imagens */}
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
                        {t.galleryAllFolders} ({galleryImages.length})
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
                        {t.galleryNoFolder} ({unassignedCount})
                    </button>
                    {galleryFolders.map(folder => {
                        const count = galleryImages.filter(i => i.folderId === folder.id).length;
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

            {/* Pesquisa + Lista Clicável de Tags */}
            <div className="bg-[#35313B] p-3.5 rounded-2xl border border-[#453745] space-y-3">
                <div className="relative flex items-center">
                    <Search size={16} className="absolute left-3 text-gray-400 pointer-events-none" />
                    <input
                        type="text"
                        placeholder={t.gallerySearchPlaceholder}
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

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase text-gray-400 flex items-center gap-1">
                            <Tag size={11} className="text-[#FF1457]" /> Tags ({galleryTags.length})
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
                            {t.galleryAllTags}
                        </button>
                        {galleryTags.map(tag => {
                            const active = selectedTagId === tag.id;
                            const style = getGalleryTagColorClasses(tag.color);
                            const count = galleryImages.filter(i => Array.isArray(i.tags) && i.tags.includes(tag.id)).length;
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
                            <Plus size={12} /> {t.galleryNewTag}
                        </button>
                    </div>
                </div>
            </div>

            {/* Grade de Imagens */}
            {filteredImages.length === 0 ? (
                <div className="bg-[#35313B] p-8 rounded-2xl border border-[#453745] border-dashed text-center space-y-3">
                    <div className="size-12 mx-auto rounded-2xl bg-[#2B2C30] border border-[#FF1457]/40 flex items-center justify-center text-[#FF1457]">
                        <Image size={24} />
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed max-w-xs mx-auto text-pretty">
                        {galleryImages.length === 0
                            ? t.galleryNoImages
                            : (lang === 'pt' ? 'Nenhuma imagem encontrada com os filtros atuais.' : 'No images match the current filters.')}
                    </p>
                    {galleryImages.length === 0 && (
                        <button
                            type="button"
                            onClick={openUploadModal}
                            className="min-h-[42px] px-5 bg-[#FF1457] text-white font-bold text-xs rounded-xl inline-flex items-center gap-1.5 shadow cursor-pointer"
                        >
                            <Upload size={15} /> {t.galleryUploadBtn}
                        </button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-3">
                    {filteredImages.map(img => {
                        const thumbUrl = urlsMap[img.id];
                        const folderName = getFolderName(img.folderId);
                        const imgTags = getImgTagObjects(img.tags);
                        const links = Array.isArray(img.links) ? img.links : [];

                        return (
                            <div
                                key={img.id}
                                className="bg-[#35313B] rounded-2xl border border-[#453745] hover:border-[#FF1457]/60 transition-colors overflow-hidden shadow-md flex flex-col"
                            >
                                {/* Miniatura Clicável -> Lightbox */}
                                <button
                                    type="button"
                                    onClick={() => { setLightboxZoom(1); setLightboxImg(img); }}
                                    className="relative aspect-[4/3] w-full bg-[#1e1f22] overflow-hidden cursor-pointer"
                                >
                                    {thumbUrl ? (
                                        <img
                                            src={thumbUrl}
                                            alt={img.name}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-gray-600">
                                            <Image size={28} />
                                        </div>
                                    )}
                                    {links.length > 0 && (
                                        <span className="absolute top-1.5 right-1.5 bg-[#FF1457] text-white text-[9px] font-black px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow tabular-nums">
                                            <Link2 size={10} /> {links.length}
                                        </span>
                                    )}
                                </button>

                                {/* Info & Vínculos */}
                                <div className="p-2.5 space-y-1.5 flex-1 flex flex-col justify-between">
                                    <div className="space-y-1">
                                        <h3 className="font-bold text-white text-xs leading-snug truncate">
                                            {img.name}
                                        </h3>
                                        <div className="flex items-center gap-1 flex-wrap text-[9px] text-gray-400">
                                            {folderName && (
                                                <span className="inline-flex items-center gap-0.5 bg-[#2B2C30] text-gray-300 px-1.5 py-0.5 rounded border border-[#453745] truncate max-w-full">
                                                    <Folder size={9} className="text-[#FF1457] shrink-0" /> {folderName}
                                                </span>
                                            )}
                                            {img.size > 0 && <span className="tabular-nums">{formatImageSize(img.size)}</span>}
                                        </div>

                                        {imgTags.length > 0 && (
                                            <div className="flex flex-wrap gap-1">
                                                {imgTags.map(tg => {
                                                    const style = getGalleryTagColorClasses(tg.color);
                                                    return (
                                                        <button
                                                            key={tg.id}
                                                            type="button"
                                                            onClick={() => setSelectedTagId(tg.id)}
                                                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded border cursor-pointer ${style.pill}`}
                                                        >
                                                            #{tg.name}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {links.length > 0 && (
                                            <div className="flex flex-wrap gap-1 pt-0.5">
                                                {links.slice(0, 2).map(lk => (
                                                    <span
                                                        key={`${lk.type}-${lk.id}`}
                                                        className="text-[9px] font-bold bg-[#2B2C30] text-gray-200 px-1.5 py-0.5 rounded border border-[#FF1457]/30 truncate max-w-full"
                                                    >
                                                        <span className="text-[#FF1457]">{getLinkTypeLabel(lk.type, lang)}:</span> {lk.label}
                                                    </span>
                                                ))}
                                                {links.length > 2 && (
                                                    <span className="text-[9px] font-bold text-[#FF1457]">+{links.length - 2}</span>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Ações do Card */}
                                    <div className="flex items-center gap-1 pt-1.5 border-t border-[#453745]/60">
                                        <button
                                            type="button"
                                            onClick={() => openEditImageModal(img)}
                                            className="flex-1 min-h-[34px] bg-[#2B2C30] hover:bg-[#453745] text-gray-200 hover:text-white rounded-lg border border-[#453745] text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                        >
                                            <Link2 size={11} className="text-[#FF1457]" /> {lang === 'pt' ? 'Editar / Link' : 'Edit / Link'}
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="Delete image"
                                            onClick={() => setConfirmDelete({ type: 'image', id: img.id, name: img.name })}
                                            className="size-8 bg-[#2B2C30] hover:bg-[#FF1457]/20 text-gray-400 hover:text-[#FF1457] rounded-lg border border-[#453745] flex items-center justify-center shrink-0 cursor-pointer"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ============================================================== */}
            {/* LIGHTBOX EM TELA CHEIA COM ZOOM E VÍNCULOS                     */}
            {/* ============================================================== */}
            {lightboxImg && (
                <ModalPortal>
                <div className="fixed inset-0 bg-[#1e1f22]/98 z-50 flex flex-col overscroll-contain">
                    <div className="bg-[#35313B] border-b border-[#453745] px-3 pb-3 pt-[max(0.85rem,env(safe-area-inset-top))] flex items-center justify-between gap-2 shrink-0">
                        <div className="min-w-0 flex-1">
                            <h3 className="font-black text-white text-sm truncate">{lightboxImg.name}</h3>
                            {lightboxImg.notes && (
                                <p className="text-[10px] text-gray-300 truncate">{lightboxImg.notes}</p>
                            )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => openEditImageModal(lightboxImg)}
                                className="min-h-[36px] px-2.5 bg-[#2B2C30] hover:bg-[#453745] text-gray-200 rounded-lg border border-[#453745] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                                <Link2 size={13} className="text-[#FF1457]" /> {lang === 'pt' ? 'Vincular' : 'Link'}
                            </button>
                            <button
                                type="button"
                                aria-label="Close"
                                onClick={() => setLightboxImg(null)}
                                className="size-9 bg-[#FF1457] text-white rounded-lg flex items-center justify-center cursor-pointer"
                            >
                                <X size={17} />
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-auto p-4 flex">
                        {urlsMap[lightboxImg.id] && (
                            <img
                                src={urlsMap[lightboxImg.id]}
                                alt={lightboxImg.name}
                                style={lightboxZoom > 1 ? { width: `${lightboxZoom * 100}%`, maxWidth: 'none', maxHeight: 'none' } : undefined}
                                className={`m-auto rounded-lg shadow-2xl ${lightboxZoom > 1 ? 'h-auto shrink-0' : 'max-w-full max-h-full object-contain'}`}
                            />
                        )}
                    </div>

                    <div className="bg-[#35313B] border-t border-[#453745] px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2 shrink-0">
                        {Array.isArray(lightboxImg.links) && lightboxImg.links.length > 0 && (
                            <div className="flex flex-wrap gap-1 justify-center">
                                {lightboxImg.links.map(lk => (
                                    <span
                                        key={`${lk.type}-${lk.id}`}
                                        className="text-[10px] font-bold bg-[#2B2C30] text-gray-200 px-2 py-0.5 rounded-lg border border-[#FF1457]/40"
                                    >
                                        <span className="text-[#FF1457]">{getLinkTypeLabel(lk.type, lang)}:</span> {lk.label}
                                    </span>
                                ))}
                            </div>
                        )}
                        <div className="flex items-center justify-center gap-2">
                            <button
                                type="button"
                                aria-label="Zoom out"
                                disabled={lightboxZoom <= 1}
                                onClick={() => setLightboxZoom(z => Math.max(1, Math.round((z - 0.5) * 10) / 10))}
                                className="size-9 bg-[#2B2C30] disabled:opacity-40 text-white rounded-lg border border-[#453745] flex items-center justify-center cursor-pointer"
                            >
                                <ZoomOut size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={() => setLightboxZoom(1)}
                                className="min-h-[36px] px-3 bg-[#2B2C30] text-[#FF1457] rounded-lg border border-[#453745] text-xs font-black tabular-nums flex items-center gap-1 cursor-pointer"
                            >
                                <RotateCcw size={11} /> {Math.round(lightboxZoom * 100)}%
                            </button>
                            <button
                                type="button"
                                aria-label="Zoom in"
                                disabled={lightboxZoom >= 3}
                                onClick={() => setLightboxZoom(z => Math.min(3, Math.round((z + 0.5) * 10) / 10))}
                                className="size-9 bg-[#2B2C30] disabled:opacity-40 text-white rounded-lg border border-[#453745] flex items-center justify-center cursor-pointer"
                            >
                                <ZoomIn size={15} />
                            </button>
                        </div>
                    </div>
                </div>
                </ModalPortal>
            )}

            {/* ============================================================== */}
            {/* MODAL 1: ENVIAR IMAGEM(NS) + VÍNCULOS                          */}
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
                                <Upload size={16} className="text-[#FF1457]" /> {t.galleryUploadBtn}
                            </h3>
                            <button type="button" aria-label="Close" onClick={() => setShowUploadModal(false)} className="p-1.5 text-gray-400 hover:text-white cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1.5 block">
                                {lang === 'pt' ? 'Selecione uma ou mais imagens (PNG, JPG, WEBP...)' : 'Select one or more images (PNG, JPG, WEBP...)'}
                            </label>
                            <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                                multiple
                                required
                                onChange={handleFileInputChange}
                                className="w-full text-xs text-gray-300 bg-[#2B2C30] border border-[#453745] rounded-xl p-2.5 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#FF1457] file:text-white cursor-pointer"
                            />
                            {pendingFiles.length > 0 && (
                                <p className="text-[11px] text-emerald-400 font-bold mt-1.5">
                                    {pendingFiles.length === 1
                                        ? `${pendingFiles[0].name} (${formatImageSize(pendingFiles[0].size)})`
                                        : (lang === 'pt' ? `${pendingFiles.length} imagens selecionadas` : `${pendingFiles.length} images selected`)}
                                </p>
                            )}
                        </div>

                        {pendingFiles.length <= 1 && (
                            <div>
                                <label className="text-xs text-gray-400 font-semibold mb-1 block">
                                    {lang === 'pt' ? 'Nome da Imagem' : 'Image Name'}
                                </label>
                                <input
                                    type="text"
                                    placeholder={lang === 'pt' ? 'Ex: Retrato do Kaelen, Mapa da Masmorra...' : 'e.g., Kaelen Portrait, Dungeon Map...'}
                                    value={uploadName}
                                    onChange={e => setUploadName(e.target.value)}
                                    className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                                />
                            </div>
                        )}

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{lang === 'pt' ? 'Pasta' : 'Folder'}</label>
                            <select
                                value={uploadFolderId}
                                onChange={e => setUploadFolderId(e.target.value)}
                                className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                            >
                                <option value="">{t.galleryNoFolder}</option>
                                {galleryFolders.map(f => (
                                    <option key={f.id} value={f.id}>{f.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Tags */}
                        <div className="space-y-2">
                            <label className="text-xs text-gray-400 font-semibold block">Tags</label>
                            <div className="flex flex-wrap gap-1.5">
                                {galleryTags.map(tag => {
                                    const active = uploadTagIds.includes(tag.id);
                                    const style = getGalleryTagColorClasses(tag.color);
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

                        {/* Vincular a Ficha / Monstro / Item / Magia */}
                        <div className="space-y-1.5">
                            <label className="text-xs text-[#FF1457] font-bold uppercase flex items-center gap-1">
                                <Link2 size={13} /> {t.galleryLinksLabel}
                            </label>
                            <EntityLinkSelector
                                links={uploadLinks}
                                onChangeLinks={setUploadLinks}
                                characters={characters}
                                monsters={monsters}
                                items={items}
                                spells={spells}
                                lang={lang}
                            />
                        </div>

                        {pendingFiles.length <= 1 && (
                            <div>
                                <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.notes} ({lang === 'pt' ? 'Opcional' : 'Optional'})</label>
                                <textarea
                                    rows={2}
                                    placeholder={lang === 'pt' ? 'Descrição, legenda ou contexto...' : 'Description, caption, or context...'}
                                    value={uploadNotes}
                                    onChange={e => setUploadNotes(e.target.value)}
                                    className="w-full bg-[#2B2C30] border border-[#453745] text-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#FF1457]"
                                />
                            </div>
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
                                {editingFolderId ? (lang === 'pt' ? 'Renomear Pasta' : 'Rename Folder') : t.galleryNewFolder}
                            </h3>
                            <button type="button" aria-label="Close" onClick={() => setShowFolderModal(false)} className="p-1 text-gray-400 hover:text-white cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>
                        <input
                            type="text"
                            required
                            autoFocus
                            placeholder={lang === 'pt' ? 'Ex: Retratos, Mapas, Monstros, Itens...' : 'e.g., Portraits, Maps, Monsters, Items...'}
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
                                <Tag size={16} className="text-[#FF1457]" /> {t.galleryNewTag}
                            </h3>
                            <button type="button" aria-label="Close" onClick={() => setShowTagModal(false)} className="p-1 text-gray-400 hover:text-white cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>
                        <input
                            type="text"
                            required
                            autoFocus
                            placeholder={lang === 'pt' ? 'Ex: Mapa, Retrato, Chefe, Relíquia...' : 'e.g., Map, Portrait, Boss, Relic...'}
                            value={tagNameInput}
                            onChange={e => setTagNameInput(e.target.value)}
                            className="w-full min-h-[44px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-sm font-bold outline-none focus:border-[#FF1457]"
                        />
                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1.5 block">
                                {lang === 'pt' ? 'Cor da Tag' : 'Tag Color'}
                            </label>
                            <div className="grid grid-cols-3 gap-1.5">
                                {GALLERY_TAG_COLORS.map(c => (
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
            {/* MODAL 4: EDITAR IMAGEM & VÍNCULOS                              */}
            {/* ============================================================== */}
            {editingImg && (
                <ModalPortal>
                <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-[60] overscroll-contain">
                    <form
                        onSubmit={handleSaveEditImage}
                        className="bg-[#35313B] p-5 rounded-2xl border-2 border-[#FF1457]/60 shadow-2xl max-w-md w-full space-y-4 max-h-[88dvh] overflow-y-auto overscroll-contain"
                    >
                        <div className="flex items-center justify-between border-b border-[#453745] pb-3">
                            <h3 className="font-black text-white text-sm uppercase flex items-center gap-1.5">
                                <Edit3 size={15} className="text-[#FF1457]" /> {t.galleryEditImage}
                            </h3>
                            <button type="button" aria-label="Close" onClick={() => setEditingImg(null)} className="p-1 text-gray-400 hover:text-white cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.name}</label>
                            <input
                                type="text"
                                required
                                value={editImgName}
                                onChange={e => setEditImgName(e.target.value)}
                                className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                            />
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{lang === 'pt' ? 'Pasta' : 'Folder'}</label>
                            <select
                                value={editImgFolderId}
                                onChange={e => setEditImgFolderId(e.target.value)}
                                className="w-full min-h-[42px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs font-bold outline-none focus:border-[#FF1457]"
                            >
                                <option value="">{t.galleryNoFolder}</option>
                                {galleryFolders.map(f => (
                                    <option key={f.id} value={f.id}>{f.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs text-gray-400 font-semibold block">Tags</label>
                            <div className="flex flex-wrap gap-1.5">
                                {galleryTags.map(tag => {
                                    const active = editImgTagIds.includes(tag.id);
                                    const style = getGalleryTagColorClasses(tag.color);
                                    return (
                                        <button
                                            key={tag.id}
                                            type="button"
                                            onClick={() => setEditImgTagIds(prev => (active ? prev.filter(id => id !== tag.id) : [...prev, tag.id]))}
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
                                            handleCreateInlineTag(setEditImgTagIds);
                                        }
                                    }}
                                    className="flex-1 min-h-[38px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl px-3 text-xs outline-none focus:border-[#FF1457]"
                                />
                                <button
                                    type="button"
                                    onClick={() => handleCreateInlineTag(setEditImgTagIds)}
                                    className="min-h-[38px] px-3 bg-[#453745] hover:bg-[#613C4C] text-white rounded-xl font-bold text-xs cursor-pointer"
                                >
                                    <Plus size={14} />
                                </button>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs text-[#FF1457] font-bold uppercase flex items-center gap-1">
                                <Link2 size={13} /> {t.galleryLinksLabel}
                            </label>
                            <EntityLinkSelector
                                links={editImgLinks}
                                onChangeLinks={setEditImgLinks}
                                characters={characters}
                                monsters={monsters}
                                items={items}
                                spells={spells}
                                lang={lang}
                            />
                        </div>

                        <div>
                            <label className="text-xs text-gray-400 font-semibold mb-1 block">{t.notes}</label>
                            <textarea
                                rows={2}
                                value={editImgNotes}
                                onChange={e => setEditImgNotes(e.target.value)}
                                className="w-full bg-[#2B2C30] border border-[#453745] text-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#FF1457]"
                            />
                        </div>

                        <div className="flex gap-2">
                            <button type="button" onClick={() => setEditingImg(null)} className="flex-1 min-h-[42px] bg-[#453745] text-white font-bold rounded-xl text-xs cursor-pointer">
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
            {/* MODAL 5: CONFIRMAÇÃO DE EXCLUSÃO (IMAGEM / PASTA / TAG)        */}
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
                                ? t.galleryDeleteFolderConfirm
                                : confirmDelete.type === 'tag'
                                    ? t.galleryDeleteTagConfirm
                                    : t.galleryDeleteImageConfirm}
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

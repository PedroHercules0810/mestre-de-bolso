import React, { useState, useEffect, useRef } from 'react';
import { Image, Link2, X, ZoomIn, ZoomOut, RotateCcw, Search, Check, Unlink } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { getImageBlobFromDB } from '../services/db';
import { getImagesLinkedToEntity, normalizeGalleryText } from '../utils/galleryUtils';
import { ModalPortal } from './ModalPortal';

export const LinkedImagesStrip = ({ entityType, entityId, entityLabel = '', compact = false }) => {
    const ctx = useAppContext();
    const galleryImages = ctx?.galleryImages || [];
    const linkImageToEntity = ctx?.linkImageToEntity;
    const unlinkImageFromEntity = ctx?.unlinkImageFromEntity;
    const showToast = ctx?.showToast;
    const lang = ctx?.lang || 'pt';
    const t = ctx?.t || {};

    const linkedImages = getImagesLinkedToEntity(galleryImages, entityType, entityId);
    const linkedIdsKey = linkedImages.map(i => i.id).join(',');

    const [urlsMap, setUrlsMap] = useState({});
    const urlsRef = useRef({});
    const [lightboxImg, setLightboxImg] = useState(null);
    const [lightboxZoom, setLightboxZoom] = useState(1);
    const [showPicker, setShowPicker] = useState(false);
    const [pickerSearch, setPickerSearch] = useState('');

    const pickerFiltered = galleryImages.filter(img => {
        if (!pickerSearch.trim()) return true;
        const q = normalizeGalleryText(pickerSearch);
        return (
            normalizeGalleryText(img.name).includes(q) ||
            normalizeGalleryText(img.notes).includes(q)
        );
    });
    const visiblePickerIdsKey = showPicker ? pickerFiltered.slice(0, 40).map(i => i.id).join(',') : '';

    // Carrega Blobs das imagens vinculadas (e das imagens filtradas no picker quando aberto)
    useEffect(() => {
        const idsToLoad = new Set(linkedImages.map(i => i.id));
        if (showPicker) {
            pickerFiltered.slice(0, 40).forEach(i => idsToLoad.add(i.id));
        }

        let cancelled = false;
        const loadMissing = async () => {
            const newlyLoaded = {};
            for (const id of idsToLoad) {
                if (urlsRef.current[id]) continue;
                try {
                    const rec = await getImageBlobFromDB(id);
                    if (cancelled) return;
                    if (rec?.blob) {
                        const url = URL.createObjectURL(rec.blob);
                        urlsRef.current[id] = url;
                        newlyLoaded[id] = url;
                    }
                } catch {
                    // ignore missing blob
                }
            }
            if (!cancelled && Object.keys(newlyLoaded).length > 0) {
                setUrlsMap(prev => ({ ...prev, ...newlyLoaded }));
            }
        };

        if (idsToLoad.size > 0) {
            loadMissing();
        }

        return () => {
            cancelled = true;
        };
    }, [linkedIdsKey, showPicker, visiblePickerIdsKey]); // eslint-disable-line react-hooks/exhaustive-deps

    // Limpeza garantida de ObjectURLs ao desmontar
    useEffect(() => {
        const ref = urlsRef;
        return () => {
            Object.values(ref.current).forEach(u => {
                try { URL.revokeObjectURL(u); } catch { /* ignore */ }
            });
            ref.current = {};
        };
    }, []);

    if (!entityType || !entityId) return null;
    if (linkedImages.length === 0 && galleryImages.length === 0) return null;

    const handleToggleLink = (img) => {
        const alreadyLinked = linkedImages.some(l => l.id === img.id);
        if (alreadyLinked) {
            unlinkImageFromEntity?.(img.id, entityType, String(entityId));
            if (lightboxImg?.id === img.id) setLightboxImg(null);
            showToast?.(lang === 'pt' ? 'Vínculo removido.' : 'Image unlinked.');
        } else {
            linkImageToEntity?.(img.id, {
                type: entityType,
                id: String(entityId),
                label: entityLabel || String(entityId)
            });
            showToast?.(lang === 'pt' ? 'Imagem vinculada!' : 'Image linked!');
        }
    };

    return (
        <div className={compact ? 'my-2.5' : 'space-y-2'}>
            {linkedImages.length > 0 ? (
                <div className="bg-[#2B2C30] p-2.5 rounded-xl border border-[#FF1457]/40 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase text-[#FF1457] flex items-center gap-1">
                            <Image size={12} /> {lang === 'pt' ? 'Imagens Vinculadas' : 'Linked Images'} ({linkedImages.length})
                        </span>
                        <button
                            type="button"
                            onClick={() => { setPickerSearch(''); setShowPicker(true); }}
                            className="text-[10px] font-bold text-gray-300 hover:text-[#FF1457] bg-[#35313B] px-2 py-1 rounded-lg border border-[#453745] flex items-center gap-1 cursor-pointer"
                        >
                            <Link2 size={11} /> {lang === 'pt' ? 'Gerenciar' : 'Manage'}
                        </button>
                    </div>

                    <div className={linkedImages.length === 1 ? 'flex justify-center' : 'grid grid-cols-2 gap-2'}>
                        {linkedImages.map(img => {
                            const src = urlsMap[img.id];
                            return (
                                <button
                                    key={img.id}
                                    type="button"
                                    onClick={() => { setLightboxZoom(1); setLightboxImg(img); }}
                                    className={`relative rounded-xl overflow-hidden border border-[#453745] hover:border-[#FF1457] bg-[#1e1f22] transition-colors cursor-pointer group ${
                                        linkedImages.length === 1 ? 'w-full' : 'aspect-square w-full'
                                    }`}
                                >
                                    {src ? (
                                        <img
                                            src={src}
                                            alt={img.name}
                                            className={
                                                linkedImages.length === 1
                                                    ? `w-full ${compact ? 'max-h-56' : 'max-h-72'} object-contain mx-auto`
                                                    : 'w-full h-full object-cover'
                                            }
                                        />
                                    ) : (
                                        <div className="h-32 flex items-center justify-center text-gray-500">
                                            <Image size={22} />
                                        </div>
                                    )}
                                    <span className="absolute bottom-1.5 left-1.5 right-1.5 bg-[#2B2C30]/85 text-white text-[10px] font-bold px-2 py-0.5 rounded truncate text-left">
                                        {img.name}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={() => { setPickerSearch(''); setShowPicker(true); }}
                        className="text-[10px] font-bold text-gray-400 hover:text-[#FF1457] bg-[#35313B] px-2.5 py-1.5 rounded-lg border border-[#453745] flex items-center gap-1 transition-colors cursor-pointer"
                    >
                        <Image size={12} className="text-[#FF1457]" /> {t.galleryAddLinkBtn || (lang === 'pt' ? 'Vincular Imagem' : 'Link Image')}
                    </button>
                </div>
            )}

            {/* Modal Lightbox em Tela Cheia */}
            {lightboxImg && (
                <ModalPortal>
                <div className="fixed inset-0 bg-[#1e1f22]/98 z-[70] flex flex-col overscroll-contain">
                    <div className="bg-[#35313B] border-b border-[#453745] px-3 pb-3 pt-[max(0.85rem,env(safe-area-inset-top))] flex items-center justify-between gap-2 shrink-0">
                        <h4 className="font-black text-white text-sm truncate flex-1">{lightboxImg.name}</h4>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                title={lang === 'pt' ? 'Desvincular imagem' : 'Unlink image'}
                                onClick={() => handleToggleLink(lightboxImg)}
                                className="min-h-[36px] px-2.5 bg-[#2B2C30] hover:bg-[#FF1457] text-gray-300 hover:text-white rounded-lg border border-[#453745] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                                <Unlink size={13} /> {lang === 'pt' ? 'Desvincular' : 'Unlink'}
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

                    <div className="bg-[#35313B] border-t border-[#453745] px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-center gap-2 shrink-0">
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
                </ModalPortal>
            )}

            {/* Modal Picker Rápido de Imagens da Galeria */}
            {showPicker && (
                <ModalPortal>
                <div className="fixed inset-0 bg-black/75 z-[70] flex items-center justify-center p-4 overscroll-contain">
                    <div className="bg-[#35313B] p-4 rounded-2xl border-2 border-[#FF1457]/60 shadow-2xl max-w-md w-full space-y-3 max-h-[85dvh] flex flex-col">
                        <div className="flex items-center justify-between border-b border-[#453745] pb-2.5 shrink-0">
                            <h4 className="font-black text-white text-xs uppercase flex items-center gap-1.5 truncate">
                                <Link2 size={14} className="text-[#FF1457]" /> {t.galleryAddLinkBtn || (lang === 'pt' ? 'Vincular Imagem' : 'Link Image')}
                            </h4>
                            <button
                                type="button"
                                aria-label="Close"
                                onClick={() => setShowPicker(false)}
                                className="p-1 text-gray-400 hover:text-white cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div className="relative flex items-center shrink-0">
                            <Search size={14} className="absolute left-3 text-gray-400 pointer-events-none" />
                            <input
                                type="text"
                                placeholder={lang === 'pt' ? 'Buscar imagem na galeria...' : 'Search gallery images...'}
                                value={pickerSearch}
                                onChange={e => setPickerSearch(e.target.value)}
                                className="w-full min-h-[38px] bg-[#2B2C30] border border-[#453745] text-white rounded-xl pl-8 pr-3 text-xs outline-none focus:border-[#FF1457]"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2 overflow-y-auto flex-1 pr-0.5">
                            {pickerFiltered.map(img => {
                                const isLinked = linkedImages.some(l => l.id === img.id);
                                return (
                                    <button
                                        key={img.id}
                                        type="button"
                                        onClick={() => handleToggleLink(img)}
                                        className={`rounded-xl overflow-hidden border text-left transition-colors cursor-pointer flex flex-col ${
                                            isLinked
                                                ? 'border-[#FF1457] bg-[#FF1457]/15'
                                                : 'border-[#453745] bg-[#2B2C30] hover:border-[#FF1457]/50'
                                        }`}
                                    >
                                        <div className="aspect-video w-full bg-[#1e1f22] relative overflow-hidden">
                                            {urlsMap[img.id] ? (
                                                <img src={urlsMap[img.id]} alt={img.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-600">
                                                    <Image size={20} />
                                                </div>
                                            )}
                                            {isLinked && (
                                                <span className="absolute top-1.5 right-1.5 size-6 rounded-full bg-[#FF1457] text-white flex items-center justify-center shadow">
                                                    <Check size={13} />
                                                </span>
                                            )}
                                        </div>
                                        <span className="p-2 text-[11px] font-bold text-white truncate w-full">
                                            {img.name}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={() => setShowPicker(false)}
                            className="w-full min-h-[40px] bg-[#FF1457] text-white font-black rounded-xl text-xs cursor-pointer shrink-0"
                        >
                            {lang === 'pt' ? 'Concluir' : 'Done'}
                        </button>
                    </div>
                </div>
                </ModalPortal>
            )}
        </div>
    );
};

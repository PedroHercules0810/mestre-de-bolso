import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Bookmark,
    Share2, Loader2, AlertTriangle, RotateCcw
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ModalPortal } from './ModalPortal';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/**
 * Página individual com Lazy Rendering via IntersectionObserver.
 * Renderiza o <canvas> apenas quando a página está visível (ou próxima da tela)
 * e libera a memória gráfica quando sai de vista — evitando OOM em livros de 300+ páginas no Android.
 */
const PdfScrollPage = ({
    pdfDoc,
    pageNumber,
    containerRef,
    baseWidth,
    defaultAspectRatio,
    zoom,
    registerPageEl,
    lang
}) => {
    const wrapperRef = useRef(null);
    const canvasRef = useRef(null);
    const renderTaskRef = useRef(null);
    const [isNearViewport, setIsNearViewport] = useState(false);
    const [isRendered, setIsRendered] = useState(false);
    const [pageAspect, setPageAspect] = useState(defaultAspectRatio);

    const targetWidth = Math.max(240, Math.floor(baseWidth * zoom));
    const targetHeight = Math.max(300, Math.floor(targetWidth * pageAspect));

    // Registra o elemento DOM para jump-to-page e cálculo de página visível
    const setRefs = useCallback((el) => {
        wrapperRef.current = el;
        registerPageEl(pageNumber, el);
    }, [pageNumber, registerPageEl]);

    // Observa entrada/saída da zona visível (pré-carrega ~900px acima e abaixo)
    useEffect(() => {
        const el = wrapperRef.current;
        const root = containerRef.current;
        if (!el || !root || typeof IntersectionObserver === 'undefined') {
            setIsNearViewport(true);
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                const entry = entries[0];
                if (entry) {
                    setIsNearViewport(entry.isIntersecting);
                }
            },
            {
                root,
                rootMargin: '900px 0px 900px 0px',
                threshold: 0.01
            }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [containerRef]);

    // Renderiza ou libera o <canvas> conforme visibilidade e zoom
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!pdfDoc || !canvas) return;

        if (!isNearViewport) {
            if (renderTaskRef.current) {
                try { renderTaskRef.current.cancel(); } catch { /* ignore */ }
                renderTaskRef.current = null;
            }
            // Libera bitmap da GPU/RAM quando a página está longe da tela
            if (canvas.width > 0 || canvas.height > 0) {
                canvas.width = 0;
                canvas.height = 0;
            }
            setIsRendered(false);
            return;
        }

        let cancelled = false;

        const render = async () => {
            if (renderTaskRef.current) {
                try { renderTaskRef.current.cancel(); } catch { /* ignore */ }
                renderTaskRef.current = null;
            }

            try {
                const page = await pdfDoc.getPage(pageNumber);
                if (cancelled) return;

                const unscaled = page.getViewport({ scale: 1 });
                const actualAspect = unscaled.height / Math.max(1, unscaled.width);
                setPageAspect(actualAspect);

                const effectiveScale = targetWidth / Math.max(1, unscaled.width);
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                const viewport = page.getViewport({ scale: effectiveScale * dpr });

                const cssWidth = Math.floor(unscaled.width * effectiveScale);
                const cssHeight = Math.floor(unscaled.height * effectiveScale);

                canvas.width = Math.floor(viewport.width);
                canvas.height = Math.floor(viewport.height);
                canvas.style.width = `${cssWidth}px`;
                canvas.style.height = `${cssHeight}px`;

                const ctx = canvas.getContext('2d');
                if (!ctx) return;

                const task = page.render({ canvasContext: ctx, viewport });
                renderTaskRef.current = task;
                await task.promise;

                if (!cancelled) {
                    setIsRendered(true);
                }
            } catch (err) {
                if (err?.name !== 'RenderingCancelledException') {
                    console.error(`PDF page ${pageNumber} render error:`, err);
                }
            }
        };

        render();

        return () => {
            cancelled = true;
            if (renderTaskRef.current) {
                try { renderTaskRef.current.cancel(); } catch { /* ignore */ }
                renderTaskRef.current = null;
            }
        };
    }, [pdfDoc, pageNumber, isNearViewport, targetWidth]);

    return (
        <div
            ref={setRefs}
            data-page={pageNumber}
            style={{ width: `${targetWidth}px`, minHeight: `${targetHeight}px` }}
            className="relative mx-auto rounded-lg shadow-2xl bg-[#2B2C30] overflow-hidden shrink-0 border border-[#453745]/50"
        >
            <canvas
                ref={canvasRef}
                className={`block bg-white transition-opacity duration-150 ${isRendered ? 'opacity-100' : 'opacity-0'}`}
            />
            {!isRendered && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-gray-500">
                    {isNearViewport && <Loader2 size={20} className="animate-spin text-[#FF1457]" />}
                    <span className="text-[11px] font-bold tabular-nums">
                        {lang === 'pt' ? `Página ${pageNumber}` : `Page ${pageNumber}`}
                    </span>
                </div>
            )}
            <span className="absolute bottom-2 right-2 bg-[#2B2C30]/80 text-gray-300 text-[9px] font-black px-1.5 py-0.5 rounded pointer-events-none tabular-nums">
                {pageNumber}
            </span>
        </div>
    );
};

export const PdfCanvasViewer = ({
    doc,
    pdfBlob,
    onClose,
    onSaveBookmark,
    onShareOrDownload,
    lang = 'pt',
    t
}) => {
    const containerRef = useRef(null);
    const pageElsRef = useRef({});
    const initialPageRef = useRef(Math.max(1, parseInt(doc?.bookmarkPage, 10) || 1));
    const hasAutoScrolledRef = useRef(false);
    const scrollRafRef = useRef(null);
    const isEditingPageRef = useRef(false);
    const langRef = useRef(lang);
    langRef.current = lang;

    const [pdfDoc, setPdfDoc] = useState(null);
    const [numPages, setNumPages] = useState(0);
    const [defaultAspect, setDefaultAspect] = useState(1.414); // Proporção A4 padrão até ler pág. 1
    const [baseWidth, setBaseWidth] = useState(() => Math.max(280, Math.min(720, (typeof window !== 'undefined' ? window.innerWidth : 400) - 24)));
    const [currentPage, setCurrentPage] = useState(() => initialPageRef.current);
    const [pageInput, setPageInput] = useState(() => String(initialPageRef.current));
    const [zoom, setZoom] = useState(1);
    const [isLoadingDoc, setIsLoadingDoc] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');

    const registerPageEl = useCallback((pageNum, el) => {
        if (el) {
            pageElsRef.current[pageNum] = el;
        } else {
            delete pageElsRef.current[pageNum];
        }
    }, []);

    // Mede largura disponível do container ao abrir ou girar a tela
    useEffect(() => {
        const updateWidth = () => {
            const w = containerRef.current?.clientWidth || window.innerWidth;
            setBaseWidth(Math.max(260, Math.min(780, w - 24)));
        };
        updateWidth();
        window.addEventListener('resize', updateWidth);
        return () => window.removeEventListener('resize', updateWidth);
    }, []);

    // 1. Carrega o PDF diretamente da memória (Uint8Array)
    useEffect(() => {
        if (!pdfBlob) return;
        let cancelled = false;
        let loadingTask = null;
        let loadedPdf = null;

        const loadPdf = async () => {
            setIsLoadingDoc(true);
            setErrorMsg('');
            hasAutoScrolledRef.current = false;
            try {
                const buffer = await pdfBlob.arrayBuffer();
                if (cancelled) return;
                loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
                const pdf = await loadingTask.promise;
                if (cancelled) {
                    pdf.destroy().catch(() => {});
                    return;
                }
                loadedPdf = pdf;
                const total = pdf.numPages || 1;

                // Lê a proporção da página 1 para estimar a altura real das páginas antes da rolagem
                try {
                    const firstPage = await pdf.getPage(1);
                    const vp = firstPage.getViewport({ scale: 1 });
                    if (!cancelled && vp.width > 0 && vp.height > 0) {
                        setDefaultAspect(vp.height / vp.width);
                    }
                } catch { /* fallback A4 */ }

                if (cancelled) return;
                setPdfDoc(pdf);
                setNumPages(total);
                const startPage = Math.max(1, Math.min(total, initialPageRef.current));
                setCurrentPage(startPage);
                setPageInput(String(startPage));
            } catch (err) {
                console.error('PDF.js load error:', err);
                if (!cancelled) {
                    setErrorMsg(
                        langRef.current === 'pt'
                            ? 'Não foi possível renderizar este PDF (arquivo protegido ou corrompido).'
                            : 'Could not render this PDF (protected or corrupted file).'
                    );
                }
            } finally {
                if (!cancelled) setIsLoadingDoc(false);
            }
        };

        loadPdf();

        return () => {
            cancelled = true;
            if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
            if (loadingTask) loadingTask.destroy().catch(() => {});
            if (loadedPdf) loadedPdf.destroy().catch(() => {});
        };
    }, [pdfBlob]);

    const scrollToPage = useCallback((target, smooth = true) => {
        if (numPages <= 0) return;
        const parsed = parseInt(target, 10);
        if (Number.isNaN(parsed)) return;
        const clamped = Math.max(1, Math.min(numPages, parsed));
        setCurrentPage(clamped);
        setPageInput(String(clamped));

        const container = containerRef.current;
        const el = pageElsRef.current[clamped];
        if (container && el) {
            container.scrollTo({
                top: Math.max(0, el.offsetTop - 12),
                behavior: smooth ? 'smooth' : 'auto'
            });
        }
    }, [numPages]);

    // Rola automaticamente para a página marcada assim que o PDF monta na tela
    useEffect(() => {
        if (!pdfDoc || numPages <= 0 || hasAutoScrolledRef.current) return;
        const startPage = Math.max(1, Math.min(numPages, initialPageRef.current));
        hasAutoScrolledRef.current = true;
        if (startPage > 1) {
            const raf = requestAnimationFrame(() => {
                scrollToPage(startPage, false);
            });
            return () => cancelAnimationFrame(raf);
        }
    }, [pdfDoc, numPages, scrollToPage]);

    // Detecta qual página está visível durante a rolagem contínua
    const handleScroll = () => {
        if (scrollRafRef.current) return;
        scrollRafRef.current = requestAnimationFrame(() => {
            scrollRafRef.current = null;
            const container = containerRef.current;
            if (!container || numPages <= 0) return;

            const pivotY = container.scrollTop + container.clientHeight * 0.35;
            let bestPage = currentPage;
            let bestDist = Infinity;

            for (let p = 1; p <= numPages; p++) {
                const el = pageElsRef.current[p];
                if (!el) continue;
                const top = el.offsetTop;
                const bottom = top + el.offsetHeight;
                if (pivotY >= top && pivotY <= bottom) {
                    bestPage = p;
                    break;
                }
                const dist = Math.abs(top - pivotY);
                if (dist < bestDist) {
                    bestDist = dist;
                    bestPage = p;
                }
            }

            if (bestPage !== currentPage) {
                setCurrentPage(bestPage);
                if (!isEditingPageRef.current) {
                    setPageInput(String(bestPage));
                }
            }
        });
    };

    const handleJumpSubmit = (e) => {
        e.preventDefault();
        scrollToPage(pageInput, true);
    };

    const isBookmarkedHere = doc?.bookmarkPage === currentPage;

    return (
        <ModalPortal>
        <div className="fixed inset-0 bg-[#1e1f22] z-50 flex flex-col overscroll-contain">
            {/* Cabeçalho (com folga segura para status bar / notch Android) */}
            <div className="bg-[#35313B] border-b border-[#453745] px-3 pb-3 pt-[max(0.85rem,env(safe-area-inset-top))] flex items-center justify-between gap-2 shrink-0 shadow-md">
                <div className="min-w-0 flex-1">
                    <h3 className="font-black text-white text-sm truncate">{doc?.name}</h3>
                    <p className="text-[10px] text-gray-400 truncate tabular-nums">
                        {numPages > 0
                            ? (lang === 'pt' ? `Página ${currentPage} de ${numPages}` : `Page ${currentPage} of ${numPages}`)
                            : doc?.fileName}
                    </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    <button
                        type="button"
                        aria-label={t.pdfBookmarkPage}
                        title={lang === 'pt' ? `Marcar página ${currentPage}` : `Bookmark page ${currentPage}`}
                        onClick={() => onSaveBookmark(currentPage)}
                        className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                            isBookmarkedHere
                                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                : 'bg-[#2B2C30] hover:bg-[#453745] border-[#453745] text-gray-200'
                        }`}
                    >
                        <Bookmark size={14} fill={isBookmarkedHere ? 'currentColor' : 'none'} />
                        <span className="hidden sm:inline">{lang === 'pt' ? 'Marcar' : 'Mark'}</span>
                    </button>

                    <button
                        type="button"
                        aria-label={t.pdfDownloadBtn}
                        title={t.pdfDownloadBtn}
                        onClick={onShareOrDownload}
                        className="size-9 bg-[#2B2C30] hover:bg-[#453745] text-gray-200 rounded-lg border border-[#453745] flex items-center justify-center cursor-pointer"
                    >
                        <Share2 size={15} className="text-[#FF1457]" />
                    </button>

                    <button
                        type="button"
                        aria-label="Close viewer"
                        onClick={onClose}
                        className="size-9 bg-[#FF1457] hover:opacity-90 text-white rounded-lg flex items-center justify-center cursor-pointer"
                    >
                        <X size={17} />
                    </button>
                </div>
            </div>

            {/* Área Principal de Scroll Contínuo Virtualizado */}
            <div
                ref={containerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-auto bg-[#1e1f22] p-3 relative"
            >
                {isLoadingDoc ? (
                    <div className="h-full flex flex-col items-center justify-center gap-3 text-gray-300">
                        <Loader2 size={32} className="animate-spin text-[#FF1457]" />
                        <span className="text-xs font-bold">
                            {lang === 'pt' ? 'Abrindo PDF...' : 'Opening PDF...'}
                        </span>
                    </div>
                ) : errorMsg ? (
                    <div className="h-full flex items-center justify-center">
                        <div className="bg-[#35313B] p-6 rounded-2xl border border-[#FF1457]/50 max-w-sm text-center space-y-3">
                            <AlertTriangle size={34} className="mx-auto text-[#FF1457]" />
                            <p className="text-xs text-gray-200 leading-relaxed">{errorMsg}</p>
                            <button
                                type="button"
                                onClick={onShareOrDownload}
                                className="min-h-[42px] px-4 bg-[#FF1457] text-white font-bold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                            >
                                <Share2 size={14} /> {lang === 'pt' ? 'Compartilhar / Abrir Fora' : 'Share / Open Externally'}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-3 pb-6 min-w-max mx-auto">
                        {Array.from({ length: numPages }, (_, idx) => {
                            const pageNum = idx + 1;
                            return (
                                <PdfScrollPage
                                    key={pageNum}
                                    pdfDoc={pdfDoc}
                                    pageNumber={pageNum}
                                    containerRef={containerRef}
                                    baseWidth={baseWidth}
                                    defaultAspectRatio={defaultAspect}
                                    zoom={zoom}
                                    registerPageEl={registerPageEl}
                                    lang={lang}
                                />
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Barra Inferior Compacta: Pular Página + Zoom */}
            {!isLoadingDoc && !errorMsg && numPages > 0 && (
                <div className="bg-[#35313B] border-t border-[#453745] px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-2 shrink-0">
                    {/* Salto Rápido de Página */}
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            aria-label="Previous page"
                            disabled={currentPage <= 1}
                            onClick={() => scrollToPage(currentPage - 1, true)}
                            className="size-9 bg-[#2B2C30] hover:bg-[#453745] disabled:opacity-40 text-white rounded-lg border border-[#453745] flex items-center justify-center cursor-pointer"
                        >
                            <ChevronLeft size={16} />
                        </button>

                        <form onSubmit={handleJumpSubmit} className="flex items-center gap-1 tabular-nums">
                            <input
                                type="number"
                                min={1}
                                max={numPages}
                                value={pageInput}
                                onFocus={() => { isEditingPageRef.current = true; }}
                                onChange={e => setPageInput(e.target.value)}
                                onBlur={() => {
                                    isEditingPageRef.current = false;
                                    const parsed = parseInt(pageInput, 10);
                                    if (!Number.isNaN(parsed) && parsed !== currentPage) {
                                        scrollToPage(parsed, true);
                                    } else {
                                        setPageInput(String(currentPage));
                                    }
                                }}
                                aria-label="Page number"
                                className="w-14 min-h-[36px] bg-[#2B2C30] border border-[#FF1457]/50 text-white rounded-lg text-center text-xs font-black outline-none focus:border-[#FF1457]"
                            />
                            <span className="text-[11px] font-bold text-gray-400">/{numPages}</span>
                        </form>

                        <button
                            type="button"
                            aria-label="Next page"
                            disabled={currentPage >= numPages}
                            onClick={() => scrollToPage(currentPage + 1, true)}
                            className="size-9 bg-[#2B2C30] hover:bg-[#453745] disabled:opacity-40 text-white rounded-lg border border-[#453745] flex items-center justify-center cursor-pointer"
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>

                    {/* Controles de Zoom */}
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            aria-label="Zoom out"
                            disabled={zoom <= 0.75}
                            onClick={() => setZoom(z => Math.max(0.75, Math.round((z - 0.25) * 100) / 100))}
                            className="size-9 bg-[#2B2C30] hover:bg-[#453745] disabled:opacity-40 text-gray-200 rounded-lg border border-[#453745] flex items-center justify-center cursor-pointer"
                        >
                            <ZoomOut size={14} />
                        </button>
                        <button
                            type="button"
                            onClick={() => setZoom(1)}
                            className="min-h-[36px] px-2 bg-[#2B2C30] hover:bg-[#453745] text-[#FF1457] rounded-lg border border-[#453745] text-[11px] font-black tabular-nums flex items-center gap-1 cursor-pointer"
                        >
                            <RotateCcw size={10} /> {Math.round(zoom * 100)}%
                        </button>
                        <button
                            type="button"
                            aria-label="Zoom in"
                            disabled={zoom >= 2.5}
                            onClick={() => setZoom(z => Math.min(2.5, Math.round((z + 0.25) * 100) / 100))}
                            className="size-9 bg-[#2B2C30] hover:bg-[#453745] disabled:opacity-40 text-gray-200 rounded-lg border border-[#453745] flex items-center justify-center cursor-pointer"
                        >
                            <ZoomIn size={14} />
                        </button>
                    </div>
                </div>
            )}
        </div>
        </ModalPortal>
    );
};

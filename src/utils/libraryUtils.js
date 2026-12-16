// ============================================================================
// MESTRE DE BOLSO — Motor da Aba Biblioteca (PDFs, Pastas, Tags & Filtros)
// ============================================================================

export const LIBRARY_TAG_COLORS = [
    { id: 'magenta', labelPt: 'Magenta', labelEn: 'Magenta', pill: 'bg-[#FF1457]/20 text-[#FF1457] border-[#FF1457]/50', active: 'bg-[#FF1457] text-white border-[#FF1457]' },
    { id: 'emerald', labelPt: 'Esmeralda', labelEn: 'Emerald', pill: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', active: 'bg-emerald-600 text-white border-emerald-400' },
    { id: 'amber', labelPt: 'Âmbar', labelEn: 'Amber', pill: 'bg-amber-500/20 text-amber-300 border-amber-500/40', active: 'bg-amber-600 text-white border-amber-400' },
    { id: 'sky', labelPt: 'Azul', labelEn: 'Sky', pill: 'bg-sky-500/20 text-sky-300 border-sky-500/40', active: 'bg-sky-600 text-white border-sky-400' },
    { id: 'purple', labelPt: 'Púrpura', labelEn: 'Purple', pill: 'bg-purple-500/20 text-purple-300 border-purple-500/40', active: 'bg-purple-600 text-white border-purple-400' },
    { id: 'rose', labelPt: 'Rubi', labelEn: 'Ruby', pill: 'bg-rose-500/20 text-rose-300 border-rose-500/40', active: 'bg-rose-600 text-white border-rose-400' }
];

export const getLibraryTagColorClasses = (colorId) => {
    return LIBRARY_TAG_COLORS.find(c => c.id === colorId) || LIBRARY_TAG_COLORS[0];
};

export const normalizeLibraryText = (str) => {
    if (!str) return '';
    return String(str)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
};

export const stripPdfExtension = (fileName) => {
    const raw = String(fileName || '').trim();
    if (!raw) return 'Documento sem título';
    return raw.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || raw;
};

export const formatPdfSize = (bytes) => {
    const num = Number(bytes);
    if (!Number.isFinite(num) || num <= 0) return '';
    if (num < 1024) return `${num} B`;
    if (num < 1024 * 1024) return `${(num / 1024).toFixed(0)} KB`;
    return `${(num / (1024 * 1024)).toFixed(1)} MB`;
};

export const createLibraryFolder = (name, existingFolders = []) => {
    const clean = String(name || '').trim();
    if (!clean) return null;
    const norm = normalizeLibraryText(clean);
    const duplicate = (Array.isArray(existingFolders) ? existingFolders : []).find(
        f => f && normalizeLibraryText(f.name) === norm
    );
    if (duplicate) return duplicate;

    return {
        id: `lfolder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: clean,
        createdAt: new Date().toISOString()
    };
};

export const createLibraryTag = (name, colorId = 'magenta', existingTags = []) => {
    const clean = String(name || '').trim();
    if (!clean) return null;
    const norm = normalizeLibraryText(clean);
    const duplicate = (Array.isArray(existingTags) ? existingTags : []).find(
        tag => tag && normalizeLibraryText(tag.name) === norm
    );
    if (duplicate) return duplicate;

    const validColor = LIBRARY_TAG_COLORS.some(c => c.id === colorId) ? colorId : 'magenta';
    return {
        id: `ltag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: clean,
        color: validColor,
        createdAt: new Date().toISOString()
    };
};

export const createLibraryDocMeta = ({
    id = null,
    name = '',
    fileName = '',
    mimeType = 'application/pdf',
    size = 0,
    folderId = null,
    tags = [],
    bookmarkPage = '',
    notes = ''
} = {}) => {
    const cleanName = String(name || '').trim() || stripPdfExtension(fileName);
    const safeSize = Number.isFinite(Number(size)) && Number(size) > 0 ? Number(size) : 0;
    const parsedPage = parseInt(bookmarkPage, 10);
    const safeBookmark = !Number.isNaN(parsedPage) && parsedPage > 0 ? Math.min(99999, parsedPage) : null;

    return {
        id: id || `ldoc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        fileName: String(fileName || `${cleanName}.pdf`),
        mimeType: String(mimeType || 'application/pdf'),
        size: safeSize,
        folderId: folderId || null,
        tags: Array.isArray(tags) ? Array.from(new Set(tags.filter(Boolean))) : [],
        bookmarkPage: safeBookmark,
        notes: String(notes || '').trim(),
        createdAt: new Date().toISOString()
    };
};

export const toggleDocTag = (doc, tagId) => {
    if (!doc || !tagId) return doc;
    const current = Array.isArray(doc.tags) ? doc.tags : [];
    const exists = current.includes(tagId);
    return {
        ...doc,
        tags: exists ? current.filter(id => id !== tagId) : [...current, tagId]
    };
};

export const removeFolderFromDocs = (docs = [], folderId) => {
    if (!Array.isArray(docs) || !folderId) return Array.isArray(docs) ? docs : [];
    return docs.map(d => (d && d.folderId === folderId ? { ...d, folderId: null } : d));
};

export const removeTagFromDocs = (docs = [], tagId) => {
    if (!Array.isArray(docs) || !tagId) return Array.isArray(docs) ? docs : [];
    return docs.map(d => {
        if (!d || !Array.isArray(d.tags) || !d.tags.includes(tagId)) return d;
        return { ...d, tags: d.tags.filter(id => id !== tagId) };
    });
};

/**
 * Filtra PDFs por pasta ('all' | 'unassigned' | folderId), tag selecionada ('all' | tagId)
 * e busca por nome do documento, nome do arquivo ou anotações (sem acentos).
 */
export const filterLibraryDocs = (docs = [], { searchQuery = '', folderId = 'all', selectedTagId = 'all' } = {}) => {
    if (!Array.isArray(docs)) return [];
    const normQuery = normalizeLibraryText(searchQuery);

    return docs.filter(doc => {
        if (!doc || typeof doc !== 'object') return false;

        if (folderId === 'unassigned') {
            if (doc.folderId) return false;
        } else if (folderId && folderId !== 'all') {
            if (doc.folderId !== folderId) return false;
        }

        if (selectedTagId && selectedTagId !== 'all') {
            const dTags = Array.isArray(doc.tags) ? doc.tags : [];
            if (!dTags.includes(selectedTagId)) return false;
        }

        if (normQuery) {
            const matchName = normalizeLibraryText(doc.name).includes(normQuery);
            const matchFile = normalizeLibraryText(doc.fileName).includes(normQuery);
            const matchNotes = normalizeLibraryText(doc.notes).includes(normQuery);
            if (!matchName && !matchFile && !matchNotes) return false;
        }

        return true;
    });
};

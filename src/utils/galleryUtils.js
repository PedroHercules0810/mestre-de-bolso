// ============================================================================
// MESTRE DE BOLSO — Motor da Aba Imagens (Galeria, Pastas, Tags & Vínculos)
// Suporta vincular imagens a: Fichas (character), Monstros, Itens e Magias
// ============================================================================

export const GALLERY_TAG_COLORS = [
    { id: 'magenta', labelPt: 'Magenta', labelEn: 'Magenta', pill: 'bg-[#FF1457]/20 text-[#FF1457] border-[#FF1457]/50', active: 'bg-[#FF1457] text-white border-[#FF1457]' },
    { id: 'emerald', labelPt: 'Esmeralda', labelEn: 'Emerald', pill: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', active: 'bg-emerald-600 text-white border-emerald-400' },
    { id: 'amber', labelPt: 'Âmbar', labelEn: 'Amber', pill: 'bg-amber-500/20 text-amber-300 border-amber-500/40', active: 'bg-amber-600 text-white border-amber-400' },
    { id: 'sky', labelPt: 'Azul', labelEn: 'Sky', pill: 'bg-sky-500/20 text-sky-300 border-sky-500/40', active: 'bg-sky-600 text-white border-sky-400' },
    { id: 'purple', labelPt: 'Púrpura', labelEn: 'Purple', pill: 'bg-purple-500/20 text-purple-300 border-purple-500/40', active: 'bg-purple-600 text-white border-purple-400' },
    { id: 'rose', labelPt: 'Rubi', labelEn: 'Ruby', pill: 'bg-rose-500/20 text-rose-300 border-rose-500/40', active: 'bg-rose-600 text-white border-rose-400' }
];

export const LINK_ENTITY_TYPES = [
    { id: 'character', pt: 'Ficha', en: 'Sheet', pluralPt: 'Fichas', pluralEn: 'Sheets' },
    { id: 'monster', pt: 'Monstro', en: 'Monster', pluralPt: 'Monstros', pluralEn: 'Monsters' },
    { id: 'item', pt: 'Item', en: 'Item', pluralPt: 'Itens', pluralEn: 'Items' },
    { id: 'spell', pt: 'Magia', en: 'Spell', pluralPt: 'Magias', pluralEn: 'Spells' }
];

const VALID_LINK_TYPES = new Set(LINK_ENTITY_TYPES.map(t => t.id));

export const getGalleryTagColorClasses = (colorId) => {
    return GALLERY_TAG_COLORS.find(c => c.id === colorId) || GALLERY_TAG_COLORS[0];
};

export const getLinkTypeLabel = (typeId, lang = 'pt') => {
    const found = LINK_ENTITY_TYPES.find(t => t.id === typeId);
    if (!found) return String(typeId || '');
    return lang === 'pt' ? found.pt : found.en;
};

export const normalizeGalleryText = (str) => {
    if (!str) return '';
    return String(str)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
};

export const stripImageExtension = (fileName) => {
    const raw = String(fileName || '').trim();
    if (!raw) return 'Imagem sem título';
    return raw.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || raw;
};

export const formatImageSize = (bytes) => {
    const num = Number(bytes);
    if (!Number.isFinite(num) || num <= 0) return '';
    if (num < 1024) return `${num} B`;
    if (num < 1024 * 1024) return `${(num / 1024).toFixed(0)} KB`;
    return `${(num / (1024 * 1024)).toFixed(1)} MB`;
};

export const normalizeEntityLink = (link) => {
    if (!link || typeof link !== 'object') return null;
    const type = String(link.type || '').trim();
    const id = String(link.id || '').trim();
    if (!VALID_LINK_TYPES.has(type) || !id) return null;
    const label = String(link.label || id).trim();
    return { type, id, label };
};

export const createGalleryFolder = (name, existingFolders = []) => {
    const clean = String(name || '').trim();
    if (!clean) return null;
    const norm = normalizeGalleryText(clean);
    const duplicate = (Array.isArray(existingFolders) ? existingFolders : []).find(
        f => f && normalizeGalleryText(f.name) === norm
    );
    if (duplicate) return duplicate;

    return {
        id: `gfolder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: clean,
        createdAt: new Date().toISOString()
    };
};

export const createGalleryTag = (name, colorId = 'magenta', existingTags = []) => {
    const clean = String(name || '').trim();
    if (!clean) return null;
    const norm = normalizeGalleryText(clean);
    const duplicate = (Array.isArray(existingTags) ? existingTags : []).find(
        tag => tag && normalizeGalleryText(tag.name) === norm
    );
    if (duplicate) return duplicate;

    const validColor = GALLERY_TAG_COLORS.some(c => c.id === colorId) ? colorId : 'magenta';
    return {
        id: `gtag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: clean,
        color: validColor,
        createdAt: new Date().toISOString()
    };
};

export const createGalleryImageMeta = ({
    id = null,
    name = '',
    fileName = '',
    mimeType = 'image/png',
    size = 0,
    folderId = null,
    tags = [],
    notes = '',
    links = []
} = {}) => {
    const cleanName = String(name || '').trim() || stripImageExtension(fileName);
    const safeSize = Number.isFinite(Number(size)) && Number(size) > 0 ? Number(size) : 0;

    const dedupedLinks = [];
    const seenKeys = new Set();
    if (Array.isArray(links)) {
        for (const rawLink of links) {
            const norm = normalizeEntityLink(rawLink);
            if (!norm) continue;
            const key = `${norm.type}:${norm.id}`;
            if (seenKeys.has(key)) continue;
            seenKeys.add(key);
            dedupedLinks.push(norm);
        }
    }

    return {
        id: id || `gimg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        fileName: String(fileName || `${cleanName}.png`),
        mimeType: String(mimeType || 'image/png'),
        size: safeSize,
        folderId: folderId || null,
        tags: Array.isArray(tags) ? Array.from(new Set(tags.filter(Boolean))) : [],
        notes: String(notes || '').trim(),
        links: dedupedLinks,
        createdAt: new Date().toISOString()
    };
};

export const addLinkToImage = (image, rawLink) => {
    if (!image || typeof image !== 'object') return image;
    const norm = normalizeEntityLink(rawLink);
    if (!norm) return image;
    const current = Array.isArray(image.links) ? image.links : [];
    const exists = current.some(l => l && l.type === norm.type && l.id === norm.id);
    if (exists) return image;
    return {
        ...image,
        links: [...current, norm]
    };
};

export const removeLinkFromImage = (image, type, entityId) => {
    if (!image || typeof image !== 'object' || !type || !entityId) return image;
    const current = Array.isArray(image.links) ? image.links : [];
    return {
        ...image,
        links: current.filter(l => !(l && l.type === type && l.id === entityId))
    };
};

/**
 * Retorna todas as imagens vinculadas a uma Ficha, Monstro, Item ou Magia.
 */
export const getImagesLinkedToEntity = (images = [], type, entityId) => {
    if (!Array.isArray(images) || !type || !entityId) return [];
    const targetId = String(entityId);
    return images.filter(img =>
        img &&
        Array.isArray(img.links) &&
        img.links.some(l => l && l.type === type && String(l.id) === targetId)
    );
};

export const removeFolderFromImages = (images = [], folderId) => {
    if (!Array.isArray(images) || !folderId) return Array.isArray(images) ? images : [];
    return images.map(img => (img && img.folderId === folderId ? { ...img, folderId: null } : img));
};

export const removeTagFromImages = (images = [], tagId) => {
    if (!Array.isArray(images) || !tagId) return Array.isArray(images) ? images : [];
    return images.map(img => {
        if (!img || !Array.isArray(img.tags) || !img.tags.includes(tagId)) return img;
        return { ...img, tags: img.tags.filter(id => id !== tagId) };
    });
};

export const filterGalleryImages = (images = [], { searchQuery = '', folderId = 'all', selectedTagId = 'all' } = {}) => {
    if (!Array.isArray(images)) return [];
    const normQuery = normalizeGalleryText(searchQuery);

    return images.filter(img => {
        if (!img || typeof img !== 'object') return false;

        if (folderId === 'unassigned') {
            if (img.folderId) return false;
        } else if (folderId && folderId !== 'all') {
            if (img.folderId !== folderId) return false;
        }

        if (selectedTagId && selectedTagId !== 'all') {
            const iTags = Array.isArray(img.tags) ? img.tags : [];
            if (!iTags.includes(selectedTagId)) return false;
        }

        if (normQuery) {
            const matchName = normalizeGalleryText(img.name).includes(normQuery);
            const matchFile = normalizeGalleryText(img.fileName).includes(normQuery);
            const matchNotes = normalizeGalleryText(img.notes).includes(normQuery);
            const matchLink = Array.isArray(img.links) && img.links.some(l => normalizeGalleryText(l?.label).includes(normQuery));
            if (!matchName && !matchFile && !matchNotes && !matchLink) return false;
        }

        return true;
    });
};

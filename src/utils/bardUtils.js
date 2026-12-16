// ============================================================================
// MESTRE DE BOLSO — Motor da Aba Bardo (Áudios, Pastas, Tags & Filtros)
// ============================================================================

export const BARD_TAG_COLORS = [
    { id: 'magenta', labelPt: 'Magenta', labelEn: 'Magenta', pill: 'bg-[#FF1457]/20 text-[#FF1457] border-[#FF1457]/50', active: 'bg-[#FF1457] text-white border-[#FF1457]' },
    { id: 'emerald', labelPt: 'Esmeralda', labelEn: 'Emerald', pill: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', active: 'bg-emerald-600 text-white border-emerald-400' },
    { id: 'amber', labelPt: 'Âmbar', labelEn: 'Amber', pill: 'bg-amber-500/20 text-amber-300 border-amber-500/40', active: 'bg-amber-600 text-white border-amber-400' },
    { id: 'sky', labelPt: 'Azul', labelEn: 'Sky', pill: 'bg-sky-500/20 text-sky-300 border-sky-500/40', active: 'bg-sky-600 text-white border-sky-400' },
    { id: 'purple', labelPt: 'Púrpura', labelEn: 'Purple', pill: 'bg-purple-500/20 text-purple-300 border-purple-500/40', active: 'bg-purple-600 text-white border-purple-400' },
    { id: 'rose', labelPt: 'Rubi', labelEn: 'Ruby', pill: 'bg-rose-500/20 text-rose-300 border-rose-500/40', active: 'bg-rose-600 text-white border-rose-400' }
];

export const getTagColorClasses = (colorId) => {
    return BARD_TAG_COLORS.find(c => c.id === colorId) || BARD_TAG_COLORS[0];
};

export const normalizeBardText = (str) => {
    if (!str) return '';
    return String(str)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
};

export const stripFileExtension = (fileName) => {
    const raw = String(fileName || '').trim();
    if (!raw) return 'Áudio sem título';
    return raw.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || raw;
};

export const formatAudioDuration = (seconds) => {
    const num = Number(seconds);
    if (!Number.isFinite(num) || num <= 0) return '--:--';
    const totalSec = Math.floor(num);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (v) => String(v).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
};

export const formatFileSize = (bytes) => {
    const num = Number(bytes);
    if (!Number.isFinite(num) || num <= 0) return '';
    if (num < 1024) return `${num} B`;
    if (num < 1024 * 1024) return `${(num / 1024).toFixed(0)} KB`;
    return `${(num / (1024 * 1024)).toFixed(1)} MB`;
};

export const createBardFolder = (name, existingFolders = []) => {
    const clean = String(name || '').trim();
    if (!clean) return null;
    const norm = normalizeBardText(clean);
    const duplicate = (Array.isArray(existingFolders) ? existingFolders : []).find(
        f => f && normalizeBardText(f.name) === norm
    );
    if (duplicate) return duplicate;

    return {
        id: `bfolder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: clean,
        createdAt: new Date().toISOString()
    };
};

export const createBardTag = (name, colorId = 'magenta', existingTags = []) => {
    const clean = String(name || '').trim();
    if (!clean) return null;
    const norm = normalizeBardText(clean);
    const duplicate = (Array.isArray(existingTags) ? existingTags : []).find(
        tag => tag && normalizeBardText(tag.name) === norm
    );
    if (duplicate) return duplicate;

    const validColor = BARD_TAG_COLORS.some(c => c.id === colorId) ? colorId : 'magenta';
    return {
        id: `btag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: clean,
        color: validColor,
        createdAt: new Date().toISOString()
    };
};

export const createBardTrackMeta = ({
    id = null,
    name = '',
    fileName = '',
    mimeType = 'audio/mpeg',
    size = 0,
    duration = 0,
    folderId = null,
    tags = [],
    loop = true,
    volume = 0.85
} = {}) => {
    const cleanName = String(name || '').trim() || stripFileExtension(fileName);
    const safeVol = Number.isFinite(Number(volume)) ? Math.max(0, Math.min(1, Number(volume))) : 0.85;
    const safeDuration = Number.isFinite(Number(duration)) && Number(duration) > 0 ? Number(duration) : 0;
    const safeSize = Number.isFinite(Number(size)) && Number(size) > 0 ? Number(size) : 0;

    return {
        id: id || `btrack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        fileName: String(fileName || cleanName),
        mimeType: String(mimeType || 'audio/mpeg'),
        size: safeSize,
        duration: safeDuration,
        folderId: folderId || null,
        tags: Array.isArray(tags) ? Array.from(new Set(tags.filter(Boolean))) : [],
        loop: Boolean(loop),
        volume: safeVol,
        createdAt: new Date().toISOString()
    };
};

export const toggleTrackTag = (track, tagId) => {
    if (!track || !tagId) return track;
    const current = Array.isArray(track.tags) ? track.tags : [];
    const exists = current.includes(tagId);
    return {
        ...track,
        tags: exists ? current.filter(id => id !== tagId) : [...current, tagId]
    };
};

export const removeFolderFromTracks = (tracks = [], folderId) => {
    if (!Array.isArray(tracks) || !folderId) return Array.isArray(tracks) ? tracks : [];
    return tracks.map(t => (t && t.folderId === folderId ? { ...t, folderId: null } : t));
};

export const removeTagFromTracks = (tracks = [], tagId) => {
    if (!Array.isArray(tracks) || !tagId) return Array.isArray(tracks) ? tracks : [];
    return tracks.map(t => {
        if (!t || !Array.isArray(t.tags) || !t.tags.includes(tagId)) return t;
        return { ...t, tags: t.tags.filter(id => id !== tagId) };
    });
};

/**
 * Filtra áudios por pasta ('all' | 'unassigned' | folderId), tag selecionada ('all' | tagId)
 * e busca por nome do áudio (insensível a acentos e maiúsculas).
 */
export const filterBardTracks = (tracks = [], { searchQuery = '', folderId = 'all', selectedTagId = 'all' } = {}) => {
    if (!Array.isArray(tracks)) return [];
    const normQuery = normalizeBardText(searchQuery);

    return tracks.filter(track => {
        if (!track || typeof track !== 'object') return false;

        if (folderId === 'unassigned') {
            if (track.folderId) return false;
        } else if (folderId && folderId !== 'all') {
            if (track.folderId !== folderId) return false;
        }

        if (selectedTagId && selectedTagId !== 'all') {
            const tTags = Array.isArray(track.tags) ? track.tags : [];
            if (!tTags.includes(selectedTagId)) return false;
        }

        if (normQuery) {
            const matchName = normalizeBardText(track.name).includes(normQuery);
            const matchFile = normalizeBardText(track.fileName).includes(normQuery);
            if (!matchName && !matchFile) return false;
        }

        return true;
    });
};

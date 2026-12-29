import React, { useState, useEffect, createContext, useContext } from 'react';
import { DICTIONARY } from '../constants/dictionary';
import { XP_BUDGET_5E } from '../constants/gameData';
import { STORE_MONSTERS, STORE_ITEMS, STORE_SPELLS, saveDataToDB, getAllDataFromDB, deleteDataFromDB, clearAllDBStores } from '../services/db';
import { initTranslationCache } from '../services/translatorService';
import { safeText, getDeepStat } from '../utils/helpers';
import { translateName } from '../utils/translators';
import { getMonsterEnvironments } from '../utils/environmentMapper';
import { generateEncounterLoot } from '../utils/lootGenerator';
import { addLinkToImage, removeLinkFromImage } from '../utils/galleryUtils';
import { createBackupPayload, mergeRecordsByKey } from '../utils/backupUtils';
import {
  clampXp,
  createCampaignSession,
  createLinkedCharacterPlayer,
  createManualCampaignPlayer,
  resolveCampaignPlayers,
  buildEncounterSnapshotFromTracker
} from '../utils/campaignUtils';

export const AppContext = createContext();

export const useAppContext = () => useContext(AppContext);

const loadSafeArrayFromStorage = (key) => {
  try {
    const saved = localStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed.filter(item => item && typeof item === 'object') : [];
  } catch (e) {
    console.error(`Failed to load ${key}`, e);
    return [];
  }
};

const loadSafeCombatState = () => {
  try {
    const saved = localStorage.getItem('mestre_combat_state');
    if (!saved) return { tracker: [], currentTurn: -1, round: 1 };
    const parsed = JSON.parse(saved);
    const safeTracker = Array.isArray(parsed?.tracker)
      ? parsed.tracker.filter(item => item && typeof item === 'object')
      : [];
    const rawTurn = parseInt(parsed?.currentTurn, 10);
    const safeTurn = safeTracker.length === 0
      ? -1
      : (Number.isNaN(rawTurn) ? 0 : Math.max(0, Math.min(safeTracker.length - 1, rawTurn)));
    const rawRound = parseInt(parsed?.round, 10);
    const safeRound = Number.isNaN(rawRound) ? 1 : Math.max(1, rawRound);
    return { tracker: safeTracker, currentTurn: safeTurn, round: safeRound };
  } catch (e) {
    console.error('Failed to load combat state', e);
    return { tracker: [], currentTurn: -1, round: 1 };
  }
};

const generateSafeId = (prefix) => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

export const AppProvider = ({ children }) => {
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem('mestre_lang');
      return saved === 'en' || saved === 'pt' ? saved : 'pt';
    } catch {
      return 'pt';
    }
  });
  const [unitSystem, setUnitSystem] = useState(() => {
    try {
      const saved = localStorage.getItem('mestre_unit_system');
      return saved === 'ft' || saved === 'm' ? saved : 'm';
    } catch {
      return 'm';
    }
  });
  const [monsters, setMonsters] = useState([]);
  const [items, setItems] = useState([]);
  const [spells, setSpells] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);
  const [itemsTab, setItemsTab] = useState('compendium'); 
  
  const [encounter, setEncounter] = useState(null);
  const [initialCombat] = useState(() => loadSafeCombatState());
  const [tracker, setTracker] = useState(initialCombat.tracker);
  const [currentTurn, setCurrentTurn] = useState(initialCombat.currentTurn);
  const [round, setRound] = useState(initialCombat.round);
  const [encounterError, setEncounterError] = useState(null);
  const [campaigns, setCampaigns] = useState(() => loadSafeArrayFromStorage('mestre_campaigns'));
  const [homebrewMonsters, setHomebrewMonsters] = useState(() => loadSafeArrayFromStorage('mestre_homebrew_monsters'));
  const [homebrewItems, setHomebrewItems] = useState(() => loadSafeArrayFromStorage('mestre_homebrew_items'));
  const [homebrewSpells, setHomebrewSpells] = useState(() => loadSafeArrayFromStorage('mestre_homebrew_spells'));
  const [homebrewClasses, setHomebrewClasses] = useState(() => loadSafeArrayFromStorage('mestre_homebrew_classes'));
  const [compendiumClasses, setCompendiumClasses] = useState(() => loadSafeArrayFromStorage('mestre_compendium_classes'));
  const [homebrewRaces, setHomebrewRaces] = useState(() => loadSafeArrayFromStorage('mestre_homebrew_races'));
  const [compendiumRaces, setCompendiumRaces] = useState(() => loadSafeArrayFromStorage('mestre_compendium_races'));
  const [characters, setCharacters] = useState(() => loadSafeArrayFromStorage('mestre_characters'));
  const [bardFolders, setBardFolders] = useState(() => loadSafeArrayFromStorage('mestre_bard_folders'));
  const [bardTags, setBardTags] = useState(() => loadSafeArrayFromStorage('mestre_bard_tags'));
  const [bardTracks, setBardTracks] = useState(() => loadSafeArrayFromStorage('mestre_bard_tracks'));
  const [libraryFolders, setLibraryFolders] = useState(() => loadSafeArrayFromStorage('mestre_library_folders'));
  const [libraryTags, setLibraryTags] = useState(() => loadSafeArrayFromStorage('mestre_library_tags'));
  const [libraryDocs, setLibraryDocs] = useState(() => loadSafeArrayFromStorage('mestre_library_docs'));
  const [galleryFolders, setGalleryFolders] = useState(() => loadSafeArrayFromStorage('mestre_gallery_folders'));
  const [galleryTags, setGalleryTags] = useState(() => loadSafeArrayFromStorage('mestre_gallery_tags'));
  const [galleryImages, setGalleryImages] = useState(() => loadSafeArrayFromStorage('mestre_gallery_images'));

  useEffect(() => {
    try {
      localStorage.setItem('mestre_lang', lang);
    } catch (e) {
      console.error("Failed to save language", e);
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_unit_system', unitSystem);
    } catch (e) {
      console.error("Failed to save unit system", e);
    }
  }, [unitSystem]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_campaigns', JSON.stringify(campaigns));
    } catch (e) {
      console.error("Failed to save campaigns", e);
    }
  }, [campaigns]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_homebrew_monsters', JSON.stringify(homebrewMonsters));
    } catch (e) {
      console.error("Failed to save homebrew monsters", e);
    }
  }, [homebrewMonsters]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_homebrew_items', JSON.stringify(homebrewItems));
    } catch (e) {
      console.error("Failed to save homebrew items", e);
    }
  }, [homebrewItems]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_homebrew_spells', JSON.stringify(homebrewSpells));
    } catch (e) {
      console.error("Failed to save homebrew spells", e);
    }
  }, [homebrewSpells]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_homebrew_classes', JSON.stringify(homebrewClasses));
    } catch (e) {
      console.error("Failed to save homebrew classes", e);
    }
  }, [homebrewClasses]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_compendium_classes', JSON.stringify(compendiumClasses));
    } catch (e) {
      console.error("Failed to save compendium classes", e);
    }
  }, [compendiumClasses]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_homebrew_races', JSON.stringify(homebrewRaces));
    } catch (e) {
      console.error("Failed to save homebrew races", e);
    }
  }, [homebrewRaces]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_compendium_races', JSON.stringify(compendiumRaces));
    } catch (e) {
      console.error("Failed to save compendium races", e);
    }
  }, [compendiumRaces]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_characters', JSON.stringify(characters));
    } catch (e) {
      console.error("Failed to save characters", e);
    }
  }, [characters]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_bard_folders', JSON.stringify(bardFolders));
    } catch (e) {
      console.error("Failed to save bard folders", e);
    }
  }, [bardFolders]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_bard_tags', JSON.stringify(bardTags));
    } catch (e) {
      console.error("Failed to save bard tags", e);
    }
  }, [bardTags]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_bard_tracks', JSON.stringify(bardTracks));
    } catch (e) {
      console.error("Failed to save bard tracks", e);
    }
  }, [bardTracks]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_library_folders', JSON.stringify(libraryFolders));
    } catch (e) {
      console.error("Failed to save library folders", e);
    }
  }, [libraryFolders]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_library_tags', JSON.stringify(libraryTags));
    } catch (e) {
      console.error("Failed to save library tags", e);
    }
  }, [libraryTags]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_library_docs', JSON.stringify(libraryDocs));
    } catch (e) {
      console.error("Failed to save library docs", e);
    }
  }, [libraryDocs]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_gallery_folders', JSON.stringify(galleryFolders));
    } catch (e) {
      console.error("Failed to save gallery folders", e);
    }
  }, [galleryFolders]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_gallery_tags', JSON.stringify(galleryTags));
    } catch (e) {
      console.error("Failed to save gallery tags", e);
    }
  }, [galleryTags]);

  useEffect(() => {
    try {
      localStorage.setItem('mestre_gallery_images', JSON.stringify(galleryImages));
    } catch (e) {
      console.error("Failed to save gallery images", e);
    }
  }, [galleryImages]);

  const linkImageToEntity = (imageId, link) => {
    if (!imageId || !link) return;
    setGalleryImages(prev => prev.map(img => (img.id === imageId ? addLinkToImage(img, link) : img)));
  };

  const unlinkImageFromEntity = (imageId, type, entityId) => {
    if (!imageId || !type || !entityId) return;
    setGalleryImages(prev => prev.map(img => (img.id === imageId ? removeLinkFromImage(img, type, entityId) : img)));
  };

  useEffect(() => {
    try {
      if (tracker.length === 0 && currentTurn === -1 && round === 1) {
        localStorage.removeItem('mestre_combat_state');
      } else {
        localStorage.setItem('mestre_combat_state', JSON.stringify({ tracker, currentTurn, round }));
      }
    } catch (e) {
      console.error("Failed to save combat state", e);
    }
  }, [tracker, currentTurn, round]);

  const clearTracker = () => {
    setTracker([]);
    setCurrentTurn(-1);
    setRound(1);
    try {
      localStorage.removeItem('mestre_combat_state');
    } catch (e) {
      console.error("Failed to clear combat state", e);
    }
  };
  
  const [debugLogs, setDebugLogs] = useState(["[SISTEMA] Aguardando ações..."]);
  const t = DICTIONARY[lang];

  const addLog = (msg) => {
    setDebugLogs(prev => {
        const time = new Date().toLocaleTimeString('pt-BR', {hour12: false});
        return [`[${time}] ${msg}`, ...prev].slice(0, 40);
    });
  };

  const showToast = (msg) => {
    setToastMsg(msg);
  };

  const loadCache = async () => {
    try {
      const transCount = await initTranslationCache();
      const monsterData = await getAllDataFromDB(STORE_MONSTERS);
      const sortedMonsters = (Array.isArray(monsterData) ? monsterData : [])
        .filter(m => m && typeof m === 'object')
        .sort((a, b) => safeText(a.name).localeCompare(safeText(b.name)));
      setMonsters(sortedMonsters);
      
      const itemData = await getAllDataFromDB(STORE_ITEMS);
      const sortedItems = (Array.isArray(itemData) ? itemData : [])
        .filter(i => i && typeof i === 'object')
        .sort((a, b) => safeText(a.name).localeCompare(safeText(b.name)));
      setItems(sortedItems);

      const spellData = await getAllDataFromDB(STORE_SPELLS);
      const sortedSpells = (Array.isArray(spellData) ? spellData : [])
        .filter(s => s && typeof s === 'object')
        .sort((a, b) => safeText(a.name).localeCompare(safeText(b.name)));
      setSpells(sortedSpells);

      addLog(`Cache carregado: ${sortedMonsters.length} monstros, ${sortedItems.length} itens, ${sortedSpells.length} magias, ${transCount} traduções.`);
    } catch (e) {
      console.error("Cache Error:", e);
      addLog("Erro crítico ao carregar cache local.");
    }
  };

  useEffect(() => { loadCache(); }, []);

  const syncData = async (type) => {
    if (isSyncing) return;
    setIsSyncing(true);
    let totalSaved = 0;
    const MAX_PAGES = 100;
    const FETCH_TIMEOUT_MS = 25000;

    const isSafeOpen5eUrl = (candidate) => {
        if (!candidate || typeof candidate !== 'string') return false;
        try {
            const parsed = new URL(candidate);
            return parsed.protocol === 'https:' && parsed.hostname === 'api.open5e.com';
        } catch {
            return false;
        }
    };
    
    const fetchPageAndSave = async (fetchUrl, storeName, categoryTag = null) => {
        if (!isSafeOpen5eUrl(fetchUrl)) {
            throw new Error('URL de sincronização bloqueada por segurança.');
        }
        addLog(`Baixando...`);
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;
        let response;
        try {
            response = await fetch(fetchUrl, controller ? { signal: controller.signal } : undefined);
        } finally {
            if (timer) clearTimeout(timer);
        }
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        
        if (data && Array.isArray(data.results) && data.results.length > 0) {
            let itemsToSave = data.results;
            if (storeName === STORE_ITEMS) {
                 itemsToSave = itemsToSave.map(i => ({ ...i, open5e_category: categoryTag || type }));
            }
            const savedCount = await saveDataToDB(storeName, itemsToSave);
            totalSaved += savedCount;
            addLog(`Sucesso: ${totalSaved} registros salvos.`);
        }
        const nextUrl = data?.next || null;
        return nextUrl && isSafeOpen5eUrl(nextUrl) ? nextUrl : null;
    };

    const runPaginatedSync = async (initialUrl, storeName, categoryTag = null) => {
        const visited = new Set();
        let url = initialUrl;
        let pages = 0;
        while (url && !visited.has(url) && pages < MAX_PAGES) {
            visited.add(url);
            url = await fetchPageAndSave(url, storeName, categoryTag);
            pages++;
        }
    };

    try {
        if (type === 'monsters') {
            addLog("Iniciando sync de Monstros (SRD 2024)...");
            await runPaginatedSync('https://api.open5e.com/v2/creatures/?document__key__in=srd-2024&limit=100', STORE_MONSTERS);
        } else if (type === 'items') {
             addLog("Iniciando sync de Itens...");
             const endpoints = ['magicitems', 'weapons', 'armor'];
             for (const ep of endpoints) {
                 addLog(`Baixando categoria: ${ep}...`);
                 await runPaginatedSync(`https://api.open5e.com/v1/${ep}/?limit=100`, STORE_ITEMS, ep);
             }
        } else if (type === 'spells') {
             addLog("Iniciando sync do Grimório (D&D 5.5e / SRD 2024)...");
             await runPaginatedSync('https://api.open5e.com/v2/spells/?document__key__in=srd-2024&limit=100', STORE_SPELLS);
        }
        addLog(`Sincronização concluída!`);
        await loadCache();
    } catch (error) {
        console.error(error);
        addLog(`Falha na Sincronização: ${error.message}`);
    } finally {
        setIsSyncing(false);
    }
  };

  const generateEncounter = (partySize, level, difficulty, filters = {}, budgetMultiplier = 1, style = 'balanced', force = false) => {
    setEncounterError(null);
    if (monsters.length === 0) {
        addLog("ERRO: O Cache de monstros está vazio.");
        setEncounterError("noMonsters");
        return false;
    }

    const safePartySize = Math.max(1, Math.min(20, parseInt(partySize, 10) || 4));
    const safeLevel = Math.max(1, Math.min(20, parseInt(level, 10) || 1));
    const safeMult = Number.isFinite(Number(budgetMultiplier)) ? Math.max(0.1, Math.min(10, Number(budgetMultiplier))) : 1;
    const safeFilters = filters && typeof filters === 'object' ? filters : {};

    const perCharBudget = XP_BUDGET_5E[safeLevel]?.[difficulty] || XP_BUDGET_5E[1]?.[difficulty] || 50;
    const baseTotalBudget = perCharBudget * safePartySize;
    let totalBudget = Math.max(10, Math.floor(baseTotalBudget * safeMult));
    
    let availableMonsters = monsters.filter(m => {
      if (!m || typeof m !== 'object') return false;
      let typeMatch = true;
      let envMatch = true;
      
      if (safeFilters.type && safeFilters.type !== 'Any') {
          const typeString = m.type && typeof m.type === 'object' ? String(m.type.name || m.type.desc || '') : String(m.type || '');
          typeMatch = typeString.toLowerCase().includes(safeFilters.type.toLowerCase());
      }
      if (safeFilters.environment && safeFilters.environment !== 'Any') {
          const monsterEnvs = getMonsterEnvironments(m);
          envMatch = monsterEnvs.some(env => env.toLowerCase() === safeFilters.environment.toLowerCase());
      }
      return typeMatch && envMatch && m.xp && m.xp > 0;
    });

    if (style === 'horde') {
        availableMonsters = availableMonsters.filter(m => m.xp <= (totalBudget / 4));
    }

    if (availableMonsters.length === 0) {
        addLog(`Falha Crítica: Orçamento de ${totalBudget} XP. Monstros compatíveis = 0.`);
        setEncounterError("noMonsters");
        return false;
    }

    const selected = {};
    let currentTotalXP = 0;
    let availableBudget = totalBudget;
    
    if (style === 'boss' && !force) {
        const bossBudget = totalBudget * 0.7;
        const potentialBosses = availableMonsters.filter(m => m.xp <= bossBudget * 1.1 && m.xp >= bossBudget * 0.5);
        if (potentialBosses.length > 0) {
            const boss = potentialBosses[Math.floor(Math.random() * potentialBosses.length)];
            selected[boss.slug] = { ...boss, count: 1, isBoss: true };
            currentTotalXP += boss.xp;
            availableBudget -= boss.xp;
            addLog(`BOSS Selecionado: ${safeText(boss.name)} (${boss.xp} XP)`);
        }
    }

    let attempts = 0;
    let addedSomething = true;

    while (availableBudget > 0 && addedSomething && attempts < 200) {
      addedSomething = false;
      const affordable = availableMonsters.filter(m => m.xp <= availableBudget * 1.1); 
      
      if (affordable.length > 0) {
        const choice = affordable[Math.floor(Math.random() * affordable.length)];
        if (selected[choice.slug]) {
          selected[choice.slug].count += 1;
        } else {
          selected[choice.slug] = { ...choice, count: 1 };
        }
        addedSomething = true;
        availableBudget -= choice.xp;
        currentTotalXP += choice.xp;
      }
      attempts++;
    }

    if (Object.keys(selected).length === 0) {
        if (force && availableMonsters.length > 0) {
            const weakest = availableMonsters.reduce((prev, curr) => (prev.xp < curr.xp) ? prev : curr);
            selected[weakest.slug] = { ...weakest, count: 1, isBoss: style === 'boss' };
            currentTotalXP += weakest.xp;
            addLog(`GERAÇÃO FORÇADA: Risco de TPK. Puxado: ${safeText(weakest.name)}.`);
        } else {
            if (budgetMultiplier >= 3) {
                addLog(`FALHA: Grupo fraco demais para os filtros escolhidos.`);
                setEncounterError("partyTooWeak");
            } else {
                addLog(`FALHA: Orçamento (${totalBudget} XP) baixo demais.`);
                setEncounterError("budgetTooLow");
            }
            return false;
        }
    }
    
    const finalMonsters = Object.values(selected);
    setEncounter({
      budget: totalBudget,
      totalXP: currentTotalXP,
      monsters: finalMonsters,
      loot: generateEncounterLoot(finalMonsters, items, lang)
    });
    return true;
  };

  const addMonsterToEncounter = (monster) => {
    if (!monster || typeof monster !== 'object') return;
    const monsterXp = Number(monster.xp) || 0;
    setEncounter(prev => {
        const current = prev || { budget: 0, totalXP: 0, monsters: [], loot: null };
        const existingIdx = current.monsters.findIndex(m => m.slug === monster.slug);
        let actualDelta = 1;
        const newMonsters = current.monsters.map((m, idx) => {
            if (idx !== existingIdx) return { ...m };
            const prevCount = Number(m.count) || 1;
            const nextCount = Math.min(100, prevCount + 1);
            actualDelta = nextCount - prevCount;
            return { ...m, count: nextCount };
        });
        
        if (existingIdx < 0) {
            newMonsters.push({ ...monster, xp: monsterXp, count: 1, isBoss: false });
        }
        
        const newTotalXP = (Number(current.totalXP) || 0) + (actualDelta * monsterXp);
        return { 
            ...current, 
            totalXP: newTotalXP, 
            monsters: newMonsters,
            loot: generateEncounterLoot(newMonsters, items, lang)
        };
    });
    showToast(`${translateName(safeText(monster.name), lang)} ${t.addedToEncounter}`);
  };

  const updateMonsterCount = (slug, delta) => {
    if (!encounter || !Array.isArray(encounter.monsters)) return;
    const idx = encounter.monsters.findIndex(m => m.slug === slug);
    if (idx === -1) return;

    const targetMonster = encounter.monsters[idx];
    const monsterXP = Number(targetMonster.xp) || 0;
    const prevCount = Number(targetMonster.count) || 1;
    const updatedCount = Math.min(100, prevCount + delta);
    const actualDelta = updatedCount - prevCount;
    if (actualDelta === 0) return;
    
    const newMonsters = encounter.monsters
        .map((m, i) => i === idx ? { ...m, count: updatedCount } : { ...m })
        .filter(m => m.count > 0);
    
    const newTotalXP = Math.max(0, (Number(encounter.totalXP) || 0) + (actualDelta * monsterXP));

    setEncounter({ 
        ...encounter, 
        totalXP: newTotalXP, 
        monsters: newMonsters,
        loot: newMonsters.length === 0 ? null : generateEncounterLoot(newMonsters, items, lang)
    });
  };

  const parseEntityStats = (m, existingTrackerCount) => {
      let hp = 10, ac = 10;
      try {
           if (m?.hit_points != null) {
               if (typeof m.hit_points === 'object') hp = m.hit_points.value || parseInt(m.hit_points.desc, 10) || 10;
               else hp = parseInt(m.hit_points, 10) || 10;
           }
           if (m?.armor_class != null) {
               if (Array.isArray(m.armor_class)) ac = m.armor_class[0]?.value || parseInt(m.armor_class[0]?.desc, 10) || 10;
               else if (typeof m.armor_class === 'object') ac = m.armor_class.value || parseInt(m.armor_class.desc, 10) || 10;
               else ac = parseInt(m.armor_class, 10) || 10;
           }
      } catch(e) { console.error("Error parsing stats", e) }

      hp = Math.max(1, Math.min(99999, hp));
      ac = Math.max(1, Math.min(99, ac));

      const dexMod = Math.floor(((getDeepStat(m, 'dexterity') || 10) - 10) / 2);
      const initRoll = Math.floor(Math.random() * 20) + 1 + dexMod;

      const baseOriginalName = safeText(m?.name) || 'Creature';
      let finalName = translateName(baseOriginalName, lang);
      if (existingTrackerCount > 0) {
          finalName = `${finalName} #${existingTrackerCount + 1}`;
      }

      return {
          id: generateSafeId(m?.slug || 'mob'),
          monsterSlug: m?.slug || null,
          challengeRating: safeText(m?.challenge_rating) || null,
          xp: clampXp(m?.xp ?? 0),
          originalName: baseOriginalName,
          name: finalName,
          initiative: initRoll,
          hp: hp,
          maxHp: hp,
          ac: ac,
          isPlayer: false,
          conditions: []
      };
  };

  const countExistingInTracker = (baseOriginalName, currentTracker) => {
      return currentTracker.filter(e => e.originalName === baseOriginalName).length;
  };

  const addToTracker = (customEncounter = null) => {
    const targetEncounter = customEncounter || encounter;
    if (!targetEncounter || !Array.isArray(targetEncounter.monsters) || targetEncounter.monsters.length === 0) return;
    let newTracker = [...tracker];
    
    targetEncounter.monsters.forEach(m => {
      if (!m || typeof m !== 'object') return;
      const baseOriginalName = safeText(m.name);
      const safeCount = Math.max(1, Math.min(100, parseInt(m.count, 10) || 1));
      for (let i = 0; i < safeCount; i++) {
        const existingCount = countExistingInTracker(baseOriginalName, newTracker);
        newTracker.push(parseEntityStats(m, existingCount));
      }
    });
    const activeId = tracker[currentTurn]?.id;
    newTracker.sort((a, b) => b.initiative - a.initiative);
    setTracker(newTracker);
    showToast(t.addToTracker);
    if (activeId) {
      const nextIdx = newTracker.findIndex(e => e.id === activeId);
      setCurrentTurn(nextIdx !== -1 ? nextIdx : (newTracker.length > 0 ? 0 : -1));
    } else if (currentTurn === -1 && newTracker.length > 0) {
      setCurrentTurn(0);
    }
  };

  const addEncounterToCampaign = (campaignId, customName = "", encounterData = null, sessionId = null) => {
    const targetEncounter = encounterData || encounter;
    if (!targetEncounter || !campaignId) return false;

    setCampaigns(prev => prev.map(camp => {
      if (camp.id !== campaignId) return camp;
      const existingEncounters = camp.encounters || [];
      const encounterIndex = existingEncounters.length + 1;
      const finalName = customName.trim() || `Encontro #${encounterIndex}`;
      const newSavedEncounter = {
        id: generateSafeId('enc'),
        name: finalName,
        sessionId: sessionId || null,
        budget: targetEncounter.budget || 0,
        totalXP: targetEncounter.totalXP || 0,
        monsters: (Array.isArray(targetEncounter.monsters) ? targetEncounter.monsters : []).map(m => ({ ...m })),
        loot: targetEncounter.loot ? { ...targetEncounter.loot } : null,
        createdAt: new Date().toISOString()
      };
      return {
        ...camp,
        encounters: [...existingEncounters, newSavedEncounter]
      };
    }));

    showToast(t.encounterSaved);
    return true;
  };

  const addCampaignSession = (campaignId, sessionData) => {
    if (!campaignId) return null;
    const targetCamp = campaigns.find(c => c.id === campaignId);
    const existing = Array.isArray(targetCamp?.sessions) ? targetCamp.sessions : [];
    const created = createCampaignSession(sessionData, existing);
    setCampaigns(prev => prev.map(camp => {
      if (camp.id !== campaignId) return camp;
      const currentSessions = Array.isArray(camp.sessions) ? camp.sessions : [];
      return { ...camp, sessions: [created, ...currentSessions] };
    }));
    showToast(t.sessionSaved);
    return created;
  };

  const updateCampaignSession = (campaignId, sessionId, updates) => {
    if (!campaignId || !sessionId) return;
    setCampaigns(prev => prev.map(camp => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        sessions: (camp.sessions || []).map(s => s.id === sessionId ? {
          ...s,
          title: String(updates?.title ?? s.title).trim() || s.title,
          date: String(updates?.date ?? s.date ?? '').trim(),
          summary: String(updates?.summary ?? s.summary ?? '').trim(),
          updatedAt: new Date().toISOString()
        } : s)
      };
    }));
    showToast(t.sessionSaved);
  };

  const deleteCampaignSession = (campaignId, sessionId) => {
    if (!campaignId || !sessionId) return;
    setCampaigns(prev => prev.map(camp => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        sessions: (camp.sessions || []).filter(s => s.id !== sessionId),
        notes: (camp.notes || []).map(n => n.sessionId === sessionId ? { ...n, sessionId: null } : n),
        encounters: (camp.encounters || []).map(e => e.sessionId === sessionId ? { ...e, sessionId: null } : e)
      };
    }));
  };

  const assignNoteToSession = (campaignId, noteId, sessionId) => {
    if (!campaignId || !noteId) return;
    setCampaigns(prev => prev.map(camp => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        notes: (camp.notes || []).map(n => n.id === noteId ? { ...n, sessionId: sessionId || null, updatedAt: new Date().toISOString() } : n)
      };
    }));
  };

  const assignEncounterToSession = (campaignId, encounterId, sessionId) => {
    if (!campaignId || !encounterId) return;
    setCampaigns(prev => prev.map(camp => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        encounters: (camp.encounters || []).map(e => e.id === encounterId ? { ...e, sessionId: sessionId || null } : e)
      };
    }));
  };

  const linkCharacterToCampaign = (campaignId, characterId, initialXp = null) => {
    if (!campaignId || !characterId) return false;
    const charObj = characters.find(c => c.id === characterId);
    if (!charObj) return false;

    const targetCamp = campaigns.find(c => c.id === campaignId);
    if (targetCamp && (targetCamp.players || []).some(p => p.characterId === characterId)) {
      return false;
    }

    const resolvedXp = initialXp != null ? clampXp(initialXp) : clampXp(charObj.xp ?? 0);
    const linkedEntry = createLinkedCharacterPlayer(charObj, resolvedXp);
    if (!linkedEntry) return false;

    if (initialXp != null) {
      setCharacters(prev => prev.map(c => c.id === characterId ? { ...c, xp: resolvedXp, updatedAt: new Date().toISOString() } : c));
    }

    setCampaigns(prev => prev.map(camp => {
      if (camp.id !== campaignId) return camp;
      const existing = Array.isArray(camp.players) ? camp.players : [];
      if (existing.some(p => p.characterId === characterId)) return camp;
      return { ...camp, players: [...existing, linkedEntry] };
    }));
    showToast(t.playerAddedToCampaign);
    return true;
  };

  const addManualPlayerToCampaign = (campaignId, playerData) => {
    if (!campaignId) return false;
    const entry = createManualCampaignPlayer(playerData);
    setCampaigns(prev => prev.map(camp => {
      if (camp.id !== campaignId) return camp;
      return { ...camp, players: [...(camp.players || []), entry] };
    }));
    showToast(t.playerAddedToCampaign);
    return true;
  };

  const unlinkPlayerFromCampaign = (campaignId, playerId) => {
    if (!campaignId || !playerId) return;
    setCampaigns(prev => prev.map(camp => {
      if (camp.id !== campaignId) return camp;
      return { ...camp, players: (camp.players || []).filter(p => p.id !== playerId) };
    }));
  };

  const updateCampaignPlayerXp = ({ campaignId, playerId, characterId, xp }) => {
    const safeXp = clampXp(xp);
    if (characterId) {
      setCharacters(prev => prev.map(c => c.id === characterId ? { ...c, xp: safeXp, updatedAt: new Date().toISOString() } : c));
      setCampaigns(prev => prev.map(camp => ({
        ...camp,
        players: (camp.players || []).map(p => p.characterId === characterId ? { ...p, xp: safeXp } : p)
      })));
    } else if (campaignId && playerId) {
      setCampaigns(prev => prev.map(camp => {
        if (camp.id !== campaignId) return camp;
        return {
          ...camp,
          players: (camp.players || []).map(p => p.id === playerId ? { ...p, xp: safeXp } : p)
        };
      }));
    }
    showToast(t.xpUpdatedToast);
  };

  const updateManualCampaignPlayer = (campaignId, playerId, updates) => {
    if (!campaignId || !playerId) return;
    setCampaigns(prev => prev.map(camp => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        players: (camp.players || []).map(p => {
          if (p.id !== playerId) return p;
          const nextLevel = updates?.level != null ? Math.max(1, Math.min(20, parseInt(updates.level, 10) || p.level || 1)) : p.level;
          const nextXp = updates?.xp != null ? clampXp(updates.xp) : p.xp;
          const nextHp = updates?.maxHp != null ? Math.max(1, Math.min(9999, parseInt(updates.maxHp, 10) || p.maxHp || 10)) : p.maxHp;
          const nextAc = updates?.ac != null ? Math.max(1, Math.min(99, parseInt(updates.ac, 10) || p.ac || 12)) : p.ac;
          return {
            ...p,
            name: updates?.name != null ? (String(updates.name).trim() || p.name) : p.name,
            level: nextLevel,
            xp: nextXp,
            maxHp: nextHp,
            ac: nextAc
          };
        })
      };
    }));
  };

  const awardXpToPlayers = (awards = []) => {
    if (!Array.isArray(awards) || awards.length === 0) return false;
    const charDeltaMap = new Map();
    const manualDeltaMap = new Map(); // key: `${campaignId}::${campaignPlayerId}` -> delta

    for (const award of awards) {
      if (!award) continue;
      const gain = clampXp(award.awardedXp ?? 0);
      if (gain <= 0) continue;
      if (award.characterId) {
        charDeltaMap.set(award.characterId, (charDeltaMap.get(award.characterId) || 0) + gain);
      } else if (award.campaignId && award.campaignPlayerId) {
        const key = `${award.campaignId}::${award.campaignPlayerId}`;
        manualDeltaMap.set(key, (manualDeltaMap.get(key) || 0) + gain);
      }
    }

    if (charDeltaMap.size === 0 && manualDeltaMap.size === 0) return false;

    const nextCharXpById = new Map();
    if (charDeltaMap.size > 0) {
      for (const c of characters) {
        if (c && charDeltaMap.has(c.id)) {
          nextCharXpById.set(c.id, clampXp((c.xp ?? 0) + charDeltaMap.get(c.id)));
        }
      }
      setCharacters(prev => prev.map(c => {
        if (!charDeltaMap.has(c.id)) return c;
        const nextXp = clampXp((c.xp ?? 0) + charDeltaMap.get(c.id));
        return { ...c, xp: nextXp, updatedAt: new Date().toISOString() };
      }));
    }

    setCampaigns(prev => prev.map(camp => {
      if (!Array.isArray(camp.players) || camp.players.length === 0) return camp;
      let changed = false;
      const nextPlayers = camp.players.map(p => {
        if (p.characterId && charDeltaMap.has(p.characterId)) {
          changed = true;
          const nextXp = nextCharXpById.has(p.characterId)
            ? nextCharXpById.get(p.characterId)
            : clampXp((p.xp ?? 0) + charDeltaMap.get(p.characterId));
          return { ...p, xp: nextXp };
        }
        const manualKey = `${camp.id}::${p.id}`;
        if (manualDeltaMap.has(manualKey)) {
          changed = true;
          return { ...p, xp: clampXp((p.xp ?? 0) + manualDeltaMap.get(manualKey)) };
        }
        return p;
      });
      return changed ? { ...camp, players: nextPlayers } : camp;
    }));

    showToast(t.xpDistributedToast);
    return true;
  };

  const addCampaignPlayersToTracker = (campaignId, selectedPlayerIds = null) => {
    const camp = campaigns.find(c => c.id === campaignId);
    if (!camp) return 0;
    const resolved = resolveCampaignPlayers(camp, characters);
    const chosen = Array.isArray(selectedPlayerIds)
      ? resolved.filter(p => selectedPlayerIds.includes(p.id))
      : resolved;

    if (chosen.length === 0) return 0;

    const activeId = tracker[currentTurn]?.id;
    const newEntities = chosen.map(player => {
      const initRoll = Math.floor(Math.random() * 20) + 1 + (parseInt(player.dexMod, 10) || 0);
      return {
        id: generateSafeId(player.characterId ? `char-${player.characterId}` : `cplayer-${player.id}`),
        characterId: player.characterId || null,
        campaignId: camp.id,
        campaignPlayerId: player.id,
        originalName: player.name,
        name: `${player.name} (Nv.${player.level || 1})`,
        initiative: initRoll,
        hp: player.currentHp ?? player.maxHp,
        maxHp: player.maxHp,
        ac: player.ac || 10,
        isPlayer: player.role !== 'villain',
        conditions: []
      };
    });

    const newTracker = [...tracker, ...newEntities].sort((a, b) => b.initiative - a.initiative);
    setTracker(newTracker);
    if (activeId) {
      const nextIdx = newTracker.findIndex(e => e.id === activeId);
      setCurrentTurn(nextIdx !== -1 ? nextIdx : 0);
    } else if (currentTurn === -1 && newTracker.length > 0) {
      setCurrentTurn(0);
    }

    showToast(`${chosen.length} ${lang === 'pt' ? 'jogador(es) enviado(s) para o Combate!' : 'player(s) sent to Combat!'}`);
    return chosen.length;
  };

  const saveTrackerCombatToCampaign = (campaignId, sessionId = null, customName = "") => {
    if (!campaignId) return false;
    const snapshot = buildEncounterSnapshotFromTracker(tracker, monsters);
    if (!snapshot.monsters || snapshot.monsters.length === 0) {
      showToast(t.noMonstersInCombat);
      return false;
    }
    return addEncounterToCampaign(campaignId, customName, snapshot, sessionId);
  };

  const addDirectlyToTracker = (monster) => {
      if (!monster || typeof monster !== 'object') return;
      const baseOriginalName = safeText(monster.name);
      const existingCount = countExistingInTracker(baseOriginalName, tracker);

      const activeId = tracker[currentTurn]?.id;
      const newEntity = parseEntityStats(monster, existingCount);
      const newTracker = [...tracker, newEntity].sort((a, b) => b.initiative - a.initiative);
      setTracker(newTracker);
      showToast(`${newEntity.name} ${t.addedToTracker}`);
      if (activeId) {
          const nextIdx = newTracker.findIndex(e => e.id === activeId);
          setCurrentTurn(nextIdx !== -1 ? nextIdx : 0);
      } else if (currentTurn === -1) {
          setCurrentTurn(0);
      }
  };

  const sendHomebrewToBestiary = async (monsterObj) => {
      try {
          const toSave = { ...monsterObj, isHomebrew: true };
          await saveDataToDB(STORE_MONSTERS, [toSave]);
          await loadCache();
          showToast(`${safeText(monsterObj.name)} ${t.sentToBestiaryToast}`);
          return true;
      } catch (e) {
          console.error("Error sending homebrew to bestiary", e);
          return false;
      }
  };

  const removeMonsterFromBestiary = async (slug, monsterName = "") => {
      try {
          await deleteDataFromDB(STORE_MONSTERS, slug);
          await loadCache();
          if (monsterName) {
              showToast(`${safeText(monsterName)} ${t.removedFromBestiaryToast}`);
          }
          return true;
      } catch (e) {
          console.error("Error removing monster from bestiary", e);
          return false;
      }
  };

  const sendHomebrewToItems = async (itemObj) => {
      try {
          const toSave = { ...itemObj, isHomebrew: true };
          await saveDataToDB(STORE_ITEMS, [toSave]);
          await loadCache();
          showToast(`${safeText(itemObj.name)} ${t.sentToCompendiumToast}`);
          return true;
      } catch (e) {
          console.error("Error sending homebrew item to compendium", e);
          return false;
      }
  };

  const removeItemFromCompendium = async (slug, itemName = "") => {
      try {
          await deleteDataFromDB(STORE_ITEMS, slug);
          await loadCache();
          if (itemName) {
              showToast(`${safeText(itemName)} ${t.removedFromCompendiumToast}`);
          }
          return true;
      } catch (e) {
          console.error("Error removing item from compendium", e);
          return false;
      }
  };

  const sendHomebrewToGrimoire = async (spellObj) => {
      try {
          const toSave = { ...spellObj, isHomebrew: true };
          await saveDataToDB(STORE_SPELLS, [toSave]);
          await loadCache();
          showToast(`${safeText(spellObj.name)} ${t.sentToGrimoireToast}`);
          return true;
      } catch (e) {
          console.error("Error sending homebrew spell to grimoire", e);
          return false;
      }
  };

  const removeSpellFromGrimoire = async (slug, spellName = "") => {
      try {
          await deleteDataFromDB(STORE_SPELLS, slug);
          await loadCache();
          if (spellName) {
              showToast(`${safeText(spellName)} ${t.removedFromGrimoireToast}`);
          }
          return true;
      } catch (e) {
          console.error("Error removing spell from grimoire", e);
          return false;
      }
  };

  const sendHomebrewToClasses = (classObj) => {
      const toSave = { ...classObj, isHomebrew: true };
      setCompendiumClasses(prev => {
          const exists = prev.some(c => c.id === toSave.id);
          if (exists) {
              return prev.map(c => c.id === toSave.id ? toSave : c);
          }
          return [...prev, toSave];
      });
      const clsName = typeof classObj.name === 'object' ? (classObj.name.pt || classObj.name.en) : classObj.name;
      showToast(`${safeText(clsName)} ${t.sentToClassesToast}`);
      return true;
  };

  const removeClassFromCompendium = (classId, className = "") => {
      setCompendiumClasses(prev => prev.filter(c => c.id !== classId));
      if (className) {
          const clsName = typeof className === 'object' ? (className.pt || className.en) : className;
          showToast(`${safeText(clsName)} ${t.removedFromClassesToast}`);
      }
      return true;
  };

  const sendHomebrewToRaces = (raceObj) => {
      const toSave = { ...raceObj, isHomebrew: true };
      setCompendiumRaces(prev => {
          const exists = prev.some(r => r.id === toSave.id);
          if (exists) {
              return prev.map(r => r.id === toSave.id ? toSave : r);
          }
          return [...prev, toSave];
      });
      const raceName = typeof raceObj.name === 'object' ? (raceObj.name.pt || raceObj.name.en) : raceObj.name;
      showToast(`${safeText(raceName)} ${t.sentToRacesToast}`);
      return true;
  };

  const removeRaceFromCompendium = (raceId, raceName = "") => {
      setCompendiumRaces(prev => prev.filter(r => r.id !== raceId));
      if (raceName) {
          const resolvedName = typeof raceName === 'object' ? (raceName.pt || raceName.en) : raceName;
          showToast(`${safeText(resolvedName)} ${t.removedFromRacesToast}`);
      }
      return true;
  };

  const addCharacterToTracker = (character) => {
      if (!character) return;
      const baseDex = (parseInt(character.baseAbilities?.dex, 10) || 10)
          + (parseInt(character.originBonuses?.dex, 10) || 0)
          + (parseInt(character.levelUpBonuses?.dex, 10) || 0);
      const dexMod = Math.floor((baseDex - 10) / 2);
      const initRoll = Math.floor(Math.random() * 20) + 1 + dexMod;
      const maxHp = Math.max(1, parseInt(character.maxHp, 10) || 10);
      const parsedCurrentHp = parseInt(character.currentHp ?? maxHp, 10);
      const currentHp = Math.max(0, Math.min(maxHp, Number.isNaN(parsedCurrentHp) ? maxHp : parsedCurrentHp));
      const newEntity = {
          id: generateSafeId(`char-${character.id}`),
          characterId: character.id,
          originalName: character.name,
          name: `${character.name} (Nv.${character.level || 1})`,
          initiative: initRoll,
          hp: currentHp,
          maxHp,
          ac: parseInt(character.ac, 10) || 10,
          isPlayer: character.role !== 'villain',
          conditions: []
      };
      const activeId = tracker[currentTurn]?.id;
      const newTracker = [...tracker, newEntity].sort((a, b) => b.initiative - a.initiative);
      setTracker(newTracker);
      showToast(`${character.name} ${t.addedToTracker}`);
      if (activeId) {
          const nextIdx = newTracker.findIndex(e => e.id === activeId);
          setCurrentTurn(nextIdx !== -1 ? nextIdx : 0);
      } else if (currentTurn === -1) {
          setCurrentTurn(0);
      }
  };

  const buildAppBackup = (selectedCategoryIds) => {
      return createBackupPayload({
          homebrewMonsters,
          homebrewItems,
          homebrewSpells,
          homebrewClasses,
          compendiumClasses,
          homebrewRaces,
          compendiumRaces,
          characters,
          campaigns,
          monsters,
          items,
          spells
      }, selectedCategoryIds);
  };

  const importBackupData = async (parsedBackup, selectedCategoryIds, mode = 'merge') => {
      if (!parsedBackup?.data || !Array.isArray(selectedCategoryIds) || selectedCategoryIds.length === 0) {
          return 0;
      }
      const selectedSet = new Set(selectedCategoryIds);
      const isReplace = mode === 'replace';
      const pub = parsedBackup.published || {};
      let importedCount = 0;
      let dbTouched = false;

      if (selectedSet.has('homebrewMonsters') && Array.isArray(parsedBackup.data.homebrewMonsters)) {
          const incoming = parsedBackup.data.homebrewMonsters;
          importedCount += incoming.length;
          setHomebrewMonsters(prev => (isReplace ? incoming : mergeRecordsByKey(prev, incoming, 'slug')));

          const pubSlugs = new Set(pub.bestiaryMonsterSlugs || []);
          const toPublish = incoming.filter(m => m?.slug && pubSlugs.has(m.slug)).map(m => ({ ...m, isHomebrew: true }));
          if (toPublish.length > 0) {
              try {
                  await saveDataToDB(STORE_MONSTERS, toPublish);
                  dbTouched = true;
              } catch (e) { console.error('Backup monster DB sync failed', e); }
          }
      }

      if (selectedSet.has('homebrewItems') && Array.isArray(parsedBackup.data.homebrewItems)) {
          const incoming = parsedBackup.data.homebrewItems;
          importedCount += incoming.length;
          setHomebrewItems(prev => (isReplace ? incoming : mergeRecordsByKey(prev, incoming, 'slug')));

          const pubSlugs = new Set(pub.compendiumItemSlugs || []);
          const toPublish = incoming.filter(i => i?.slug && pubSlugs.has(i.slug)).map(i => ({ ...i, isHomebrew: true }));
          if (toPublish.length > 0) {
              try {
                  await saveDataToDB(STORE_ITEMS, toPublish);
                  dbTouched = true;
              } catch (e) { console.error('Backup item DB sync failed', e); }
          }
      }

      if (selectedSet.has('homebrewSpells') && Array.isArray(parsedBackup.data.homebrewSpells)) {
          const incoming = parsedBackup.data.homebrewSpells;
          importedCount += incoming.length;
          setHomebrewSpells(prev => (isReplace ? incoming : mergeRecordsByKey(prev, incoming, 'slug')));

          const pubSlugs = new Set(pub.grimoireSpellSlugs || []);
          const toPublish = incoming.filter(s => s?.slug && pubSlugs.has(s.slug)).map(s => ({ ...s, isHomebrew: true }));
          if (toPublish.length > 0) {
              try {
                  await saveDataToDB(STORE_SPELLS, toPublish);
                  dbTouched = true;
              } catch (e) { console.error('Backup spell DB sync failed', e); }
          }
      }

      if (selectedSet.has('homebrewClasses') && Array.isArray(parsedBackup.data.homebrewClasses)) {
          const incoming = parsedBackup.data.homebrewClasses;
          importedCount += incoming.length;
          setHomebrewClasses(prev => (isReplace ? incoming : mergeRecordsByKey(prev, incoming, 'id')));

          const pubIds = new Set(pub.compendiumClassIds || []);
          const toPublish = incoming.filter(c => c?.id && pubIds.has(c.id)).map(c => ({ ...c, isHomebrew: true }));
          if (isReplace) {
              setCompendiumClasses(toPublish);
          } else if (toPublish.length > 0) {
              setCompendiumClasses(prev => mergeRecordsByKey(prev, toPublish, 'id'));
          }
      }

      if (selectedSet.has('homebrewRaces') && Array.isArray(parsedBackup.data.homebrewRaces)) {
          const incoming = parsedBackup.data.homebrewRaces;
          importedCount += incoming.length;
          setHomebrewRaces(prev => (isReplace ? incoming : mergeRecordsByKey(prev, incoming, 'id')));

          const pubIds = new Set(pub.compendiumRaceIds || []);
          const toPublish = incoming.filter(r => r?.id && pubIds.has(r.id)).map(r => ({ ...r, isHomebrew: true }));
          if (isReplace) {
              setCompendiumRaces(toPublish);
          } else if (toPublish.length > 0) {
              setCompendiumRaces(prev => mergeRecordsByKey(prev, toPublish, 'id'));
          }
      }

      if (selectedSet.has('characters') && Array.isArray(parsedBackup.data.characters)) {
          const incoming = parsedBackup.data.characters;
          importedCount += incoming.length;
          setCharacters(prev => (isReplace ? incoming : mergeRecordsByKey(prev, incoming, 'id')));
      }

      if (selectedSet.has('campaigns') && Array.isArray(parsedBackup.data.campaigns)) {
          const incoming = parsedBackup.data.campaigns;
          importedCount += incoming.length;
          setCampaigns(prev => (isReplace ? incoming : mergeRecordsByKey(prev, incoming, 'id')));
      }

      if (dbTouched) {
          await loadCache();
      }

      return importedCount;
  };

  const resetEntireApp = async () => {
      try {
          await clearAllDBStores();
      } catch (e) {
          console.error('Error clearing IndexedDB during reset:', e);
      }
      try {
          localStorage.clear();
      } catch (e) {
          console.error('Error clearing localStorage during reset:', e);
      }
      if (typeof window !== 'undefined' && window.location) {
          window.location.reload();
      }
  };

  return (
    <AppContext.Provider value={{
      lang, setLang, unitSystem, setUnitSystem, t, monsters, items, spells, syncData, isSyncing, debugLogs, addLog,
      generateEncounter, encounter, setEncounter, encounterError, setEncounterError,
      addMonsterToEncounter, updateMonsterCount, addDirectlyToTracker, addCharacterToTracker,
      tracker, setTracker, addToTracker, clearTracker, currentTurn, setCurrentTurn, round, setRound,
      toastMsg, setToastMsg, itemsTab, setItemsTab,
      campaigns, setCampaigns, addEncounterToCampaign,
      addCampaignSession, updateCampaignSession, deleteCampaignSession,
      assignNoteToSession, assignEncounterToSession,
      linkCharacterToCampaign, addManualPlayerToCampaign, unlinkPlayerFromCampaign,
      updateCampaignPlayerXp, updateManualCampaignPlayer, awardXpToPlayers,
      addCampaignPlayersToTracker, saveTrackerCombatToCampaign,
      homebrewMonsters, setHomebrewMonsters, sendHomebrewToBestiary, removeMonsterFromBestiary,
      homebrewItems, setHomebrewItems, sendHomebrewToItems, removeItemFromCompendium,
      homebrewSpells, setHomebrewSpells, sendHomebrewToGrimoire, removeSpellFromGrimoire,
      homebrewClasses, setHomebrewClasses, compendiumClasses, sendHomebrewToClasses, removeClassFromCompendium,
      homebrewRaces, setHomebrewRaces, compendiumRaces, sendHomebrewToRaces, removeRaceFromCompendium,
      characters, setCharacters,
      bardFolders, setBardFolders,
      bardTags, setBardTags,
      bardTracks, setBardTracks,
      libraryFolders, setLibraryFolders,
      libraryTags, setLibraryTags,
      libraryDocs, setLibraryDocs,
      galleryFolders, setGalleryFolders,
      galleryTags, setGalleryTags,
      galleryImages, setGalleryImages,
      linkImageToEntity, unlinkImageFromEntity,
      buildAppBackup, importBackupData, resetEntireApp,
      showToast
    }}>
      {children}
    </AppContext.Provider>
  );
};

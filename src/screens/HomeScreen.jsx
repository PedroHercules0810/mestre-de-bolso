import React, { useState } from 'react';
import { SlidersHorizontal, ChevronDown, ChevronRight, Dices, Skull, Minus, Plus } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { XP_BUDGET_5E } from '../constants/gameData';
import { translateTerm } from '../utils/translators';
import { ModalPortal } from '../components/ModalPortal';

export const HomeScreen = ({ onNavigate }) => {
  const { t, generateEncounter, encounterError, setEncounterError, lang } = useAppContext();
  const [partySize, setPartySize] = useState(4);
  const [avgLevel, setAvgLevel] = useState(1);
  const [difficulty, setDifficulty] = useState('moderate');
  const [typeFilter, setTypeFilter] = useState('Any');
  const [envFilter, setEnvFilter] = useState('Any');
  const [styleFilter, setStyleFilter] = useState('balanced');
  const [budgetMult, setBudgetMult] = useState(100);
  const [showFilters, setShowFilters] = useState(false);

  const handleGenerate = (force = false) => {
    const success = generateEncounter(
      partySize,
      avgLevel,
      difficulty,
      { type: typeFilter, environment: envFilter },
      budgetMult / 100,
      styleFilter,
      force
    );
    if (success) onNavigate('encounter');
  };

  const baseBudget = (XP_BUDGET_5E[avgLevel]?.[difficulty] || XP_BUDGET_5E[1][difficulty]) * partySize;
  const currentBudget = Math.floor(baseBudget * (budgetMult / 100));

  return (
    <div className="p-4 pb-10 max-w-lg mx-auto space-y-4 animate-in">
      <div className="bg-[#28292F] p-5 rounded-2xl border border-white/[0.08] space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-zinc-400 font-medium mb-1.5 block">{t.partySize}</label>
            <div className="flex items-center bg-[#1E1F23] rounded-xl p-1 border border-white/[0.08]">
              <button
                type="button"
                aria-label="Decrease party size"
                onClick={() => setPartySize(Math.max(1, partySize - 1))}
                className="size-10 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <Minus size={16} />
              </button>
              <span className="flex-1 text-center font-bold text-lg text-white tabular-nums">{partySize}</span>
              <button
                type="button"
                aria-label="Increase party size"
                onClick={() => setPartySize(Math.min(20, partySize + 1))}
                className="size-10 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs text-zinc-400 font-medium mb-1.5 block">{t.avgLevel}</label>
            <div className="flex items-center bg-[#1E1F23] rounded-xl p-1 border border-white/[0.08]">
              <button
                type="button"
                aria-label="Decrease average level"
                onClick={() => setAvgLevel(Math.max(1, avgLevel - 1))}
                className="size-10 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <Minus size={16} />
              </button>
              <span className="flex-1 text-center font-bold text-lg text-white tabular-nums">{avgLevel}</span>
              <button
                type="button"
                aria-label="Increase average level"
                onClick={() => setAvgLevel(Math.min(20, avgLevel + 1))}
                className="size-10 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        </div>

        <div>
          <label className="text-xs text-zinc-400 font-medium mb-1.5 block">{t.difficulty}</label>
          <div className="grid grid-cols-3 gap-1 bg-[#1E1F23] p-1 rounded-xl border border-white/[0.08]">
            {['low', 'moderate', 'high'].map(d => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`min-h-[40px] rounded-lg font-semibold text-sm transition-colors cursor-pointer ${
                  difficulty === d
                    ? 'bg-[#FF1457] text-white'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05]'
                }`}
              >
                {t[d]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-baseline">
            <label className="text-xs text-zinc-400 font-medium">{t.budgetAdj}</label>
            <span className="text-sm font-bold text-[#FF1457] tabular-nums">{budgetMult}%</span>
          </div>
          <input
            type="range"
            min="50"
            max="300"
            step="10"
            value={budgetMult}
            onChange={(e) => setBudgetMult(Number(e.target.value))}
            className="w-full h-2 bg-[#1E1F23] rounded-lg appearance-none cursor-pointer accent-[#FF1457]"
          />
          <div className="flex justify-between text-xs text-zinc-400 tabular-nums">
            <span className="font-semibold text-zinc-200">{currentBudget} XP</span>
            {budgetMult !== 100 && <span>{t.recommended}: {baseBudget} XP</span>}
          </div>
        </div>

        <div className="border-t border-white/[0.08] pt-3">
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className="w-full min-h-[42px] text-left flex items-center justify-between text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            <span className="font-semibold text-sm flex items-center gap-2">
              <SlidersHorizontal size={15} className="text-[#FF1457]" /> {t.filters}
            </span>
            {showFilters ? <ChevronDown size={16} className="text-zinc-400" /> : <ChevronRight size={16} className="text-zinc-400" />}
          </button>

          {showFilters && (
            <div className="space-y-3.5 pt-3 animate-in">
              <div>
                <label className="text-xs text-zinc-400 font-medium mb-1 block">{t.style}</label>
                <select
                  value={styleFilter}
                  onChange={(e) => setStyleFilter(e.target.value)}
                  className="w-full min-h-[44px] bg-[#1E1F23] border border-white/[0.08] text-zinc-100 rounded-xl px-3 text-sm outline-none focus:border-[#FF1457]"
                >
                  <option value="balanced">{t.balanced}</option>
                  <option value="boss">{t.boss}</option>
                  <option value="horde">{t.horde}</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-400 font-medium mb-1 block">{t.type}</label>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="w-full min-h-[44px] bg-[#1E1F23] border border-white/[0.08] text-zinc-100 rounded-xl px-3 text-sm outline-none focus:border-[#FF1457]"
                >
                  {['Any', 'Aberration', 'Beast', 'Celestial', 'Construct', 'Dragon', 'Elemental', 'Fey', 'Fiend', 'Giant', 'Humanoid', 'Monstrosity', 'Ooze', 'Plant', 'Undead'].map(tOption => (
                    <option key={tOption} value={tOption}>{tOption === 'Any' ? t.any : translateTerm(tOption, lang)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-400 font-medium mb-1 block">{t.environment}</label>
                <select
                  value={envFilter}
                  onChange={(e) => setEnvFilter(e.target.value)}
                  className="w-full min-h-[44px] bg-[#1E1F23] border border-white/[0.08] text-zinc-100 rounded-xl px-3 text-sm outline-none focus:border-[#FF1457]"
                >
                  {['Any', 'Arctic', 'Coastal', 'Desert', 'Forest', 'Grassland', 'Hill', 'Mountain', 'Swamp', 'Underdark', 'Underwater', 'Urban'].map(env => (
                    <option key={env} value={env}>{env === 'Any' ? t.any : translateTerm(env, lang)}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => handleGenerate(false)}
          className="w-full min-h-[48px] bg-[#FF1457] hover:bg-[#e5124e] active:scale-[0.99] text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 text-sm transition-all cursor-pointer"
        >
          <Dices size={19} /> {t.generateBtn}
        </button>
      </div>

      {encounterError && (
        <ModalPortal>
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 overscroll-contain">
          <div className="bg-[#28292F] p-6 rounded-2xl border border-white/[0.1] shadow-2xl max-w-sm w-full text-center space-y-4">
            <Skull size={40} className="mx-auto text-[#FF1457]" />
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-white text-balance">{t.error}</h3>
              <p className="text-sm text-zinc-300 text-pretty">{t[encounterError] || encounterError}</p>
            </div>
            <div className="flex flex-col gap-2">
              {(encounterError === 'partyTooWeak' || encounterError === 'budgetTooLow') && (
                <button
                  type="button"
                  onClick={() => { setEncounterError(null); handleGenerate(true); }}
                  className="w-full min-h-[44px] bg-[#FF1457] hover:bg-[#e5124e] text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm cursor-pointer"
                >
                  <Skull size={16} /> {t.forceGenerate}
                </button>
              )}
              <button
                type="button"
                onClick={() => setEncounterError(null)}
                className="w-full min-h-[44px] bg-[#31323A] hover:bg-[#3A3B45] text-zinc-100 font-semibold py-2.5 rounded-xl text-sm transition-colors cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  );
};

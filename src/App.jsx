import React, { useState } from 'react';
import { Menu as MenuIcon, Dices } from 'lucide-react';
import { AppProvider, useAppContext } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { ToastMessage } from './components/ToastMessage';
import { HomeScreen } from './screens/HomeScreen';
import { EncounterScreen } from './screens/EncounterScreen';
import { TrackerScreen } from './screens/TrackerScreen';
import { CampaignsScreen } from './screens/CampaignsScreen';
import { BestiaryScreen } from './screens/BestiaryScreen';
import { HomebrewScreen } from './screens/HomebrewScreen';
import { ItemsScreen } from './screens/ItemsScreen';
import { GrimoireScreen } from './screens/GrimoireScreen';
import { ClassesScreen } from './screens/ClassesScreen';
import { RacesScreen } from './screens/RacesScreen';
import { CharactersScreen } from './screens/CharactersScreen';
import { BardScreen } from './screens/BardScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { GalleryScreen } from './screens/GalleryScreen';
import { DiceRollerScreen } from './screens/DiceRollerScreen';
import { DMScreenTab } from './screens/DMScreenTab';
import { MenuScreen } from './screens/MenuScreen';

const getRouteTitle = (route, t, itemsTab) => {
  switch (route) {
    case 'home': return t.generator;
    case 'encounter': return t.encounter;
    case 'tracker': return t.tracker;
    case 'campaigns': return t.campaigns;
    case 'bestiary': return t.bestiary;
    case 'homebrew': return t.homebrew;
    case 'items': return itemsTab === 'loot' ? t.lootGenTitle : t.compendiumTitle;
    case 'grimoire': return t.grimoire;
    case 'classes': return t.classesMenu;
    case 'races': return t.racesMenu;
    case 'characters': return t.charactersMenu;
    case 'bard': return t.bardMenu;
    case 'pdf_library': return t.pdfLibraryMenu;
    case 'gallery': return t.galleryMenu;
    case 'dice': return t.diceRollerMenu;
    case 'library': return t.library;
    case 'menu':
    default:
      return 'Mestre de Bolso';
  }
};

const AppContent = () => {
  const [currentRoute, setCurrentRoute] = useState('menu');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { t, lang, itemsTab } = useAppContext();

  const headerTitle = getRouteTitle(currentRoute, t, itemsTab);
  const isHomeRoute = currentRoute === 'menu';

  return (
    <div className="min-h-dvh bg-[#1E1F23] text-zinc-100 font-sans selection:bg-[#FF1457]/30 flex flex-col">
      <header className="bg-[#232429]/95 backdrop-blur-sm border-b border-white/[0.08] px-3 pb-2.5 pt-[max(0.65rem,env(safe-area-inset-top))] sticky top-0 z-30 flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label={t.menu}
          onClick={() => setSidebarOpen(true)}
          className="size-11 flex items-center justify-center text-zinc-300 hover:text-white rounded-xl hover:bg-white/[0.06] active:bg-white/[0.1] transition-colors cursor-pointer shrink-0"
        >
          <MenuIcon size={22} />
        </button>

        <div className="flex-1 min-w-0 text-center">
          <h1 className={`font-bold text-base leading-tight truncate text-balance ${isHomeRoute ? 'text-white' : 'text-zinc-100'}`}>
            {headerTitle}
          </h1>
          {!isHomeRoute && (
            <span className="text-[11px] font-medium text-zinc-400 leading-none block mt-0.5">
              Mestre de Bolso
            </span>
          )}
        </div>

        <button
          type="button"
          aria-label={t.diceRollerMenu}
          title={t.diceRollerMenu}
          onClick={() => setCurrentRoute('dice')}
          className={`size-11 flex items-center justify-center rounded-xl transition-colors cursor-pointer shrink-0 ${
            currentRoute === 'dice'
              ? 'bg-[#FF1457]/15 text-[#FF1457] border border-[#FF1457]/35'
              : 'text-zinc-300 hover:text-white hover:bg-white/[0.06] active:bg-white/[0.1]'
          }`}
        >
          <Dices size={20} />
        </button>
      </header>

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigate={setCurrentRoute}
        currentRoute={currentRoute}
        t={t}
        lang={lang}
      />

      <main className="w-full flex-1 relative pb-[env(safe-area-inset-bottom)]">
        {currentRoute === 'home' && <HomeScreen onNavigate={setCurrentRoute} />}
        {currentRoute === 'encounter' && <EncounterScreen onNavigate={setCurrentRoute} />}
        {currentRoute === 'tracker' && <TrackerScreen />}
        {currentRoute === 'campaigns' && <CampaignsScreen onNavigate={setCurrentRoute} />}
        {currentRoute === 'bestiary' && <BestiaryScreen />}
        {currentRoute === 'homebrew' && <HomebrewScreen onNavigate={setCurrentRoute} />}
        {currentRoute === 'items' && <ItemsScreen />}
        {currentRoute === 'grimoire' && <GrimoireScreen />}
        {currentRoute === 'classes' && <ClassesScreen />}
        {currentRoute === 'races' && <RacesScreen />}
        {currentRoute === 'characters' && <CharactersScreen onNavigate={setCurrentRoute} />}
        {currentRoute === 'bard' && <BardScreen />}
        {currentRoute === 'pdf_library' && <LibraryScreen />}
        {currentRoute === 'gallery' && <GalleryScreen />}
        {currentRoute === 'dice' && <DiceRollerScreen />}
        {currentRoute === 'library' && <DMScreenTab />}
        {currentRoute === 'menu' && <MenuScreen onNavigate={setCurrentRoute} />}
      </main>

      <ToastMessage />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}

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

const AppContent = () => {
  const [currentRoute, setCurrentRoute] = useState('menu');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { t, lang } = useAppContext();

  return (
    <div className="min-h-screen bg-[#2B2C30] text-gray-200 font-sans selection:bg-[#FF1457]/30">
      <header className="bg-[#35313B] border-b border-[#453745] py-4 px-4 sticky top-0 z-30 shadow-md flex items-center justify-between">
        <button onClick={() => setSidebarOpen(true)} className="text-gray-300 hover:text-[#FF1457] p-2 -ml-2 rounded-lg hover:bg-[#453745] transition-colors">
            <MenuIcon size={24} />
        </button>
        <h1 className="text-xl font-black text-[#FF1457] tracking-tight leading-none text-center flex-1">
            MESTRE DE BOLSO
        </h1>
        <button
            onClick={() => setCurrentRoute('dice')}
            title={t.diceRollerMenu}
            className={`p-2 -mr-2 rounded-lg transition-colors ${
                currentRoute === 'dice'
                    ? 'bg-[#FF1457]/20 text-[#FF1457] border border-[#FF1457]/40'
                    : 'text-gray-300 hover:text-[#FF1457] hover:bg-[#453745]'
            }`}
        >
            <Dices size={22} />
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
      
      <main className="w-full relative">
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
        {currentRoute === 'menu' && <MenuScreen />}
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

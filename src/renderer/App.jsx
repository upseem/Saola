import { useState } from 'react';

import { Drawer } from './components/Drawer';
import { HomePage } from './pages/HomePage';
import { SettingsPage } from './pages/SettingsPage';
import { TasksPage } from './pages/TasksPage';

export function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  function navigateTo(page) {
    setCurrentPage(page);
    setIsDrawerOpen(false);
  }

  function renderPage() {
    switch (currentPage) {
      case 'home':
        return <HomePage onOpenDrawer={() => setIsDrawerOpen(true)} />;
      case 'tasks':
        return <TasksPage onOpenDrawer={() => setIsDrawerOpen(true)} />;
      case 'settings':
        return <SettingsPage onOpenDrawer={() => setIsDrawerOpen(true)} />;
      default:
        return <HomePage onOpenDrawer={() => setIsDrawerOpen(true)} />;
    }
  }

  return (
    <>
      {renderPage()}
      {isDrawerOpen && (
        <Drawer
          currentPage={currentPage}
          onClose={() => setIsDrawerOpen(false)}
          onNavigate={navigateTo}
        />
      )}
    </>
  );
}

export default App;

import { useEffect, useRef } from 'react';

const NAV_ITEMS = [
  { id: 'home', icon: '🏠', label: '首页' },
  { id: 'tasks', icon: '📥', label: '下载任务' },
  { id: 'settings', icon: '⚙️', label: '设置' },
];

export function Drawer({ currentPage, onClose, onNavigate }) {
  const drawerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (drawerRef.current && !drawerRef.current.contains(event.target)) {
        onClose();
      }
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  return (
    <div className="drawer-overlay">
      <aside className="drawer" ref={drawerRef}>
        <div className="drawer-header">
          <span className="drawer-logo">Saola</span>
          <button className="drawer-close" onClick={onClose}>
            ×
          </button>
        </div>
        <nav className="drawer-nav">
          {NAV_ITEMS.map((item) => (
            <button
              className={`drawer-nav-item ${currentPage === item.id ? 'active' : ''}`}
              key={item.id}
              onClick={() => onNavigate(item.id)}
            >
              <span className="drawer-nav-icon">{item.icon}</span>
              <span className="drawer-nav-label">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="drawer-footer">
          <span className="drawer-version">v1.0.0</span>
        </div>
      </aside>
    </div>
  );
}

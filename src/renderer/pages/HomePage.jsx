import { useEffect, useState } from 'react';

import { MediaInfoPanel } from '../components/MediaInfoPanel';
import { downloadsApi, systemApi } from '../services/downloads-api';

export function HomePage({ onOpenDrawer }) {
  const [url, setUrl] = useState('');
  const [mediaInfo, setMediaInfo] = useState(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [defaultDirectory, setDefaultDirectory] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    downloadsApi.getSettings().then((settings) => {
      setDefaultDirectory(settings.defaultDirectory || '');
    });
  }, []);

  async function handleInspect() {
    if (!url.trim()) {
      return;
    }

    try {
      setIsInspecting(true);
      setMessage('');
      const result = await downloadsApi.inspect(url.trim());
      setMediaInfo(result);
      setIsExpanded(true);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsInspecting(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !isInspecting) {
      handleInspect();
    }
  }

  function handleClose() {
    setMediaInfo(null);
    setIsExpanded(false);
    setUrl('');
  }

  return (
    <div className={`home-page ${isExpanded ? 'expanded' : ''}`}>
      <header className="home-header">
        <button className="menu-button" onClick={onOpenDrawer}>
          <span className="menu-icon">☰</span>
        </button>
      </header>

      <main className="home-content">
        <div className="home-brand">
          <h1 className="home-title">Saola</h1>
          <p className="home-subtitle">媒体下载器</p>
        </div>

        <div className="search-container">
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input
              className="search-input"
              disabled={isInspecting}
              onChange={(event) => setUrl(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="粘贴媒体链接..."
              type="text"
              value={url}
            />
            {url && (
              <button className="search-clear" onClick={() => setUrl('')}>
                ×
              </button>
            )}
          </div>
          <button
            className="search-button"
            disabled={isInspecting || !url.trim()}
            onClick={handleInspect}
          >
            {isInspecting ? '解析中...' : '解析'}
          </button>
        </div>

        {message && !mediaInfo && (
          <div className="home-message error">{message}</div>
        )}

        {mediaInfo && (
          <MediaInfoPanel
            defaultDirectory={defaultDirectory}
            mediaInfo={mediaInfo}
            message={message}
            onClose={handleClose}
            setMessage={setMessage}
          />
        )}
      </main>
    </div>
  );
}

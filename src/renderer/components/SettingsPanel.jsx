export function SettingsPanel({ onDirectoryPick, onSave, settings, setSettings }) {
  return (
    <div className="surface stack">
      <div className="space-between">
        <h2>基础设置</h2>
        <span className="helper-text">历史记录、并发与默认目录</span>
      </div>

      <div className="field">
        <label htmlFor="defaultDirectory">默认下载目录</label>
        <div className="inline-actions">
          <input id="defaultDirectory" readOnly value={settings.defaultDirectory || ''} />
          <button className="secondary-btn" type="button" onClick={onDirectoryPick}>
            选择
          </button>
        </div>
      </div>

      <div className="settings-grid">
        <div className="field">
          <label htmlFor="maxConcurrent">最大并发</label>
          <select
            id="maxConcurrent"
            value={settings.maxConcurrent}
            onChange={(event) =>
              setSettings((current) => ({
                ...current,
                maxConcurrent: Number(event.target.value),
              }))
            }
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="keepHistoryDays">保留历史天数</label>
          <select
            id="keepHistoryDays"
            value={settings.keepHistoryDays}
            onChange={(event) =>
              setSettings((current) => ({
                ...current,
                keepHistoryDays: Number(event.target.value),
              }))
            }
          >
            {[7, 14, 30, 60, 90].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button className="primary-btn" type="button" onClick={onSave}>
        保存设置
      </button>
    </div>
  );
}

function formatPercent(value) {
  return Number.isFinite(value) ? `${Math.round(value)}%` : '0%';
}

export function TaskList({
  logs,
  onCancel,
  onOpenFolder,
  onPause,
  onRemove,
  onResume,
  tasks,
}) {
  if (tasks.length === 0) {
    return (
      <div className="surface empty-state">
        <div>
          <h2>还没有下载任务</h2>
          <p>先在左侧解析一个链接，再把选中的格式加入队列。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="surface stack">
      <div className="space-between">
        <h2>下载队列</h2>
        <span className="helper-text">支持暂停、恢复、取消、移除和打开目录</span>
      </div>
      <div className="task-list">
        {tasks.map((task) => (
          <article className="task-card" key={task.id}>
            <div className="task-header">
              <div>
                <h3>{task.title}</h3>
                <div className="task-meta">
                  {task.mode === 'audio' ? '音频' : '视频'} · {task.status}
                </div>
              </div>
              <div className="tag-row">
                <span className="tag">{formatPercent(task.percent)}</span>
                {task.speed ? <span className="tag">{task.speed}</span> : null}
              </div>
            </div>

            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${task.percent || 0}%` }} />
            </div>

            <div className="task-meta" style={{ marginTop: 10 }}>
              {task.transferred || '0B'} / {task.total || '未知'}
              {task.eta ? ` · ETA ${task.eta}` : ''}
              {task.fileName ? ` · ${task.fileName}` : ''}
            </div>

            {task.error ? <div className="status-text" style={{ marginTop: 10 }}>{task.error}</div> : null}
            {logs[task.id] ? <div className="log-line" style={{ marginTop: 10 }}>{logs[task.id]}</div> : null}

            <div className="task-actions" style={{ marginTop: 14 }}>
              {task.status === 'running' ? (
                <button className="secondary-btn" type="button" onClick={() => onPause(task.id)}>
                  暂停
                </button>
              ) : null}
              {['paused', 'failed', 'interrupted'].includes(task.status) ? (
                <button className="secondary-btn" type="button" onClick={() => onResume(task.id)}>
                  重试 / 恢复
                </button>
              ) : null}
              {['running', 'queued', 'paused'].includes(task.status) ? (
                <button className="secondary-btn" type="button" onClick={() => onCancel(task.id)}>
                  取消
                </button>
              ) : null}
              {task.fileName ? (
                <button className="secondary-btn" type="button" onClick={() => onOpenFolder(task.fileName)}>
                  打开文件夹
                </button>
              ) : null}
              <button className="muted-btn" type="button" onClick={() => onRemove(task.id)}>
                从列表移除
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

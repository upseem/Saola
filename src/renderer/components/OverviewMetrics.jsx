function countByStatus(tasks, status) {
  return tasks.filter((task) => task.status === status).length;
}

export function OverviewMetrics({ tasks }) {
  return (
    <div className="surface stack">
      <div className="space-between">
        <h2>任务概览</h2>
        <span className="helper-text">实时展示下载器当前状态</span>
      </div>
      <div className="summary-grid">
        <div className="metric">
          <span>总任务数</span>
          <strong>{tasks.length}</strong>
        </div>
        <div className="metric">
          <span>进行中</span>
          <strong>{countByStatus(tasks, 'running')}</strong>
        </div>
        <div className="metric">
          <span>已完成</span>
          <strong>{countByStatus(tasks, 'completed')}</strong>
        </div>
        <div className="metric">
          <span>失败或中断</span>
          <strong>
            {countByStatus(tasks, 'failed') + countByStatus(tasks, 'interrupted')}
          </strong>
        </div>
      </div>
    </div>
  );
}

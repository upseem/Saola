const TASK_STATUSES = {
  cancelled: 'cancelled',
  completed: 'completed',
  failed: 'failed',
  interrupted: 'interrupted',
  paused: 'paused',
  queued: 'queued',
  running: 'running',
};

const DOWNLOAD_MODES = {
  audio: 'audio',
  video: 'video',
};

module.exports = {
  DOWNLOAD_MODES,
  TASK_STATUSES,
};

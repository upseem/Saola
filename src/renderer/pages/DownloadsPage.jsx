import { useEffect, useMemo, useState } from 'react';

import { OverviewMetrics } from '../components/OverviewMetrics';
import { SettingsPanel } from '../components/SettingsPanel';
import { TaskList } from '../components/TaskList';
import { UrlInspector } from '../components/UrlInspector';
import { downloadsApi, systemApi } from '../services/downloads-api';

const initialFormState = {
  directory: '',
  formatId: '',
  formatSelection: null,
  includeMetadata: false,
  includeSubtitles: false,
  includeThumbnail: false,
  mode: 'video',
  title: '',
  url: '',
};

export function DownloadsPage() {
  const [tasks, setTasks] = useState([]);
  const [settings, setSettings] = useState({
    defaultDirectory: '',
    keepHistoryDays: 30,
    maxConcurrent: 2,
    theme: 'dark',
  });
  const [form, setForm] = useState(initialFormState);
  const [mediaInfo, setMediaInfo] = useState(null);
  const [logs, setLogs] = useState({});
  const [isInspecting, setIsInspecting] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadInitialState() {
      try {
        const [taskList, settingsState] = await Promise.all([
          downloadsApi.list(),
          downloadsApi.getSettings(),
        ]);

        if (!mounted) {
          return;
        }

        setTasks(taskList);
        setSettings(settingsState);
        setForm((current) => ({
          ...current,
          directory: settingsState.defaultDirectory || current.directory,
        }));
      } catch (error) {
        setMessage(error.message);
      }
    }

    loadInitialState();

    const unsubscribeTasks = downloadsApi.onTasksUpdated((taskList) => {
      setTasks(taskList);
    });

    const unsubscribeLogs = downloadsApi.onTaskLog((payload) => {
      setLogs((current) => ({
        ...current,
        [payload.id]: payload.line,
      }));
    });

    const unsubscribeSettings = downloadsApi.onSettingsUpdated((settingsState) => {
      setSettings(settingsState);
      setForm((current) => ({
        ...current,
        directory: current.directory || settingsState.defaultDirectory,
      }));
    });

    return () => {
      mounted = false;
      unsubscribeTasks();
      unsubscribeLogs();
      unsubscribeSettings();
    };
  }, []);

  const directory = form.directory || settings.defaultDirectory;

  const filteredTasks = useMemo(
    () =>
      [...tasks].sort(
        (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
      ),
    [tasks],
  );

  function buildSelectedFormat(formats, formatId, mode) {
    const selected = formats.find((format) => format.formatId === formatId);
    if (selected) {
      return {
        formatId,
        hasAudio: Boolean(selected.hasAudio),
        hasVideo: Boolean(selected.hasVideo),
      };
    }

    if (mode === 'audio') {
      return {
        formatId: 'bestaudio/best',
        hasAudio: true,
        hasVideo: false,
      };
    }

    const fallback = formats.find((format) => format.hasAudio && format.hasVideo);
    if (fallback) {
      return {
        formatId: fallback.formatId,
        hasAudio: true,
        hasVideo: true,
      };
    }

    return null;
  }

  async function handleInspect() {
    try {
      setIsInspecting(true);
      setMessage('');
      const result = await downloadsApi.inspect(form.url);
      setMediaInfo(result);
      const defaultFormatId =
        result.recommendedVideoFormatId ||
        result.formats.find((format) => format.hasAudio && format.hasVideo)?.formatId ||
        result.formats[0]?.formatId ||
        '';
      setForm((current) => ({
        ...current,
        formatId: current.mode === 'audio' ? 'bestaudio/best' : current.formatId || defaultFormatId,
        formatSelection:
          current.mode === 'audio'
            ? {
                formatId: 'bestaudio/best',
                hasAudio: true,
                hasVideo: false,
              }
            : buildSelectedFormat(result.formats, current.formatId || defaultFormatId, 'video'),
        title: current.title || result.title || '',
      }));
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsInspecting(false);
    }
  }

  async function handleCreateTask() {
    try {
      setMessage('');
      await downloadsApi.create({
        ...form,
        directory,
      });
      setForm((current) => ({
        ...current,
        formatId: current.mode === 'audio' ? 'bestaudio/best' : current.formatId,
        formatSelection:
          current.mode === 'audio'
            ? {
                formatId: 'bestaudio/best',
                hasAudio: true,
                hasVideo: false,
              }
            : current.formatSelection,
      }));
      setMessage('任务已加入下载队列。');
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function pickSidebarDirectory() {
    const selected = await systemApi.selectDirectory();
    if (!selected) {
      return;
    }

    setForm((current) => ({
      ...current,
      directory: selected,
    }));
  }

  async function pickSettingsDirectory() {
    const selected = await systemApi.selectDirectory();
    if (!selected) {
      return;
    }

    setSettings((current) => ({
      ...current,
      defaultDirectory: selected,
    }));
  }

  async function saveSettings() {
    try {
      const nextSettings = await downloadsApi.updateSettings(settings);
      setSettings(nextSettings);
      setMessage('设置已保存。');
    } catch (error) {
      setMessage(error.message);
    }
  }

  function toggleField(field) {
    setForm((current) => ({
      ...current,
      [field]: !current[field],
    }));
  }

  async function handleTaskAction(action, taskId) {
    try {
      await downloadsApi[action](taskId);
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div className="app-shell">
      <div className="app-grid">
        <aside className="panel sidebar">
          <UrlInspector
            directory={directory}
            form={form}
            isInspecting={isInspecting}
            mediaInfo={mediaInfo}
            onDirectoryPick={pickSidebarDirectory}
            onInspect={handleInspect}
            onSelectFormat={(formatId) =>
              setForm((current) => ({
                ...current,
                formatId,
                formatSelection: buildSelectedFormat(mediaInfo?.formats || [], formatId, current.mode),
              }))
            }
            onSubmit={handleCreateTask}
            onToggle={toggleField}
            setForm={setForm}
          />
          <SettingsPanel
            onDirectoryPick={pickSettingsDirectory}
            onSave={saveSettings}
            setSettings={setSettings}
            settings={settings}
          />
        </aside>

        <main className="panel content">
          <OverviewMetrics tasks={filteredTasks} />
          {message ? <div className="surface status-text">{message}</div> : null}
          <TaskList
            logs={logs}
            onCancel={(taskId) => handleTaskAction('cancel', taskId)}
            onOpenFolder={(targetPath) => systemApi.showItemInFolder(targetPath)}
            onPause={(taskId) => handleTaskAction('pause', taskId)}
            onRemove={(taskId) => handleTaskAction('remove', taskId)}
            onResume={(taskId) => handleTaskAction('resume', taskId)}
            tasks={filteredTasks}
          />
        </main>
      </div>
    </div>
  );
}

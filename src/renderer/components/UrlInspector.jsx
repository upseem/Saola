import { useMemo } from 'react';

function buildFormatLabel(format) {
  const parts = [
    format.formatId,
    format.resolution,
    format.ext,
    format.audioExt && format.audioExt !== 'none' ? `audio:${format.audioExt}` : '',
    format.note,
  ].filter(Boolean);

  return parts.join(' / ');
}

export function UrlInspector({
  directory,
  form,
  isInspecting,
  mediaInfo,
  onDirectoryPick,
  onInspect,
  onSelectFormat,
  onSubmit,
  onToggle,
  setForm,
}) {
  const recommendedFormat = useMemo(() => {
    if (!mediaInfo?.formats?.length) {
      return null;
    }

    const preferredVideo = mediaInfo.formats.find(
      (format) => format.hasAudio && format.hasVideo,
    );

    return preferredVideo ?? mediaInfo.formats[0];
  }, [mediaInfo]);

  return (
    <div className="stack">
      <div className="hero">
        <h1>Saola 下载器</h1>
        <p>
          首版先聚焦 `yt-dlp`，支持视频、音频下载、格式选择、字幕封面元数据和下载队列。
        </p>
      </div>

      <div className="surface stack">
        <div className="field">
          <label htmlFor="url">媒体链接</label>
          <input
            id="url"
            placeholder="粘贴 YouTube 或其他 yt-dlp 支持站点链接"
            value={form.url}
            onChange={(event) => setForm((current) => ({ ...current, url: event.target.value }))}
          />
        </div>

        <div className="inline-actions">
          <button className="secondary-btn" type="button" onClick={onInspect} disabled={isInspecting}>
            {isInspecting ? '解析中...' : '解析媒体信息'}
          </button>
          <button className="primary-btn" type="button" onClick={onSubmit}>
            加入下载队列
          </button>
        </div>

        <div className="field">
          <label htmlFor="mode">下载模式</label>
          <select
            id="mode"
            value={form.mode}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                formatId:
                  event.target.value === 'video'
                    ? recommendedFormat?.formatId || ''
                    : 'bestaudio/best',
                formatSelection:
                  event.target.value === 'video'
                    ? {
                        formatId: recommendedFormat?.formatId || '',
                        hasAudio: Boolean(recommendedFormat?.hasAudio),
                        hasVideo: Boolean(recommendedFormat?.hasVideo),
                      }
                    : {
                        formatId: 'bestaudio/best',
                        hasAudio: true,
                        hasVideo: false,
                      },
                mode: event.target.value,
              }))
            }
          >
            <option value="video">视频</option>
            <option value="audio">音频</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="title">自定义文件名前缀</label>
          <input
            id="title"
            placeholder="可选，默认使用媒体标题"
            value={form.title}
            onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
          />
        </div>

        <div className="field">
          <label htmlFor="directory">下载目录</label>
          <div className="inline-actions">
            <input id="directory" readOnly value={directory} />
            <button className="secondary-btn" type="button" onClick={onDirectoryPick}>
              选择目录
            </button>
          </div>
        </div>
      </div>

      <div className="surface stack">
        <div className="space-between">
          <h2>高级选项</h2>
          <span className="helper-text">保持首版必要参数即可</span>
        </div>
        <div className="checkbox-grid">
          <label className="checkbox-row">
            <input
              checked={form.includeSubtitles}
              type="checkbox"
              onChange={() => onToggle('includeSubtitles')}
            />
            <span>下载字幕</span>
          </label>
          <label className="checkbox-row">
            <input
              checked={form.includeThumbnail}
              type="checkbox"
              onChange={() => onToggle('includeThumbnail')}
            />
            <span>下载封面</span>
          </label>
          <label className="checkbox-row">
            <input
              checked={form.includeMetadata}
              type="checkbox"
              onChange={() => onToggle('includeMetadata')}
            />
            <span>写入元数据</span>
          </label>
        </div>
      </div>

      {mediaInfo ? (
        <div className="surface stack">
          <div className="space-between">
            <div>
              <h2>{mediaInfo.title}</h2>
              <div className="task-meta">
                {mediaInfo.uploader || '未知上传者'} · {mediaInfo.extractor || 'yt-dlp'}
              </div>
            </div>
            <div className="tag-row">
              <span className="tag">{mediaInfo.formats.length} 个格式</span>
              {mediaInfo.duration ? <span className="tag">{mediaInfo.duration}s</span> : null}
            </div>
          </div>

          <div className="field">
            <label>格式选择</label>
            <div className="format-list">
              {mediaInfo.formats.map((format) => (
                <label className="format-option" key={format.formatId}>
                  <input
                    checked={form.formatId === format.formatId}
                    name="formatId"
                    type="radio"
                    value={format.formatId}
                    onChange={() => onSelectFormat(format.formatId)}
                  />
                  <div>
                    <strong>{buildFormatLabel(format)}</strong>
                    <div className="helper-text">
                      {format.fileSize ? `${Math.round(format.fileSize / 1024 / 1024)} MB` : '大小未知'}
                    </div>
                    <div className="helper-text">
                      {format.hasAudio && format.hasVideo
                        ? '自带音视频，可直接输出单文件'
                        : format.hasVideo
                          ? '纯视频流，下载时会自动补音频'
                          : '音频相关格式'}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

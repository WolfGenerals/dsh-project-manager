/**
 * dsh-project-manager — Client half.
 *
 * Replaces the shipped workspace browser in the `sidebar.workspaces` single
 * slot with two tabs: a card view of projects (grouped by parent directory)
 * and the sessions of the manually selected project. The registration uses
 * priority -1 so it shadows the shipped occupant; it declares no children
 * because the shipped entry still owns the slot's child declarations.
 */
window.__ModuleLoader__.load({
  id: 'dsh-project-manager',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useMemo, useRef } = React

    const NS = 'projectManager'
    const UI_KEY = 'dsh.projectManager.ui.v1'
    const APPEARANCE_KEY = 'dsh.projectManager.appearance.v1'
    const TAG_API = '/api/project-manager/tags'
    const UNGROUPED_ID = '__ungrouped__'
    const UNGROUPED_GROUP = '__ungrouped_group__'
    const RECENT_GROUP = '__recent_group__'
    const RECENT_PROJECT_LIMIT = 5
    const DEFAULT_WORKSPACE_TITLE = 'default-workspace'
    const EMPTY_MAP = new Map()
    const NOOP_SUBSCRIBE = () => () => {}
    const NOOP_SNAPSHOT = () => null

    const EN = {
      'workspace.defaultName': 'Default workspace',
      'tabs.label': 'Workspace views',
      'tab.projects': 'Projects',
      'tab.sessions': 'Sessions',
      'project.add': 'Add project',
      'project.untitled': 'Untitled project',
      'project.open': 'View sessions in {title}',
      'project.rename': 'Rename project {title}',
      'project.delete': 'Delete project {title}',
      'project.current': 'Current',
      'project.sessionCountOne': '1 session',
      'project.sessionCount': '{count} sessions',
      'project.live': '{count} active',
      'tags.generate': 'Generate language tags',
      'tags.generatingNamed': 'Analysing {title}…',
      'tags.error': "Couldn't generate tags. Try again.",
      'tags.errorScan': "The project couldn't be scanned. Try again.",
      'tags.errorNotFound': 'The project is no longer in the workspace list. Refresh and try again.',
      'tags.errorUnavailable': 'The tag service is unavailable. Try again later.',
      'tags.errorUnauthorized': "The tag service couldn't authenticate this page. Refresh and try again.",
      'tags.noLanguage': 'No language was detected for this project.',
      'project.ungrouped': 'Ungrouped sessions',
      'project.ungroupedPath': 'Not in a registered project',
      'group.uncategorized': 'Other',
      'group.ungrouped': 'Ungrouped',
      'group.recent': 'Recent projects',
      'session.new': 'New session',
      'session.untitled': 'Untitled',
      'session.switchCurrent': 'Switch to current project',
      'session.hiddenArchived': '{count} archived sessions hidden',
      'status.running': 'Running',
      'status.waitingApproval': 'Waiting for approval',
      'status.planReview': 'Plan awaiting review',
      'status.waitingAnswer': 'Waiting for answer',
      'status.unread': 'Completed (unread)',
      'status.failed': 'Failed',
      'status.idle': 'Idle',
      'status.compact.approval': 'Approval',
      'status.compact.planReview': 'Plan review',
      'status.compact.answer': 'Answer',
      'time.justNow': 'Just now',
      'time.minutesAgo': '{count} min ago',
      'time.hoursAgo': '{count} h ago',
      'time.daysAgo': '{count} d ago',
      'add.title': 'Add project',
      'add.pathLabel': 'Project folder path',
      'add.pathPlaceholder': 'For example C:\\Projects\\my-app',
      'add.pick': 'Choose folder…',
      'add.confirm': 'Add',
      'add.busy': 'Adding…',
      'rename.label': 'Project name',
      'delete.title': 'Delete project',
      'delete.confirm': 'Remove the project registration for "{title}"? The folder and sessions are not deleted.',
      'common.cancel': 'Cancel',
      'common.save': 'Save',
      'common.saving': 'Saving…',
      'common.delete': 'Delete',
      'common.deleting': 'Deleting…',
      'common.loading': 'Loading…',
      'empty.projects.title': 'No projects yet',
      'empty.projects.hint': 'Add a local folder as a project. Cards are grouped automatically by their parent folder.',
      'empty.projects.action': 'Add project',
      'empty.sessions.title': 'No sessions in this project yet',
      'empty.sessions.hint': 'Use + in the toolbar to start a new session.',
      'empty.sessions.noProjectTitle': 'No projects yet',
      'empty.sessions.noProjectHint': 'Add a project on the Projects tab first.',
      'empty.sessions.noProjectAction': 'Go to Projects',
      'error.actionGeneric': 'Action failed. Try again.',
      'error.workspaceInvalidPath': "This folder path can't be used as a project.",
      'error.workspaceNameConflict': 'A project with this name already exists.',
      'error.workspaceNotFound': 'This project no longer exists. Refresh and try again.',
      'error.pickerUnavailable': "The folder picker isn't available here. Enter the path manually.",
      'error.loadProjects': "Projects couldn't be loaded. Refresh the page and try again.",
      'error.staleProjects': 'The project list connection was interrupted. Data may be out of date. Refresh the page and try again.',
    }

    const ZH = {
      'workspace.defaultName': '默认工作区',
      'tabs.label': '工作区视图',
      'tab.projects': '项目',
      'tab.sessions': '会话',
      'project.add': '添加项目',
      'project.untitled': '未命名项目',
      'project.open': '查看 {title} 的会话',
      'project.rename': '重命名项目 {title}',
      'project.delete': '删除项目 {title}',
      'project.current': '当前',
      'project.sessionCountOne': '1 个会话',
      'project.sessionCount': '{count} 个会话',
      'project.live': '{count} 个进行中',
      'tags.generate': '生成语言标签',
      'tags.generatingNamed': '正在分析 {title}…',
      'tags.error': '标签生成失败，请稍后重试。',
      'tags.errorScan': '项目扫描失败，请稍后重试。',
      'tags.errorNotFound': '项目已不在工作区列表中，请刷新后重试。',
      'tags.errorUnavailable': '标签服务当前不可用，请稍后重试。',
      'tags.errorUnauthorized': '标签服务鉴权失败，请刷新页面后重试。',
      'tags.noLanguage': '没有识别到这个项目的编程语言。',
      'project.ungrouped': '未分组会话',
      'project.ungroupedPath': '不属于任何已登记项目',
      'group.uncategorized': '其他',
      'group.ungrouped': '未分组',
      'group.recent': '最近项目',
      'session.new': '新会话',
      'session.untitled': '未命名',
      'session.switchCurrent': '切换到当前项目',
      'session.hiddenArchived': '已隐藏 {count} 个已归档会话',
      'status.running': '运行中',
      'status.waitingApproval': '等待审批',
      'status.planReview': '计划待审阅',
      'status.waitingAnswer': '等待回答',
      'status.unread': '已完成（未读）',
      'status.failed': '执行失败',
      'status.idle': '空闲',
      'status.compact.approval': '待审批',
      'status.compact.planReview': '待审阅',
      'status.compact.answer': '待回答',
      'time.justNow': '刚刚',
      'time.minutesAgo': '{count} 分钟前',
      'time.hoursAgo': '{count} 小时前',
      'time.daysAgo': '{count} 天前',
      'add.title': '添加项目',
      'add.pathLabel': '项目文件夹路径',
      'add.pathPlaceholder': '例如 C:\\Projects\\my-app',
      'add.pick': '选择文件夹…',
      'add.confirm': '添加',
      'add.busy': '添加中…',
      'rename.label': '项目名称',
      'delete.title': '删除项目',
      'delete.confirm': '删除“{title}”的项目登记？文件夹和会话不会被删除。',
      'common.cancel': '取消',
      'common.save': '保存',
      'common.saving': '保存中…',
      'common.delete': '删除',
      'common.deleting': '删除中…',
      'common.loading': '加载中…',
      'empty.projects.title': '还没有项目',
      'empty.projects.hint': '添加一个本地文件夹作为项目，卡片会按所在上级目录自动分组。',
      'empty.projects.action': '添加项目',
      'empty.sessions.title': '这个项目还没有会话',
      'empty.sessions.hint': '点击工具栏的 + 新建一个会话。',
      'empty.sessions.noProjectTitle': '还没有项目',
      'empty.sessions.noProjectHint': '先到「项目」分页添加一个项目。',
      'empty.sessions.noProjectAction': '去项目分页',
      'error.actionGeneric': '操作失败，请稍后重试。',
      'error.workspaceInvalidPath': '这个文件夹路径不能用作项目。',
      'error.workspaceNameConflict': '项目名称已存在，请换一个名称。',
      'error.workspaceNotFound': '项目已不存在，请刷新后重试。',
      'error.pickerUnavailable': '当前环境无法打开文件夹选择器，请手动输入路径。',
      'error.loadProjects': '项目列表加载失败，请刷新页面重试。',
      'error.staleProjects': '项目列表连接中断，显示的可能不是最新数据。请刷新页面重试。',
    }

    const STYLES = String.raw`
.pm-root {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family, inherit);
  font-size: 13px;
  line-height: 1.4;
}
.pm-root:not(.pm-rail) {
  flex: none;
  max-height: 100cqh;
}
.pm-root *,
.pm-root *::before,
.pm-root *::after { box-sizing: border-box; }
.pm-root button { font-family: inherit; }
.pm-root button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: -2px;
}
.pm-root .pm-input:focus-visible {
  outline: none;
  border-color: var(--dsw-alias-brand-primary);
}
.pm-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
.pm-toolbar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 36px;
  padding: 0 4px 0 var(--dsh-sidebar-row-padding, 12px);
}
.pm-tabs {
  flex: 1;
  min-width: 0;
  display: flex;
  gap: 2px;
  padding: 2px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 10%, transparent);
}
.pm-tab {
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0 8px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
}
.pm-tab:hover { color: var(--dsw-alias-label-primary); }
.pm-tab[aria-selected="true"] {
  background: var(--dsw-alias-bg-layer-1);
  border-color: var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
}
.pm-icon-btn {
  flex: none;
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.pm-icon-btn:hover:not(:disabled) {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.pm-icon-btn:disabled { opacity: 0.5; cursor: default; }
.pm-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: pm-spin 800ms linear infinite;
}
@keyframes pm-spin {
  to { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  .pm-spinner { animation: none; }
}
.pm-panel {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.pm-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 2px var(--dsh-sidebar-inline-padding, 8px) 12px;
}
@container scroll-state(scrollable: bottom) {
  .pm-root:not(.pm-rail) .pm-scroll { overflow-y: hidden; }
}
.pm-add-form {
  margin-bottom: 10px;
  padding: 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-bg-layer-1);
}
.pm-add-title {
  margin: 0 0 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.pm-form-label {
  display: block;
  margin-bottom: 4px;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.pm-input {
  width: 100%;
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 6px;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 12px;
  outline: none;
}
.pm-input::placeholder { color: var(--dsw-alias-label-tertiary); }
.pm-input:focus { border-color: var(--dsw-alias-brand-primary); }
@media (pointer: coarse) {
  .pm-input { font-size: 16px; }
}
.pm-form-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
}
.pm-spacer { flex: 1; }
.pm-btn {
  height: 28px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
}
.pm-btn:hover:not(:disabled) {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.pm-btn:disabled { opacity: 0.5; cursor: default; }
.pm-btn-primary {
  border-color: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-brand-primary);
  font-weight: 600;
}
.pm-btn-primary:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
  color: var(--dsw-alias-brand-primary);
}
.pm-btn-danger {
  border-color: var(--dsw-alias-state-error-primary);
  color: var(--dsw-alias-state-error-primary);
}
.pm-btn-danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent);
  color: var(--dsw-alias-state-error-primary);
}
.pm-error {
  margin: 6px 0 0;
  font-size: 11px;
  line-height: 1.45;
  color: var(--dsw-alias-state-error-primary);
  word-break: break-word;
}
.pm-error-banner {
  margin: 0 0 8px;
  padding: 8px 10px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, transparent);
  border-radius: var(--dsw-radius-sm, 8px);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
  color: var(--dsw-alias-state-error-primary);
  font-size: 11px;
  line-height: 1.45;
  word-break: break-word;
}
.pm-tag-notice {
  flex: none;
  padding: 0 calc(var(--dsh-sidebar-inline-padding, 8px) + 4px) 0 var(--dsh-sidebar-row-padding, 12px);
}
.pm-tag-notice .pm-error-banner { margin-bottom: 6px; }
.pm-group { margin-top: 8px; }
.pm-group:first-child { margin-top: 0; }
.pm-group-head {
  display: flex;
  align-items: center;
  margin: 0 0 6px;
}
.pm-group-toggle {
  flex: 1;
  min-width: 0;
  height: 24px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 4px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}
.pm-group-toggle:hover {
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-layer-1);
}
.pm-group-pinned .pm-group-toggle,
.pm-group-pinned .pm-group-toggle:hover {
  color: var(--dsw-alias-brand-primary);
}
.pm-chevron {
  flex: none;
  display: inline-flex;
  transition: transform 120ms ease;
}
.pm-chevron[data-open="true"] { transform: rotate(90deg); }
.pm-group-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pm-group-count {
  flex: none;
  font-weight: 500;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-tertiary));
}
.pm-group-cards {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.pm-card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-bg-layer-1);
  overflow: hidden;
  transition: border-color 120ms ease, background-color 120ms ease;
}
.pm-card:hover { border-color: var(--dsw-alias-border-l2); }
.pm-card-selected {
  border-color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, var(--dsw-alias-bg-layer-1));
}
.pm-card-row {
  display: flex;
  align-items: stretch;
  min-width: 0;
}
.pm-card-main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 2px 9px 9px;
  border: none;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.pm-card-icon {
  flex: none;
  width: 30px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-brand-primary);
}
.pm-card-icon[data-synthetic="true"] {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-tertiary);
}
.pm-lang-badge {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1;
  color: var(--dsw-alias-brand-primary);
}
.pm-card-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.pm-card-title-row {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.pm-card-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.pm-current-pill {
  flex: none;
  height: 16px;
  padding: 0 5px;
  display: inline-flex;
  align-items: center;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 50%, transparent);
  border-radius: 999px;
  color: var(--dsw-alias-brand-primary);
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
}
.pm-card-path {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
  direction: ltr;
}
.pm-card-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  row-gap: 4px;
  min-width: 0;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.pm-tag-row {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
}
.pm-session-tags { margin-top: 4px; }
.pm-tag-chip {
  display: inline-block;
  max-width: 100%;
  height: 16px;
  padding: 0 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);
  color: var(--dsw-alias-brand-primary);
  font-size: 10px;
  line-height: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pm-live {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--dsw-alias-brand-primary);
}
.pm-live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-brand-primary);
}
.pm-card-actions {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 4px 4px 0 0;
}
.pm-card-action {
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}
.pm-card-action:hover {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.pm-card-form {
  padding: 8px 9px 9px;
  border-top: 1px solid var(--dsw-alias-border-l1);
}
.pm-confirm-text {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--dsw-alias-label-secondary);
}
.pm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 28px 12px 20px;
  text-align: center;
  color: var(--dsw-alias-label-secondary);
}
.pm-empty-icon {
  color: var(--dsw-alias-label-tertiary);
  margin-bottom: 2px;
}
.pm-empty-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.pm-empty-hint {
  max-width: 220px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-tertiary);
}
.pm-empty .pm-btn { margin-top: 6px; }
.pm-session-head {
  flex: none;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 2px calc(var(--dsh-sidebar-inline-padding, 8px) + 4px) 8px var(--dsh-sidebar-row-padding, 12px);
}
.pm-session-project {
  flex: 1;
  min-width: 0;
}
.pm-session-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.pm-session-lang {
  flex: none;
  min-width: 24px;
  height: 24px;
  padding: 0 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-brand-primary);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1;
}
.pm-session-project-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.pm-session-path {
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
  direction: ltr;
}
.pm-current-bar {
  flex: none;
  padding: 0 calc(var(--dsh-sidebar-inline-padding, 8px) + 4px) 8px var(--dsh-sidebar-row-padding, 12px);
}
.pm-current-bar .pm-btn { width: 100%; }
.pm-hidden-note {
  margin: 0 0 6px;
  padding: 0 2px;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.pm-session-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.pm-session-row {
  width: 100%;
  min-height: 34px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  border: none;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  text-align: left;
  cursor: pointer;
}
.pm-session-row:hover { background: var(--dsw-alias-bg-layer-1); }
.pm-session-row-current { background: var(--dsw-alias-bg-layer-1); }
.pm-session-row-current .pm-session-title { font-weight: 600; }
.pm-session-leading {
  flex: none;
  width: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.pm-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--dsw-alias-state-idle-primary);
}
.pm-dot[data-state="ongoing"] {
  background: var(--dsw-alias-brand-primary);
  animation: pm-pulse 1.6s ease-in-out infinite;
}
.pm-dot[data-state="warning"] { background: var(--dsw-alias-state-warn-primary); }
.pm-dot[data-state="done"] { background: var(--dsw-alias-state-success-primary); }
.pm-dot[data-state="error"] { background: var(--dsw-alias-state-error-primary); }
@keyframes pm-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
@media (prefers-reduced-motion: reduce) {
  .pm-dot[data-state="ongoing"] { animation: none; }
}
.pm-session-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 500;
}
.pm-session-tail {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 45%;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
  white-space: nowrap;
}
.pm-session-tail-warning { color: var(--dsw-alias-state-warn-primary); }
.pm-session-time {
  overflow: hidden;
  text-overflow: ellipsis;
}
.pm-rail {
  flex: 1;
  align-items: center;
  gap: 4px;
  padding-top: 0;
}
.pm-rail-btn {
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-md, 10px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
}
.pm-rail-btn:hover { background: var(--dsw-alias-bg-layer-2); }
.pm-rail-btn[aria-current="true"] {
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-brand-primary);
}
`

    const messageOf = (error) => {
      if (error && typeof error === 'object' && 'message' in error) return String(error.message)
      return String(error)
    }
    const codeOfError = (error) => {
      if (!error) return undefined
      if (typeof error === 'object') {
        const rpc = error.rpcError
        if (rpc && typeof rpc.code === 'string') return rpc.code
        if (typeof error.code === 'string') return error.code
      }
      const match = messageOf(error).match(/(?:workspace|directory-picker)\/[a-z-]+/)
      return match ? match[0] : undefined
    }
    const ERROR_KEYS = {
      'workspace/invalid-path': 'error.workspaceInvalidPath',
      'workspace/name-conflict': 'error.workspaceNameConflict',
      'workspace/not-found': 'error.workspaceNotFound',
    }
    const describeError = (error, t) => {
      const code = codeOfError(error)
      if (code && Object.prototype.hasOwnProperty.call(ERROR_KEYS, code)) {
        return t(ERROR_KEYS[code])
      }
      return t('error.actionGeneric')
    }
    const describeTagError = (error, t) => {
      const code = error && error.code
      if (code === 'no-languages') return t('tags.noLanguage')
      if (code === 'not-found') return t('tags.errorNotFound')
      if (code === 'unavailable') return t('tags.errorUnavailable')
      if (code === 'unauthorized') return t('tags.errorUnauthorized')
      if (code === 'scan-failed' || code === 'internal') return t('tags.errorScan')
      return t('tags.error')
    }
    const requestTagScan = async (workspaceId) => {
      const init = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ workspaceId }),
      }
      let response
      try {
        const transport = typeof globalThis !== 'undefined' ? globalThis.__DSH_TRANSPORT__ : undefined
        response = transport && typeof transport.fetch === 'function'
          ? await transport.fetch(TAG_API, init)
          : await fetch(TAG_API, init)
      } catch (error) {
        throw new Error(`tag scan request failed: ${messageOf(error)}`)
      }
      let body = null
      try { body = await response.json() } catch { body = null }
      if (!body || body.ok !== true) {
        const error = new Error(
          body && body.error && body.error.message
            ? body.error.message
            : `HTTP ${response.status}`,
        )
        error.code = body && body.error && body.error.code
          ? body.error.code
          : (response.status === 401 || response.status === 403
            ? 'unauthorized'
            : `http-${response.status}`)
        error.status = response.status
        throw error
      }
      return body.value || {}
    }
    const useObservableSnapshot = (observable) => {
      const subscribe = React.useMemo(
        () => (
          observable && typeof observable.subscribe === 'function'
            ? (notify) => observable.subscribe(notify)
            : NOOP_SUBSCRIBE
        ),
        [observable],
      )
      const getSnapshot = React.useMemo(
        () => (
          observable && typeof observable.getSnapshot === 'function'
            ? () => observable.getSnapshot()
            : NOOP_SNAPSHOT
        ),
        [observable],
      )
      return React.useSyncExternalStore(subscribe, getSnapshot)
    }

    const normalizeSlashes = (value) => String(value || '').replace(/\\/g, '/')
    const trimTrailing = (value) => (value.length > 1 ? value.replace(/\/+$/, '') : value)
    const parentDirOf = (path) => {
      const value = normalizeSlashes(path)
      if (!value) return ''
      const clean = trimTrailing(value)
      const index = clean.lastIndexOf('/')
      if (index < 0) return ''
      if (index === 0) return '/'
      const dir = clean.slice(0, index)
      return /^[A-Za-z]:$/.test(dir) ? `${dir}/` : dir
    }
    const baseNameOf = (path) => {
      const value = trimTrailing(normalizeSlashes(path))
      const index = value.lastIndexOf('/')
      return index < 0 ? value : value.slice(index + 1)
    }
    const groupKeyOf = (path) => {
      const dir = parentDirOf(path)
      return /^[A-Za-z]:/.test(dir) || dir.startsWith('//') ? dir.toLowerCase() : dir
    }
    const groupLabelOf = (path, t) => {
      const dir = parentDirOf(path)
      if (!dir) return t('group.uncategorized')
      return baseNameOf(dir) || dir
    }

    const emptyUiState = { tab: 'projects', selectedProjectId: null, collapsedGroups: [] }
    const loadUiState = () => {
      try {
        if (typeof localStorage === 'undefined') return { ...emptyUiState }
        const raw = localStorage.getItem(UI_KEY)
        if (!raw) return { ...emptyUiState }
        const parsed = JSON.parse(raw)
        const tab = parsed && (parsed.tab === 'sessions' || parsed.tab === 'projects')
          ? parsed.tab
          : 'projects'
        const selectedProjectId = parsed && typeof parsed.selectedProjectId === 'string'
          ? parsed.selectedProjectId
          : null
        const collapsedGroups = parsed && Array.isArray(parsed.collapsedGroups)
          ? parsed.collapsedGroups.filter((value) => typeof value === 'string')
          : []
        return { tab, selectedProjectId, collapsedGroups }
      } catch {
        return { ...emptyUiState }
      }
    }
    const saveUiState = (state) => {
      try {
        if (typeof localStorage === 'undefined') return
        localStorage.setItem(UI_KEY, JSON.stringify(state))
      } catch {
        // A disabled or full localStorage only loses view preferences.
      }
    }
    const loadAppearances = () => {
      try {
        if (typeof localStorage === 'undefined') return {}
        const raw = localStorage.getItem(APPEARANCE_KEY)
        if (!raw) return {}
        const parsed = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
        const result = {}
        for (const [workspaceId, value] of Object.entries(parsed)) {
          if (!value || typeof value !== 'object') continue
          const tags = Array.isArray(value.tags)
            ? value.tags
              .filter((tag) => typeof tag === 'string' && tag.trim() !== '')
              .slice(0, 3)
              .map((tag) => tag.slice(0, 32))
            : []
          const icon = typeof value.icon === 'string' ? value.icon.slice(0, 6) : ''
          if (tags.length > 0 || icon !== '') result[workspaceId] = { tags, icon }
        }
        return result
      } catch {
        return {}
      }
    }
    const saveAppearances = (value) => {
      try {
        if (typeof localStorage === 'undefined') return
        localStorage.setItem(APPEARANCE_KEY, JSON.stringify(value))
      } catch {
        // Appearance preferences are best-effort browser state.
      }
    }

    const isOrdinarySummary = (summary) => (
      !!summary && summary.origin !== 'subagent' && summary.origin !== 'side' && summary.blank !== true
    )
    const isCurrentBlankSummary = (summary) => (
      !!summary
      && summary.origin !== 'subagent'
      && summary.origin !== 'side'
      && summary.blank === true
      && !!summary.retainedBy
      && (summary.retainedBy.mainView || 0) > 0
    )
    const isListableSummary = (summary) => (
      isOrdinarySummary(summary) || isCurrentBlankSummary(summary)
    )
    const isSessionVisible = (summary, archivedSet) => (
      isListableSummary(summary) && !(archivedSet && archivedSet.has(summary.id))
    )
    const isSessionArchived = (summary, archivedSet) => (
      isOrdinarySummary(summary) && !!(archivedSet && archivedSet.has(summary.id))
    )
    const titleOfSession = (summary, t) => {
      if (!summary) return t('session.untitled')
      if (summary.title) return String(summary.title)
      if (summary.blank) return t('session.new')
      return t('session.untitled')
    }
    const pendingKindOf = (interaction) => {
      const kind = interaction && typeof interaction === 'object' ? interaction.kind : interaction
      return kind === 'approval' || kind === 'plan-review' || kind === 'question' ? kind : undefined
    }
    const statusInfoOf = (summary, status, t) => {
      const pending = pendingKindOf(status && status.pendingInteraction)
      const running = status && status.running !== undefined
        ? status.running === true
        : !!(summary && summary.running === true)
      const completed = !!(status && status.completionUnread === true)
      const failed = !!(status && status.completionFailed === true)
      if (pending === 'approval') {
        return { state: 'warning', label: t('status.waitingApproval'), compact: t('status.compact.approval') }
      }
      if (pending === 'plan-review') {
        return { state: 'warning', label: t('status.planReview'), compact: t('status.compact.planReview') }
      }
      if (pending === 'question') {
        return { state: 'warning', label: t('status.waitingAnswer'), compact: t('status.compact.answer') }
      }
      if (running) return { state: 'ongoing', label: t('status.running') }
      if (completed) {
        return failed
          ? { state: 'error', label: t('status.failed') }
          : { state: 'done', label: t('status.unread') }
      }
      return { state: 'idle', label: t('status.idle') }
    }
    const formatRelative = (updatedAt, now, t, activeLocale) => {
      if (!updatedAt) return ''
      const diff = Math.max(0, now - updatedAt)
      if (diff < 60000) return t('time.justNow')
      const minutes = Math.floor(diff / 60000)
      if (minutes < 60) return t('time.minutesAgo', { count: minutes })
      const hours = Math.floor(minutes / 60)
      if (hours < 24) return t('time.hoursAgo', { count: hours })
      const days = Math.floor(hours / 24)
      if (days < 7) return t('time.daysAgo', { count: days })
      try {
        return new Date(updatedAt).toLocaleDateString(activeLocale || undefined, {
          month: 'short',
          day: 'numeric',
        })
      } catch {
        return new Date(updatedAt).toLocaleDateString()
      }
    }
    const currentListedSessionId = (sessions) => {
      const byId = sessions && sessions.byId ? sessions.byId : {}
      let session = Object.values(byId).find(
        (row) => row && row.retainedBy && (row.retainedBy.mainView || 0) > 0,
      )
      if (!session) return undefined
      const seen = new Set()
      while (
        session
        && (session.origin === 'subagent' || session.origin === 'side')
        && session.parentId !== undefined
        && !seen.has(session.id)
      ) {
        seen.add(session.id)
        const parent = byId[session.parentId]
        if (!parent) break
        session = parent
      }
      return session ? session.id : undefined
    }
    const orderSessionIds = (ids, byId, pinnedIndex) => {
      const list = Array.isArray(ids) ? ids : []
      const pinned = list
        .filter((id) => pinnedIndex.has(id))
        .sort((left, right) => pinnedIndex.get(left) - pinnedIndex.get(right))
      const rest = list
        .filter((id) => !pinnedIndex.has(id))
        .map((id, index) => ({
          id,
          index,
          time: (byId[id] && byId[id].updatedAt) || 0,
        }))
      rest.sort((left, right) => (
        (right.time - left.time) || (left.index - right.index)
      ))
      return pinned.concat(rest.map((entry) => entry.id))
    }

    const IconChevron = ({ size = 12 }) => h(
      'svg',
      {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, focusable: 'false',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
      },
      h('path', { d: 'M6 3.5 10.5 8 6 12.5' }),
    )
    const IconTag = ({ size = 16 }) => h(
      'svg',
      {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, focusable: 'false',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
      },
      h('path', { d: 'M2.2 2.2h5.2l6.4 6.4-5.2 5.2-6.4-6.4V2.2Z' }),
      h('circle', { cx: 5, cy: 5, r: 1, fill: 'currentColor', stroke: 'none' }),
    )
    const IconPlus = ({ size = 16 }) => h(
      'svg',
      {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, focusable: 'false',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round',
      },
      h('path', { d: 'M8 3v10M3 8h10' }),
    )
    const IconFolder = ({ size = 16 }) => h(
      'svg',
      {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, focusable: 'false',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
      },
      h('path', { d: 'M2 4.2A1.2 1.2 0 0 1 3.2 3h2.7l1.1 1.3h5.8A1.2 1.2 0 0 1 14 5.5v6.3A1.2 1.2 0 0 1 12.8 13H3.2A1.2 1.2 0 0 1 2 11.8V4.2Z' }),
    )
    const IconGrid = ({ size = 18 }) => h(
      'svg',
      {
        width: size, height: size, viewBox: '0 0 18 18', fill: 'none',
        'aria-hidden': true, focusable: 'false',
        stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round',
      },
      h('rect', { x: 2.5, y: 2.5, width: 5, height: 5, rx: 1.3 }),
      h('rect', { x: 10.5, y: 2.5, width: 5, height: 5, rx: 1.3 }),
      h('rect', { x: 2.5, y: 10.5, width: 5, height: 5, rx: 1.3 }),
      h('rect', { x: 10.5, y: 10.5, width: 5, height: 5, rx: 1.3 }),
    )
    const IconChat = ({ size = 18 }) => h(
      'svg',
      {
        width: size, height: size, viewBox: '0 0 18 18', fill: 'none',
        'aria-hidden': true, focusable: 'false',
        stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round',
      },
      h('path', { d: 'M2.7 4A1.2 1.2 0 0 1 3.9 2.8h10.2A1.2 1.2 0 0 1 15.3 4v6.4a1.2 1.2 0 0 1-1.2 1.2H8l-2.8 2.2v-2.2H3.9a1.2 1.2 0 0 1-1.2-1.2V4Z' }),
    )
    const IconPencil = ({ size = 14 }) => h(
      'svg',
      {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, focusable: 'false',
        stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
      },
      h('path', { d: 'M3.2 12.8 4 10l7.2-7.2a1 1 0 0 1 1.4 0l.6.6a1 1 0 0 1 0 1.4L6 12l-2.8.8Z' }),
      h('path', { d: 'M10.2 4.4 11.6 5.8' }),
    )
    const IconTrash = ({ size = 14 }) => h(
      'svg',
      {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, focusable: 'false',
        stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
      },
      h('path', { d: 'M3 4.6h10M6.2 4.6V3.2h3.6v1.4M4.6 4.6l.6 8.2h5.6l.6-8.2' }),
    )

    function ProjectManagerSidebar(props) {
      const {
        wide,
        expandSidebar,
        useWorkspaces,
        useSessions,
        useSessionStatus,
        useSectionScroller,
        useContextMenu,
        t,
        openSession,
        startSession,
        createWorkspace,
        renameWorkspace,
        deleteWorkspace,
        pickDirectory,
        getLocale,
        shippedBrowserFace,
      } = props

      const [initialUi] = useState(loadUiState)
      const [tab, setTab] = useState(initialUi.tab)
      const [selectedId, setSelectedId] = useState(initialUi.selectedProjectId)
      const [collapsedGroups, setCollapsedGroups] = useState(
        () => new Set(initialUi.collapsedGroups),
      )

      const [addOpen, setAddOpen] = useState(false)
      const [addPath, setAddPath] = useState('')
      const [addBusy, setAddBusy] = useState(false)
      const [addPicking, setAddPicking] = useState(false)
      const [addError, setAddError] = useState('')
      const [renamingId, setRenamingId] = useState(null)
      const [renamingCardKey, setRenamingCardKey] = useState(null)
      const [renameValue, setRenameValue] = useState('')
      const [renameBusy, setRenameBusy] = useState(false)
      const [renameError, setRenameError] = useState('')
      const [deletingId, setDeletingId] = useState(null)
      const [deletingCardKey, setDeletingCardKey] = useState(null)
      const [deleteBusy, setDeleteBusy] = useState(false)
      const [deleteError, setDeleteError] = useState('')
      const [appearances, setAppearances] = useState(loadAppearances)
      const [tagStates, setTagStates] = useState({})
      const [now, setNow] = useState(() => Date.now())

      useEffect(() => {
        const handle = window.setInterval(() => setNow(Date.now()), 60000)
        return () => window.clearInterval(handle)
      }, [])

      useEffect(() => {
        saveUiState({
          tab,
          selectedProjectId: selectedId,
          collapsedGroups: Array.from(collapsedGroups),
        })
      }, [tab, selectedId, collapsedGroups])

      useEffect(() => {
        saveAppearances(appearances)
      }, [appearances])

      const sectionScroller = useSectionScroller()
      const bindScrollerRef = sectionScroller && typeof sectionScroller.bindScrollerRef === 'function'
        ? sectionScroller.bindScrollerRef
        : undefined

      const wsState = useWorkspaces((state) => state)
      const sessions = useSessions((state) => state)
      const statuses = useSessionStatus((state) => state)
      const { getTriggerProps } = useContextMenu()
      const shippedFace = typeof shippedBrowserFace === 'function' ? shippedBrowserFace() : null
      const workspaceRequestSource = shippedFace && shippedFace.hooks
        ? shippedFace.hooks.workspaceActionRequest
        : null
      const workspaceRequest = useObservableSnapshot(workspaceRequestSource)
      const settleWorkspaceAction = shippedFace && typeof shippedFace.settleWorkspaceAction === 'function'
        ? shippedFace.settleWorkspaceAction
        : null

      const baseId = React.useId()
      const projectsTabRef = useRef(null)
      const sessionsTabRef = useRef(null)
      const plusButtonRef = useRef(null)
      const pendingFocusRef = useRef(null)
      const pendingTabFocusRef = useRef(null)
      const actionButtonsRef = useRef(new Map())
      const activeMenuCardRef = useRef(null)
      const addInputRef = useRef(null)
      const renameInputRef = useRef(null)
      const deleteConfirmButtonRef = useRef(null)

      useEffect(() => {
        if (!wide || !pendingTabFocusRef.current) return
        const next = pendingTabFocusRef.current
        pendingTabFocusRef.current = null
        const ref = next === 'projects' ? projectsTabRef : sessionsTabRef
        if (ref.current) ref.current.focus()
      }, [tab, wide])

      useEffect(() => {
        const focus = pendingFocusRef.current
        if (!focus) return
        pendingFocusRef.current = null
        if (typeof document !== 'undefined') {
          const active = document.activeElement
          if (active && active !== document.body && active.isConnected) return
        }
        focus()
      })

      const items = wsState && Array.isArray(wsState.items) ? wsState.items : []
      const phase = wsState ? wsState.phase : 'ready'
      const wsStreamState = wsState && typeof wsState.state === 'string' ? wsState.state : 'idle'
      const archivedSessionIds = wsState && Array.isArray(wsState.archivedSessionIds)
        ? wsState.archivedSessionIds
        : []
      const pinnedSessionIds = wsState && Array.isArray(wsState.pinnedSessionIds)
        ? wsState.pinnedSessionIds
        : []
      const sessionsPhase = sessions ? sessions.phase : 'ready'
      const byId = sessions && sessions.byId ? sessions.byId : {}
      const sessionIds = sessions && Array.isArray(sessions.ids) ? sessions.ids : []
      const statusesMap = statuses && typeof statuses.get === 'function' ? statuses : EMPTY_MAP
      const activeLocale = typeof getLocale === 'function' ? getLocale() : undefined

      const archivedSet = useMemo(() => new Set(archivedSessionIds), [archivedSessionIds])
      const pinnedIndex = useMemo(() => {
        const index = new Map()
        pinnedSessionIds.forEach((id, position) => {
          if (!index.has(id)) index.set(id, position)
        })
        return index
      }, [pinnedSessionIds])

      const defaultWorkspaceName = t('workspace.defaultName')
      const workspaces = useMemo(() => items.map((workspace) => ({
        ...workspace,
        displayTitle: workspace.title === DEFAULT_WORKSPACE_TITLE
          ? defaultWorkspaceName
          : (workspace.title || ''),
      })), [items, defaultWorkspaceName])

      const projectEntries = useMemo(() => {
        const entries = []
        const accounted = new Set()
        for (const workspace of workspaces) {
          const rawIds = Array.isArray(workspace.sessionIds) ? workspace.sessionIds : []
          for (const id of rawIds) accounted.add(id)
          let latestSessionAt = 0
          for (const id of rawIds) {
            const updatedAt = byId[id] && typeof byId[id].updatedAt === 'number'
              ? byId[id].updatedAt
              : 0
            if (updatedAt > latestSessionAt) latestSessionAt = updatedAt
          }
          const parsedWorkspaceUpdated = Date.parse(workspace.updatedAt || '')
          const lastActivityAt = Math.max(
            Number.isFinite(parsedWorkspaceUpdated) ? parsedWorkspaceUpdated : 0,
            latestSessionAt,
          )
          entries.push({
            id: workspace.workspaceId,
            title: workspace.displayTitle || baseNameOf(workspace.path) || t('project.untitled'),
            path: workspace.path || '',
            sessionIds: rawIds.filter((id) => isSessionVisible(byId[id], archivedSet)),
            archivedCount: rawIds.filter((id) => isSessionArchived(byId[id], archivedSet)).length,
            lastActivityAt,
            synthetic: false,
            workspaceId: workspace.workspaceId,
          })
        }
        const ungroupedIds = sessionIds.filter((id) => (
          !accounted.has(id) && isListableSummary(byId[id])
        ))
        const visibleUngrouped = ungroupedIds.filter((id) => isSessionVisible(byId[id], archivedSet))
        if (visibleUngrouped.length > 0) {
          const lastActivityAt = ungroupedIds.reduce((latest, id) => {
            const updatedAt = byId[id] && typeof byId[id].updatedAt === 'number'
              ? byId[id].updatedAt
              : 0
            return Math.max(latest, updatedAt)
          }, 0)
          entries.push({
            id: UNGROUPED_ID,
            title: t('project.ungrouped'),
            path: t('project.ungroupedPath'),
            sessionIds: visibleUngrouped,
            archivedCount: ungroupedIds.filter((id) => isSessionArchived(byId[id], archivedSet)).length,
            lastActivityAt,
            synthetic: true,
            workspaceId: null,
          })
        }
        return entries
      }, [workspaces, byId, archivedSet, sessionIds, t])

      const selectedProject = useMemo(() => (
        projectEntries.find((entry) => entry.id === selectedId) || projectEntries[0] || null
      ), [projectEntries, selectedId])
      const selectedTagState = selectedProject && !selectedProject.synthetic
        ? tagStates[selectedProject.id] || null
        : null
      const selectedTagBusy = !!(selectedTagState && selectedTagState.busy)
      const selectedTagError = selectedTagState && typeof selectedTagState.error === 'string'
        ? selectedTagState.error
        : ''

      const groups = useMemo(() => {
        const map = new Map()
        for (const project of projectEntries) {
          const key = project.synthetic ? UNGROUPED_GROUP : groupKeyOf(project.path)
          let group = map.get(key)
          if (!group) {
            group = {
              key,
              label: project.synthetic ? t('group.ungrouped') : groupLabelOf(project.path, t),
              fullPath: project.synthetic ? '' : parentDirOf(project.path),
              projects: [],
            }
            map.set(key, group)
          }
          group.projects.push(project)
        }
        const result = Array.from(map.values())
        for (const group of result) {
          group.projects.sort((left, right) => right.lastActivityAt - left.lastActivityAt)
        }
        const recentProjects = projectEntries
          .filter((project) => !project.synthetic)
          .slice()
          .sort((left, right) => right.lastActivityAt - left.lastActivityAt)
          .slice(0, RECENT_PROJECT_LIMIT)
        if (recentProjects.length > 0) {
          result.unshift({
            key: RECENT_GROUP,
            label: t('group.recent'),
            fullPath: '',
            pinned: true,
            projects: recentProjects,
          })
        }
        return result
      }, [projectEntries, t])

      const orderedSessionIds = useMemo(() => {
        if (!selectedProject) return []
        return orderSessionIds(selectedProject.sessionIds, byId, pinnedIndex)
      }, [selectedProject, byId, pinnedIndex])

      const currentId = useMemo(() => currentListedSessionId(sessions), [sessions])
      const currentProject = useMemo(() => {
        if (!currentId) return null
        return projectEntries.find((project) => project.sessionIds.includes(currentId)) || null
      }, [currentId, projectEntries])

      useEffect(() => {
        if (!workspaceRequest || typeof workspaceRequest !== 'object') return
        const action = workspaceRequest.action
        if (action !== 'rename' && action !== 'delete') return
        const workspaceId = String(workspaceRequest.workspaceId || '')
        if (!workspaceId) return
        if (typeof settleWorkspaceAction === 'function') {
          try {
            settleWorkspaceAction()
          } catch (error) {
            console.warn('[dsh-project-manager] settle workspace request failed:', error)
          }
        }
        const originKey = activeMenuCardRef.current
        activeMenuCardRef.current = null
        const project = projectEntries.find((entry) => !entry.synthetic && entry.id === workspaceId)
        if (!project) return
        const folderKey = groupKeyOf(project.path)
        let cardKey = originKey
        if (typeof cardKey !== 'string' || !cardKey.endsWith(`::${workspaceId}`)) {
          cardKey = `${folderKey}::${project.id}`
          setCollapsedGroups((previous) => {
            if (!previous.has(folderKey)) return previous
            const next = new Set(previous)
            next.delete(folderKey)
            return next
          })
        }
        setTab('projects')
        setDeletingId(null)
        setDeleteError('')
        setDeletingCardKey(null)
        setRenamingId(null)
        setRenamingCardKey(null)
        setRenameValue('')
        setRenameError('')
        if (action === 'rename') {
          setRenamingId(project.id)
          setRenamingCardKey(cardKey)
          setRenameValue(String(workspaceRequest.displayTitle || workspaceRequest.storedTitle || project.title))
        } else {
          setDeletingId(project.id)
          setDeletingCardKey(cardKey)
        }
      }, [workspaceRequest])

      const focusActionButton = (key) => {
        const element = actionButtonsRef.current.get(key)
        if (element && typeof element.focus === 'function') element.focus()
      }
      const registerActionButton = (key) => (element) => {
        if (element) actionButtonsRef.current.set(key, element)
        else actionButtonsRef.current.delete(key)
      }
      const clearInlineForms = () => {
        setRenamingId(null)
        setRenamingCardKey(null)
        setRenameValue('')
        setRenameError('')
        setDeletingId(null)
        setDeletingCardKey(null)
        setDeleteError('')
      }
      const openAddForm = () => {
        clearInlineForms()
        setAddError('')
        setAddOpen(true)
      }
      const closeAddForm = () => {
        if (addBusy) return
        pendingFocusRef.current = () => {
          if (plusButtonRef.current) plusButtonRef.current.focus()
        }
        setAddOpen(false)
        setAddPath('')
        setAddError('')
      }
      const chooseTab = (next) => {
        setTab(next)
        if (next === 'projects') clearInlineForms()
      }
      const setTagStateFor = (workspaceId, value) => {
        setTagStates((previous) => ({ ...previous, [workspaceId]: value }))
      }
      const selectProject = (project) => {
        pendingTabFocusRef.current = 'sessions'
        setSelectedId(project.id)
        setTab('sessions')
        clearInlineForms()
      }
      const generateTags = async () => {
        if (!selectedProject || selectedProject.synthetic) return
        const workspaceId = selectedProject.workspaceId
        if (tagStates[workspaceId] && tagStates[workspaceId].busy) return
        setTagStateFor(workspaceId, { busy: true, error: '' })
        try {
          const result = await requestTagScan(workspaceId)
          const tags = Array.isArray(result.tags)
            ? result.tags
              .filter((tag) => typeof tag === 'string' && tag.trim() !== '')
              .slice(0, 3)
            : []
          if (tags.length === 0) {
            setTagStateFor(workspaceId, { busy: false, error: t('tags.noLanguage') })
            return
          }
          const icon = typeof result.icon === 'string' ? result.icon.slice(0, 6) : ''
          setAppearances((previous) => ({
            ...previous,
            [workspaceId]: { tags, icon },
          }))
          setTagStateFor(workspaceId, { busy: false, error: '' })
        } catch (error) {
          console.warn('[dsh-project-manager] language tag scan failed:', error)
          setTagStateFor(workspaceId, { busy: false, error: describeTagError(error, t) })
        }
      }
      const onPlus = () => {
        if (tab === 'projects') {
          if (addOpen && !addBusy && !addPicking) closeAddForm()
          else if (!addBusy && !addPicking) openAddForm()
          return
        }
        if (selectedProject && !selectedProject.synthetic) {
          startSession(selectedProject.workspaceId)
          return
        }
        setTab('projects')
        openAddForm()
      }
      const onPlusLabel = () => (
        tab === 'sessions' && selectedProject && !selectedProject.synthetic
          ? t('session.new')
          : t('project.add')
      )
      const handleTabKeyDown = (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
        event.preventDefault()
        let next = tab === 'projects' ? 'sessions' : 'projects'
        if (event.key === 'Home') next = 'projects'
        if (event.key === 'End') next = 'sessions'
        setTab(next)
        const ref = next === 'projects' ? projectsTabRef : sessionsTabRef
        if (ref.current) ref.current.focus()
      }
      const toggleGroup = (key) => {
        setCollapsedGroups((previous) => {
          const next = new Set(previous)
          if (next.has(key)) next.delete(key)
          else next.add(key)
          return next
        })
      }
      const submitAdd = async (event) => {
        event.preventDefault()
        if (addBusy) return
        const path = addPath.trim()
        if (!path) return
        setAddBusy(true)
        setAddError('')
        try {
          await createWorkspace(path)
          setAddBusy(false)
          pendingFocusRef.current = () => {
            if (plusButtonRef.current) plusButtonRef.current.focus()
          }
          setAddOpen(false)
          setAddPath('')
        } catch (error) {
          console.warn('[dsh-project-manager] add project failed:', error)
          setAddBusy(false)
          setAddError(describeError(error, t))
          pendingFocusRef.current = () => {
            if (addInputRef.current) addInputRef.current.focus()
          }
        }
      }
      const chooseFolder = async () => {
        if (addPicking || addBusy) return
        setAddPicking(true)
        setAddError('')
        try {
          const picked = await pickDirectory()
          if (typeof picked === 'string' && picked !== '') setAddPath(picked)
        } catch (error) {
          console.warn('[dsh-project-manager] folder picker failed:', error)
          setAddError(t('error.pickerUnavailable'))
          pendingFocusRef.current = () => {
            if (addInputRef.current) addInputRef.current.focus()
          }
        } finally {
          setAddPicking(false)
        }
      }
      const beginRename = (project, cardKey) => {
        setDeletingId(null)
        setDeletingCardKey(null)
        setDeleteError('')
        setRenamingId(project.id)
        setRenamingCardKey(cardKey)
        setRenameValue(project.title)
        setRenameError('')
      }
      const cancelRename = () => {
        if (renameBusy) return
        const cardKey = renamingCardKey
        if (typeof cardKey === 'string') {
          pendingFocusRef.current = () => focusActionButton(`rename:${cardKey}`)
        }
        setRenamingId(null)
        setRenamingCardKey(null)
        setRenameValue('')
        setRenameError('')
      }
      const submitRename = async (event) => {
        event.preventDefault()
        if (renameBusy) return
        const title = renameValue.trim()
        if (!title) return
        const projectId = renamingId
        const cardKey = renamingCardKey
        setRenameBusy(true)
        setRenameError('')
        try {
          await renameWorkspace(projectId, title)
          setRenameBusy(false)
          if (typeof cardKey === 'string') {
            pendingFocusRef.current = () => focusActionButton(`rename:${cardKey}`)
          }
          setRenamingId(null)
          setRenamingCardKey(null)
          setRenameValue('')
        } catch (error) {
          console.warn('[dsh-project-manager] rename project failed:', error)
          setRenameBusy(false)
          setRenameError(describeError(error, t))
          pendingFocusRef.current = () => {
            if (renameInputRef.current) renameInputRef.current.focus()
          }
        }
      }
      const beginDelete = (project, cardKey) => {
        setRenamingId(null)
        setRenamingCardKey(null)
        setRenameValue('')
        setRenameError('')
        setDeletingId(project.id)
        setDeletingCardKey(cardKey)
        setDeleteError('')
      }
      const cancelDelete = () => {
        if (deleteBusy) return
        const cardKey = deletingCardKey
        if (typeof cardKey === 'string') {
          pendingFocusRef.current = () => focusActionButton(`delete:${cardKey}`)
        }
        setDeletingId(null)
        setDeletingCardKey(null)
        setDeleteError('')
      }
      const confirmDelete = async () => {
        if (deleteBusy) return
        const projectId = deletingId
        setDeleteBusy(true)
        setDeleteError('')
        try {
          await deleteWorkspace(projectId)
          setDeleteBusy(false)
          setDeletingId(null)
          setDeletingCardKey(null)
          if (projectId === selectedId) setSelectedId(null)
          pendingFocusRef.current = () => {
            if (projectsTabRef.current) projectsTabRef.current.focus()
          }
        } catch (error) {
          console.warn('[dsh-project-manager] delete project failed:', error)
          setDeleteBusy(false)
          setDeleteError(describeError(error, t))
          pendingFocusRef.current = () => {
            if (deleteConfirmButtonRef.current) deleteConfirmButtonRef.current.focus()
          }
        }
      }

      const liveCountOf = (project) => {
        let count = 0
        for (const id of project.sessionIds) {
          const status = statusesMap.get(id)
          const summary = byId[id]
          const running = status && status.running !== undefined
            ? status.running === true
            : !!(summary && summary.running === true)
          const pending = pendingKindOf(status && status.pendingInteraction) !== undefined
          if (running || pending) count += 1
        }
        return count
      }

      const renderRail = () => h(
        React.Fragment,
        null,
        h('style', null, STYLES),
        h(
          'div',
          { className: 'pm-root pm-rail' },
          h(
            'button',
            {
              type: 'button',
              className: 'pm-rail-btn',
              title: t('tab.projects'),
              'aria-label': t('tab.projects'),
              'aria-current': tab === 'projects' ? 'true' : undefined,
              onClick: () => {
                pendingTabFocusRef.current = 'projects'
                setTab('projects')
                expandSidebar()
              },
            },
            h(IconGrid, { size: 18 }),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'pm-rail-btn',
              title: t('tab.sessions'),
              'aria-label': t('tab.sessions'),
              'aria-current': tab === 'sessions' ? 'true' : undefined,
              onClick: () => {
                pendingTabFocusRef.current = 'sessions'
                setTab('sessions')
                expandSidebar()
              },
            },
            h(IconChat, { size: 18 }),
          ),
        ),
      )

      if (!wide) return renderRail()

      const renderTabButton = (kind, label, ref) => h(
        'button',
        {
          ref,
          type: 'button',
          role: 'tab',
          id: `${baseId}-tab-${kind}`,
          'aria-selected': tab === kind,
          'aria-controls': tab === kind ? `${baseId}-panel-${kind}` : undefined,
          tabIndex: tab === kind ? 0 : -1,
          className: 'pm-tab',
          onClick: () => chooseTab(kind),
        },
        label,
      )

      const renderAddForm = () => h(
        'form',
        {
          className: 'pm-add-form',
          onSubmit: submitAdd,
          onKeyDown: (event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            event.stopPropagation()
            if (!addBusy) closeAddForm()
          },
        },
        h('p', { className: 'pm-add-title' }, t('add.title')),
        h('label', { htmlFor: `${baseId}-add-path`, className: 'pm-form-label' }, t('add.pathLabel')),
        h('input', {
          id: `${baseId}-add-path`,
          ref: addInputRef,
          className: 'pm-input',
          type: 'text',
          value: addPath,
          placeholder: t('add.pathPlaceholder'),
          autoFocus: true,
          spellCheck: false,
          autoComplete: 'off',
          disabled: addBusy,
          onChange: (event) => setAddPath(event.target.value),
        }),
        h(
          'div',
          { className: 'pm-form-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'pm-btn',
              disabled: addBusy || addPicking,
              onClick: chooseFolder,
            },
            addPicking ? t('common.loading') : t('add.pick'),
          ),
          h('span', { className: 'pm-spacer' }),
          h(
            'button',
            {
              type: 'button',
              className: 'pm-btn',
              disabled: addBusy,
              onClick: closeAddForm,
            },
            t('common.cancel'),
          ),
          h(
            'button',
            {
              type: 'submit',
              className: 'pm-btn pm-btn-primary',
              disabled: addBusy || addPicking || addPath.trim() === '',
            },
            addBusy ? t('add.busy') : t('add.confirm'),
          ),
        ),
        addError ? h('p', { className: 'pm-error', role: 'alert' }, addError) : null,
      )

      const renderRenameForm = (project) => h(
        'form',
        {
          className: 'pm-card-form',
          onSubmit: submitRename,
          onKeyDown: (event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            event.stopPropagation()
            if (!renameBusy) cancelRename()
          },
        },
        h('input', {
          ref: renameInputRef,
          className: 'pm-input',
          type: 'text',
          value: renameValue,
          'aria-label': t('rename.label'),
          autoFocus: true,
          spellCheck: false,
          autoComplete: 'off',
          disabled: renameBusy,
          onChange: (event) => setRenameValue(event.target.value),
        }),
        h(
          'div',
          { className: 'pm-form-actions' },
          h('span', { className: 'pm-spacer' }),
          h(
            'button',
            {
              type: 'button',
              className: 'pm-btn',
              disabled: renameBusy,
              onClick: cancelRename,
            },
            t('common.cancel'),
          ),
          h(
            'button',
            {
              type: 'submit',
              className: 'pm-btn pm-btn-primary',
              disabled: renameBusy || renameValue.trim() === '',
            },
            renameBusy ? t('common.saving') : t('common.save'),
          ),
        ),
        renameError ? h('p', { className: 'pm-error', role: 'alert' }, renameError) : null,
      )

      const renderDeleteConfirm = (project) => h(
        'div',
        {
          className: 'pm-card-form',
          role: 'group',
          'aria-label': t('delete.title'),
          onKeyDown: (event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            event.stopPropagation()
            if (!deleteBusy) cancelDelete()
          },
        },
        h('p', { className: 'pm-confirm-text', role: 'alert' }, t('delete.confirm', { title: project.title })),
        h(
          'div',
          { className: 'pm-form-actions' },
          h('span', { className: 'pm-spacer' }),
          h(
            'button',
            {
              type: 'button',
              className: 'pm-btn',
              disabled: deleteBusy,
              onClick: cancelDelete,
              autoFocus: true,
            },
            t('common.cancel'),
          ),
          h(
            'button',
            {
              ref: deleteConfirmButtonRef,
              type: 'button',
              className: 'pm-btn pm-btn-danger',
              disabled: deleteBusy,
              onClick: confirmDelete,
            },
            deleteBusy ? t('common.deleting') : t('common.delete'),
          ),
        ),
        deleteError ? h('p', { className: 'pm-error', role: 'alert' }, deleteError) : null,
      )

      const renderProjectCard = (project, cardKey) => {
        const isSelected = selectedProject !== null && project.id === selectedProject.id
        const liveCount = liveCountOf(project)
        const countLabel = project.sessionIds.length === 1
          ? t('project.sessionCountOne')
          : t('project.sessionCount', { count: project.sessionIds.length })
        const appearance = project.synthetic ? null : appearances[project.id] || null
        const appearanceTags = appearance && Array.isArray(appearance.tags) ? appearance.tags : []
        const appearanceIcon = appearance && typeof appearance.icon === 'string' ? appearance.icon : ''
        const menuTarget = project.synthetic
          ? undefined
          : {
              kind: 'workspace',
              value: {
                workspaceId: project.workspaceId,
                path: project.path,
                displayTitle: project.title,
              },
            }
        const baseTrigger = getTriggerProps(menuTarget)
        const menuTrigger = menuTarget === undefined
          ? baseTrigger
          : {
              ...baseTrigger,
              onContextMenu: (event) => {
                activeMenuCardRef.current = cardKey
                baseTrigger.onContextMenu(event)
              },
              onKeyDown: (event) => {
                activeMenuCardRef.current = cardKey
                baseTrigger.onKeyDown(event)
              },
            }
        return h(
          'div',
          {
            key: project.id,
            className: `pm-card${isSelected ? ' pm-card-selected' : ''}`,
          },
          h(
            'div',
            { className: 'pm-card-row' },
            h(
              'button',
              {
                type: 'button',
                className: 'pm-card-main',
                title: t('project.open', { title: project.title }),
                onClick: () => selectProject(project),
                ...menuTrigger,
              },
              h(
                'span',
                {
                  className: 'pm-card-icon',
                  'data-synthetic': project.synthetic ? 'true' : undefined,
                  'aria-hidden': true,
                },
                project.synthetic
                  ? h(IconChat, { size: 16 })
                  : appearanceIcon !== ''
                    ? h('span', { className: 'pm-lang-badge' }, appearanceIcon)
                    : h(IconFolder, { size: 16 }),
              ),
              h(
                'span',
                { className: 'pm-card-text' },
                h(
                  'span',
                  { className: 'pm-card-title-row' },
                  h('span', { className: 'pm-card-title' }, project.title),
                  isSelected
                    ? h('span', { className: 'pm-current-pill' }, t('project.current'))
                    : null,
                ),
                project.path
                  ? h('span', { className: 'pm-card-path', title: project.path }, project.path)
                  : null,
                h(
                  'span',
                  { className: 'pm-card-meta' },
                  appearanceTags.length > 0
                    ? h(
                      'span',
                      { className: 'pm-tag-row' },
                      appearanceTags.map((tag, index) => h(
                        'span',
                        {
                          key: `${tag}:${index}`,
                          className: 'pm-tag-chip',
                          title: tag,
                        },
                        tag,
                      )),
                    )
                    : null,
                  h('span', null, countLabel),
                  liveCount > 0
                    ? h(
                      'span',
                      { className: 'pm-live' },
                      h('span', { className: 'pm-live-dot', 'aria-hidden': true }),
                      t('project.live', { count: liveCount }),
                    )
                    : null,
                ),
              ),
            ),
            project.synthetic
              ? null
              : h(
                'div',
                { className: 'pm-card-actions' },
                h(
                  'button',
                  {
                    ref: registerActionButton(`rename:${cardKey}`),
                    type: 'button',
                    className: 'pm-card-action',
                    title: t('project.rename', { title: project.title }),
                    'aria-label': t('project.rename', { title: project.title }),
                    onClick: () => beginRename(project, cardKey),
                  },
                  h(IconPencil, { size: 14 }),
                ),
                h(
                  'button',
                  {
                    ref: registerActionButton(`delete:${cardKey}`),
                    type: 'button',
                    className: 'pm-card-action',
                    title: t('project.delete', { title: project.title }),
                    'aria-label': t('project.delete', { title: project.title }),
                    onClick: () => beginDelete(project, cardKey),
                  },
                  h(IconTrash, { size: 14 }),
                ),
              ),
          ),
          renamingId === project.id && renamingCardKey === cardKey ? renderRenameForm(project) : null,
          deletingId === project.id && deletingCardKey === cardKey ? renderDeleteConfirm(project) : null,
        )
      }

      const renderEmpty = ({ icon, title, hint, actionLabel, onAction }) => h(
        'div',
        { className: 'pm-empty' },
        h('span', { className: 'pm-empty-icon', 'aria-hidden': true }, icon),
        h('span', { className: 'pm-empty-title' }, title),
        hint ? h('span', { className: 'pm-empty-hint' }, hint) : null,
        actionLabel && onAction
          ? h('button', { type: 'button', className: 'pm-btn', onClick: onAction }, actionLabel)
          : null,
      )

      const workspaceErrorBanner = wsStreamState === 'error'
        ? h(
          'p',
          { className: 'pm-error-banner', role: 'alert' },
          items.length > 0 ? t('error.staleProjects') : t('error.loadProjects'),
        )
        : null

      const renderProjectsPanel = () => {
        let content = null
        if (projectEntries.length > 0) {
          content = groups.map((group) => {
            const collapsed = collapsedGroups.has(group.key)
            return h(
              'div',
              { key: group.key, className: `pm-group${group.pinned ? ' pm-group-pinned' : ''}` },
              h(
                'div',
                { className: 'pm-group-head' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'pm-group-toggle',
                    'aria-expanded': !collapsed,
                    title: group.fullPath || undefined,
                    onClick: () => toggleGroup(group.key),
                  },
                  h(
                    'span',
                    { className: 'pm-chevron', 'data-open': String(!collapsed), 'aria-hidden': true },
                    h(IconChevron, { size: 12 }),
                  ),
                  h('span', { className: 'pm-group-label' }, group.label),
                  h('span', { className: 'pm-group-count' }, String(group.projects.length)),
                ),
              ),
              collapsed
                ? null
                : h(
                  'div',
                  { className: 'pm-group-cards' },
                  group.projects.map((project) => renderProjectCard(project, `${group.key}::${project.id}`)),
                ),
            )
          })
        } else if (wsStreamState === 'error') {
          content = null
        } else if (phase === 'pending') {
          content = h('div', { className: 'pm-empty' }, h('span', null, t('common.loading')))
        } else if (!addOpen) {
          content = renderEmpty({
            icon: h(IconFolder, { size: 24 }),
            title: t('empty.projects.title'),
            hint: t('empty.projects.hint'),
            actionLabel: t('empty.projects.action'),
            onAction: openAddForm,
          })
        }
        return h(
          'div',
          { className: 'pm-scroll', ref: bindScrollerRef },
          workspaceErrorBanner,
          addOpen ? renderAddForm() : null,
          content,
        )
      }

      const renderSessionRow = (id) => {
        const summary = byId[id]
        if (!summary) return null
        const status = statusesMap.get(id)
        const info = statusInfoOf(summary, status, t)
        const title = titleOfSession(summary, t)
        const isCurrent = currentId === id
        const fullDate = summary.updatedAt
          ? new Date(summary.updatedAt).toLocaleString(activeLocale || undefined)
          : ''
        const relative = formatRelative(summary.updatedAt, now, t, activeLocale)
        const trailing = info.compact || relative
        const rowTitle = [title, info.label, fullDate].filter(Boolean).join(' · ')
        const menuTitle = typeof summary.title === 'string' ? summary.title.trim() : ''
        const menuTarget = summary.blank === true
          ? undefined
          : {
              kind: 'session',
              value: {
                sessionId: id,
                displayTitle: menuTitle,
              },
            }
        const menuTrigger = getTriggerProps(menuTarget)
        return h(
          'button',
          {
            key: id,
            type: 'button',
            className: `pm-session-row${isCurrent ? ' pm-session-row-current' : ''}`,
            title: rowTitle,
            'aria-current': isCurrent ? 'true' : undefined,
            onClick: () => openSession(id),
            ...menuTrigger,
          },
          h(
            'span',
            { className: 'pm-session-leading', 'aria-hidden': true },
            info.state === 'idle'
              ? null
              : h('span', { className: 'pm-dot', 'data-state': info.state }),
          ),
          h('span', { className: 'pm-session-title' }, title),
          h('span', { className: 'pm-sr-only' }, info.label),
          h(
            'span',
            { className: `pm-session-tail${info.compact ? ' pm-session-tail-warning' : ''}` },
            trailing,
          ),
        )
      }

      const renderSessionsPanel = () => {
        if (!selectedProject) {
          let content = null
          if (wsStreamState !== 'error' && phase === 'pending') {
            content = h('div', { className: 'pm-empty' }, h('span', null, t('common.loading')))
          } else if (wsStreamState !== 'error') {
            content = renderEmpty({
              icon: h(IconChat, { size: 24 }),
              title: t('empty.sessions.noProjectTitle'),
              hint: t('empty.sessions.noProjectHint'),
              actionLabel: t('empty.sessions.noProjectAction'),
              onAction: () => { setTab('projects'); openAddForm() },
            })
          }
          return h(
            'div',
            { className: 'pm-scroll', ref: bindScrollerRef },
            workspaceErrorBanner,
            content,
          )
        }
        const project = selectedProject
        const projectAppearance = project.synthetic ? null : appearances[project.id] || null
        const projectTags = projectAppearance && Array.isArray(projectAppearance.tags)
          ? projectAppearance.tags
          : []
        const projectIcon = projectAppearance && typeof projectAppearance.icon === 'string'
          ? projectAppearance.icon
          : ''
        const emptyContent = sessionsPhase === 'pending'
          ? h('div', { className: 'pm-empty' }, h('span', null, t('common.loading')))
          : renderEmpty({
            icon: h(IconChat, { size: 24 }),
            title: t('empty.sessions.title'),
            hint: t('empty.sessions.hint'),
            actionLabel: project.synthetic ? null : t('session.new'),
            onAction: project.synthetic
              ? null
              : () => startSession(project.workspaceId),
          })
        return h(
          React.Fragment,
          null,
          h(
            'div',
            { className: 'pm-session-head' },
            h(
              'div',
              { className: 'pm-session-project' },
              h(
                'div',
                { className: 'pm-session-title-row' },
                projectIcon !== ''
                  ? h(
                    'span',
                    {
                      className: 'pm-session-lang',
                      title: projectTags[0] || undefined,
                    },
                    projectIcon,
                  )
                  : null,
                h('div', { className: 'pm-session-project-title', title: project.title }, project.title),
              ),
              project.path
                ? h('div', { className: 'pm-session-path', title: project.path }, project.path)
                : null,
              projectTags.length > 0
                ? h(
                  'div',
                  { className: 'pm-tag-row pm-session-tags' },
                  projectTags.map((tag, index) => h(
                    'span',
                    {
                      key: `${tag}:${index}`,
                      className: 'pm-tag-chip',
                      title: tag,
                    },
                    tag,
                  )),
                )
                : null,
            ),
          ),
          currentProject !== null && currentProject.id !== project.id
            ? h(
              'div',
              { className: 'pm-current-bar' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'pm-btn pm-btn-primary',
                  onClick: () => {
                    pendingFocusRef.current = () => {
                      if (sessionsTabRef.current) sessionsTabRef.current.focus()
                    }
                    setSelectedId(currentProject.id)
                  },
                },
                t('session.switchCurrent'),
              ),
            )
            : null,
          h(
            'div',
            { className: 'pm-scroll', ref: bindScrollerRef },
            workspaceErrorBanner,
            project.archivedCount > 0
              ? h(
                'p',
                { className: 'pm-hidden-note' },
                t('session.hiddenArchived', { count: project.archivedCount }),
              )
              : null,
            orderedSessionIds.length > 0
              ? h(
                'div',
                { className: 'pm-session-list' },
                orderedSessionIds.map(renderSessionRow),
              )
              : emptyContent,
          ),
        )
      }

      const plusLabel = onPlusLabel()
      const tagLabel = selectedTagBusy && selectedProject
        ? t('tags.generatingNamed', { title: selectedProject.title })
        : t('tags.generate')

      return h(
        React.Fragment,
        null,
        h('style', null, STYLES),
        h(
          'div',
          { className: 'pm-root' },
          h(
            'div',
            { className: 'pm-toolbar' },
            h(
              'div',
              {
                className: 'pm-tabs',
                role: 'tablist',
                'aria-label': t('tabs.label'),
                onKeyDown: handleTabKeyDown,
              },
              renderTabButton('projects', t('tab.projects'), projectsTabRef),
              renderTabButton('sessions', t('tab.sessions'), sessionsTabRef),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'pm-icon-btn',
                title: tagLabel,
                'aria-label': tagLabel,
                'aria-busy': selectedTagBusy ? 'true' : undefined,
                disabled: selectedTagBusy || !selectedProject || selectedProject.synthetic,
                onClick: generateTags,
              },
              selectedTagBusy
                ? h('span', { className: 'pm-spinner', 'aria-hidden': true })
                : h(IconTag, { size: 16 }),
            ),
            h(
              'button',
              {
                ref: plusButtonRef,
                type: 'button',
                className: 'pm-icon-btn',
                title: plusLabel,
                'aria-label': plusLabel,
                disabled: addBusy || addPicking,
                onClick: onPlus,
              },
              h(IconPlus, { size: 16 }),
            ),
          ),
          selectedTagError
            ? h(
              'div',
              { className: 'pm-tag-notice' },
              h('p', { className: 'pm-error-banner', role: 'alert' }, selectedTagError),
            )
            : null,
          h(
            'div',
            {
              className: 'pm-panel',
              role: 'tabpanel',
              id: `${baseId}-panel-${tab}`,
              'aria-labelledby': `${baseId}-tab-${tab}`,
            },
            tab === 'projects' ? renderProjectsPanel() : renderSessionsPanel(),
          ),
        ),
      )
    }

    function apply(ctx) {
      ctx.effect(
        () => ctx.locale.register(NS, { en: EN, zh: ZH }),
        'project-manager: dictionaries',
      )
      // The shipped browser owns the dialogs for its workspace Rename/Delete
      // menu actions, but that browser is shadowed below. Read its private
      // request channel so those two official actions reach our inline forms.
      // Verified against DSH 0.3.0-rc.2; if a later host renames this face,
      // only those two menu entries stop working (the card buttons remain).
      const shippedFaceCache = new WeakMap()
      const shippedFaceOf = () => {
        try {
          if (!ctx.slots || typeof ctx.slots.entries !== 'function') return null
          const entries = ctx.slots.entries('sidebar.workspaces')
          for (const entry of entries || []) {
            if (!entry || entry.component === ProjectManagerSidebar) continue
            if (typeof entry.inject !== 'function') continue
            const cached = shippedFaceCache.get(entry)
            if (cached) return cached
            const face = entry.inject()
            if (face && face.hooks && face.hooks.workspaceActionRequest) {
              shippedFaceCache.set(entry, face)
              return face
            }
          }
        } catch (error) {
          console.warn('[dsh-project-manager] shipped workspace browser face unavailable:', error)
        }
        return null
      }
      const injected = () => ({
        openSession: (sessionId) => ctx.uiWorkspace.openSession(sessionId),
        startSession: (workspaceId) => ctx.uiWorkspace.startSession(workspaceId),
        createWorkspace: (path) => ctx.workspaces.create({ path }),
        renameWorkspace: (workspaceId, title) => ctx.workspaces.rename(workspaceId, title),
        deleteWorkspace: (workspaceId) => ctx.workspaces.delete(workspaceId),
        pickDirectory: () => ctx.uiWorkspace.pickDirectory(),
        getLocale: () => ctx.locale.getLocale().active,
        shippedBrowserFace: shippedFaceOf,
      })
      ctx.slots.inject('sidebar.workspaces', () => ctx.slots.register(
        {
          name: 'sidebar.workspaces',
          priority: -1,
          locale: NS,
          inject: injected,
        },
        ProjectManagerSidebar,
      ))
    }

    return {
      name: 'dsh-project-manager',
      inject: ['slots', 'locale', 'uiWorkspace', 'workspaces', 'contextMenus'],
      apply,
    }
  },
})

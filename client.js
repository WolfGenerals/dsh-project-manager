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
    const ALL_GROUP = '__all_group__'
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
      'group.all': 'All projects',
      'grouping.folder': 'By parent folder',
      'grouping.recentAll': 'Recent and all projects',
      'grouping.switch': 'Grouping: {mode} (click to switch)',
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
      'group.all': '全部项目',
      'grouping.folder': '按上级文件夹',
      'grouping.recentAll': '最近项目与全部项目',
      'grouping.switch': '分组方式：{mode}（点击切换）',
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

    const FILE_ICON_STYLES = "@font-face{font-family:pm-fa;font-weight:400;font-style:normal;src:url(plugins/dsh-project-manager/assets/fonts/fontawesome.woff2) format(\"woff2\")}@font-face{font-family:pm-mfizz;font-weight:400;font-style:normal;src:url(plugins/dsh-project-manager/assets/fonts/mfixx.woff2) format(\"woff2\")}@font-face{font-family:pm-devicons;font-weight:400;font-style:normal;src:url(plugins/dsh-project-manager/assets/fonts/devopicons.woff2) format(\"woff2\")}@font-face{font-family:pm-file-icons;font-weight:400;font-style:normal;src:url(plugins/dsh-project-manager/assets/fonts/file-icons.woff2) format(\"woff2\")}@font-face{font-family:pm-octicons;font-weight:400;font-style:normal;src:url(plugins/dsh-project-manager/assets/fonts/octicons.woff2) format(\"woff2\")}.pm-root .icon:before{font-weight:400;font-style:normal;text-align:center;width:16px;line-height:1;position:relative;display:inline-block;-webkit-font-smoothing:antialiased}.pm-root .thicken{-webkit-font-smoothing:subpixel-antialiased}.pm-root .sharpen{text-shadow:0 0 0}.pm-root .octicons{font-family:pm-octicons;font-size:16px;top:1px}.pm-root .binary-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f094\"}.pm-root .book-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f007\"}.pm-root .checklist-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f076\";font-size:17px;left:1px}.pm-root .code-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f05f\"}.pm-root .database-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f096\"}.pm-root .gear-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f02f\"}.pm-root .git-commit-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f01f\"}.pm-root .git-merge-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f023\"}.pm-root .github-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f00a\"}.pm-root .graph-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f043\"}.pm-root .image-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f012\"}.pm-root .key-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f049\"}.pm-root .link-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f0b0\"}.pm-root .markdown-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f0c9\"}.pm-root .package-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f0c4\"}.pm-root .ruby-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f047\"}.pm-root .secret-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f08c\"}.pm-root .squirrel-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f0b2\";font-size:15px}.pm-root .text-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f011\"}.pm-root .zip-icon:before{font-family:pm-octicons;font-size:16px;top:1px;content:\"\\f013\"}.pm-root .fa{font-family:pm-fa;font-size:13px}.pm-root .anchor-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f13d\";font-size:16px;top:1px}.pm-root .android-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f17b\";font-size:16px;top:1px}.pm-root .at-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f1fa\";font-size:15px;top:1px}.pm-root .audio-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f028\";font-size:15px;top:1px}.pm-root .backup-icon:before{font-family:pm-fa;content:\"\\f1da\";font-size:13px;top:1px}.pm-root .book-alt-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f02d\";font-size:16px;top:2px}.pm-root .bullhorn-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f0a1\";font-size:16px;top:2px}.pm-root .calc-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f1ec\";font-size:14px}.pm-root .coffee-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f0f4\";font-size:14px;top:1px}.pm-root .css3-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f13c\";top:0}.pm-root .circle-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f111\";font-size:16px;top:1px}.pm-root .download-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f019\";font-size:16px;top:2px}.pm-root .earth-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f0ac\";font-size:15px}.pm-root .filter-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f0b0\";font-size:16px}.pm-root .gears-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f085\";font-size:15px}.pm-root .html5-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f13b\";font-size:15px;top:1px}.pm-root .lock-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f023\";font-size:17px;top:2px}.pm-root .mobile-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f10b\";font-size:20px;top:2px}.pm-root .moon-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f186\";font-size:16px;top:1px}.pm-root .music-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f001\";font-size:15px}.pm-root .print-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f02f\";font-size:15px;top:2px}.pm-root .question-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f059\";font-size:16px;top:1px}.pm-root .recycle-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f1b8\";font-size:15px;top:2px}.pm-root .rss-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f143\";font-size:16px;top:2px}.pm-root .scales-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f24e\";font-size:15px;top:1px}.pm-root .tree-view .scales-icon:before{left:-1px}.pm-root .smarty-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f0eb\";font-size:15px}.pm-root .sourcemap-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f279\";font-size:14px}.pm-root .sun-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f185\";font-size:14px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .toc-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f03a\";font-size:15px;top:2px}.pm-root .wechat-icon:before{font-family:pm-fa;font-size:13px;content:\"\\f1d7\";font-size:16px;top:2px}.pm-root .mf{font-family:pm-mfizz;font-size:14px}.pm-root .apache-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f102\";top:3px;font-size:15px}.pm-root .archlinux-icon:before{font-family:pm-mfizz;font-size:14px;content:\"A\";top:1px;font-size:15px}.pm-root .c-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f106\";top:1px;font-size:13px}.pm-root .cpp-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f10b\";top:1px}.pm-root .csharp-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f10c\";top:1px}.pm-root .debian-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f111\";top:1px}.pm-root .elixir-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f113\";top:1px}.pm-root .gnome-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f119\";top:1px}.pm-root .haskell-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f121\";top:2px;font-size:16px}.pm-root .java-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f126\";top:2px;font-size:16px}.pm-root .js-icon:before{font-family:pm-mfizz;content:\"\\f129\";top:1px;font-size:14px}.pm-root .msql-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f136\";top:2px;font-size:15px;text-shadow:0 0 0}.pm-root .objc-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f13e\";top:2px;font-size:16px}.pm-root .osx-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f141\";top:1px}.pm-root .pgsql-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f14a\";top:2px;font-size:16px}.pm-root .python-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f14c\";top:1px}.pm-root .red-hat-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f14e\";top:2px}.pm-root .scala-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f154\";top:1px}.pm-root .sql-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f10e\";top:1px}.pm-root .svg-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f15c\";top:1px}.pm-root .x11-icon:before{font-family:pm-mfizz;font-size:14px;content:\"\\f16e\";top:1px;font-size:13px}.pm-root .devicons{font-family:pm-devicons;font-size:16px;top:3px}.pm-root .angular-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e653\"}.pm-root .appcelerator-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e6ab\"}.pm-root .appstore-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e613\"}.pm-root .asp-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e67f\"}.pm-root .atom-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e664\";-webkit-font-smoothing:subpixel-antialiased}.pm-root .backbone-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e652\"}.pm-root .bitbucket-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e603\"}.pm-root .bootstrap-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e647\";font-size:15px;top:2px}.pm-root .bower-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e64d\";text-shadow:0 0 0}.pm-root .chrome-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e643\"}.pm-root .clojure-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e668\";-webkit-font-smoothing:subpixel-antialiased}.pm-root .compass-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e661\";font-size:14px;top:2px}.pm-root .dart-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e698\";font-size:15px;top:2px}.pm-root .dlang-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e6af\"}.pm-root .dojo-icon:before{font-family:pm-devicons;top:3px;content:\"\\e61c\";font-size:16px;top:4px;transform:scale(1.2);-webkit-font-smoothing:subpixel-antialiased}.pm-root .dropbox-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e607\"}.pm-root .eclipse-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e69e\"}.pm-root .erlang-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e6b1\"}.pm-root .extjs-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e68e\"}.pm-root .firefox-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e645\"}.pm-root .fsharp-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e6a7\";left:1px;top:2px}.pm-root .git-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e602\";font-size:15px;top:2px}.pm-root .heroku-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e67b\"}.pm-root .jekyll-icon:before{font-family:pm-devicons;top:3px;content:\"\\e60d\";font-size:16px;text-shadow:0 0 0}.pm-root .jquery-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e650\";font-size:15px;top:2px}.pm-root .jqueryui-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e654\";font-size:15px;top:2px}.pm-root .laravel-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e63f\";-webkit-font-smoothing:subpixel-antialiased}.pm-root .materialize-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e6b6\";transform:scale(1.2);-webkit-font-smoothing:subpixel-antialiased}.pm-root .modernizr-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e620\"}.pm-root .mootools-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e68f\";text-shadow:0 0 0}.pm-root .node-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e618\"}.pm-root .perl-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e669\";font-size:15px;top:2px}.pm-root .prolog-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e6a1\"}.pm-root .rails-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e63b\"}.pm-root .raphael-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e65f\";font-size:15px}.pm-root .requirejs-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e670\"}.pm-root .rust-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e6a8\"}.pm-root .safari-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e648\"}.pm-root .sass-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e64b\"}.pm-root .sencha-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e68c\"}.pm-root .snapsvg-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e65e\"}.pm-root .swift-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e655\";left:-1px}.pm-root .travis-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e67e\";font-size:15px;top:2px}.pm-root .typo3-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e672\"}.pm-root .uikit-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e673\";font-size:15px;top:2px}.pm-root .unity3d-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e621\"}.pm-root .vim-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e6c5\"}.pm-root .vs-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e60c\";font-size:14px;top:2px}.pm-root .windows-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e60f\";font-size:14px;top:2px}.pm-root .yeoman-icon:before{font-family:pm-devicons;font-size:16px;top:3px;content:\"\\e67a\"}.pm-root .fi{font-family:pm-file-icons;font-size:15px}.pm-root .test-file{top:3px;font-size:17px}.pm-root ._1c-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\a5ea\";top:3px;font-size:16px}.pm-root ._1c-alt-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea28\";top:3px;font-size:16px}.pm-root ._4d-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb73\";top:2px}.pm-root .a-plus-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb79\";top:2px}.pm-root .abap-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e92b\";top:2px}.pm-root .abif-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea4e\";top:3px;font-size:16px}.pm-root .access-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9ea\";top:2px}.pm-root .acre-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\237a\";top:3px;font-size:16px}.pm-root .ada-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e90b\";top:3px;font-size:17px}.pm-root .ae-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9f3\";top:2px}.pm-root .affectscript-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb2c\";top:3px;font-size:16px}.pm-root .affinity-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eabb\";top:2px}.pm-root .agda-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1315a\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .ahk-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e932\";top:2px}.pm-root .ai-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e6b4\";top:2px}.pm-root .alacritty-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb27\";top:3px;font-size:16px}.pm-root .alacritty-alt-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb28\";top:2px;font-size:16px}.pm-root .alex-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\29cb\";top:4px;font-size:16px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .alloy-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e935\";top:2px}.pm-root .alpine-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9ff\";top:2px;font-size:16px}.pm-root .ampl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e94e\";top:3px;font-size:16px;left:1px}.pm-root .amusewiki-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb32\";top:3px;font-size:17px}.pm-root .amx-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e99b\";top:3px;font-size:16px}.pm-root .analytica-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb7d\";top:2px}.pm-root .angelscript-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea5b\";top:4px;font-size:18px;left:-2px;transform:scale(1.3);text-shadow:0 0 0}.pm-root .animate-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb41\";top:2px}.pm-root .animestudio-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaed\";top:2px}.pm-root .ansible-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\24b6\";top:2px}.pm-root .ant-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e93e\";top:4px;font-size:18px;transform:scale(1.1)}.pm-root .antlr-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e92c\";top:3px}.pm-root .antwar-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2591\";top:3px;font-size:16px}.pm-root .anyscript-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eacf\";top:4px;font-size:17px}.pm-root .api-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e92d\";top:2px}.pm-root .apiextractor-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb99\";top:2px;font-size:16px}.pm-root .apl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\234b\";top:2px}.pm-root .apple-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e925\";top:1px}.pm-root .appveyor-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e923\";top:2px}.pm-root .arc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e92f\";top:2px}.pm-root .arduino-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e930\";top:3px;font-size:16px}.pm-root .arttext-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\24d0\";top:2px}.pm-root .as-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e92e\";top:1px;font-size:14px}.pm-root .asciidoc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e918\";top:1px;font-size:14px}.pm-root .asciidoctor-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eac7\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .asm-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb4f\";top:2px;font-size:17px;left:-1px;transform:scale(1.1)}.pm-root .asm-agc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb53\";top:2px;font-size:17px;left:-1px;transform:scale(1.1)}.pm-root .asm-arm-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb51\";top:2px;font-size:17px;left:-1px;transform:scale(1.1)}.pm-root .asm-avr-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb6c\";top:2px;font-size:17px;left:-1px;transform:scale(1.1)}.pm-root .asm-hitachi-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb60\";top:2px;font-size:17px;left:-1px;transform:scale(1.1)}.pm-root .asm-intel-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb4e\";top:2px;font-size:17px;left:-1px;transform:scale(1.1)}.pm-root .asm-m68k-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb4d\";top:2px;font-size:17px;left:-1px;transform:scale(1.1)}.pm-root .asm-vax-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb48\";top:2px;font-size:17px;left:-1px;transform:scale(1.1)}.pm-root .asm-zilog-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb47\";top:2px;font-size:17px;left:-1px;transform:scale(1.1)}.pm-root .asymptote-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eae5\";top:3px;font-size:16px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .atoum-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2649\";top:2px;font-size:16px}.pm-root .ats-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e934\";top:2px}.pm-root .audacity-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9f9\";top:2px}.pm-root .augeas-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e931\";top:2px}.pm-root .aurelia-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea48\";top:2px}.pm-root .autoit-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e933\";top:2px;font-size:16px}.pm-root .azurepipelines-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f680\";top:2px}.pm-root .avro-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaa3\";top:4px;font-size:16px;left:1px;transform:scale(1.2)}.pm-root .babel-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e91f\";top:2px;left:1px}.pm-root .ballerina-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eac8\";top:2px;font-size:16px}.pm-root .bazaar-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eacd\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .bazel-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ead2\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .behat-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea89\";top:2px}.pm-root .bem-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea59\";top:2px}.pm-root .bibtex-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e601\";top:2px;font-size:16px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .biml-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb29\";top:2px}.pm-root .bintray-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea6e\";top:2px}.pm-root .bison-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f402\";top:3px;font-size:16px}.pm-root .bithound-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea2a\";top:2px}.pm-root .blender-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9fa\";top:2px}.pm-root .bluespec-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e93c\";top:1px;font-size:13px;left:1px}.pm-root .bnf-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2a74\";top:4px;font-size:16px}.pm-root .boo-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e939\";top:2px}.pm-root .boot-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f103\";top:2px;font-size:16px}.pm-root .bosque-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb96\";top:2px}.pm-root .brain-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e93a\";top:2px}.pm-root .brakeman-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9d6\";top:2px}.pm-root .brew-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f37a\";top:3px;font-size:17px}.pm-root .bro-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e93b\";top:3px;font-size:16px}.pm-root .broccoli-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e922\";top:1px;font-size:14px}.pm-root .brotli-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaa2\";top:2px}.pm-root .browserslist-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea80\";top:2px}.pm-root .browsersync-icon:before{font-family:pm-file-icons;font-size:15px;content:\"b\";top:2px}.pm-root .brunch-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea47\";top:3px;font-size:17px;left:-1px}.pm-root .buck-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea46\";top:2px}.pm-root .bundler-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea45\";top:2px;font-size:16px}.pm-root .byond-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e962\";top:2px}.pm-root .cabal-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9c2\";top:2px}.pm-root .caddy-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f512\";top:2px}.pm-root .caffe-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea9a\";top:3px;font-size:17px}.pm-root .caffe2-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eab6\";top:2px}.pm-root .cake-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9e3\";top:2px}.pm-root .cakefile-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e924\";top:2px}.pm-root .cakephp-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea43\";top:2px}.pm-root .carthage-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea98\";top:2px}.pm-root .cc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9d5\";top:2px;font-size:16px}.pm-root .cdf-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb46\";top:2px;font-size:16px}.pm-root .ceylon-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e94f\";top:2px}.pm-root .cf-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e929\";top:2px}.pm-root .chai-icon:before{font-family:pm-file-icons;font-size:15px;content:\"c\";top:3px;font-size:16px}.pm-root .chapel-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e950\";top:2px}.pm-root .chartjs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea0b\";top:2px}.pm-root .cheetah3d-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f406\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .chef-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea42\";top:2px}.pm-root .chocolatey-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f36b\";top:3px;font-size:17px}.pm-root .chuck-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e943\";top:2px}.pm-root .circleci-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea12\";top:2px;font-size:14px}.pm-root .cirru-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e951\";top:2px;text-shadow:0 0 0}.pm-root .cl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e972\";top:2px;text-shadow:0 0 0}.pm-root .clarion-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e952\";top:1px;font-size:14px;left:1px}.pm-root .clean-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e95b\";top:2px;font-size:16px}.pm-root .click-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e95c\";top:2px}.pm-root .clips-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e940\";top:3px;font-size:18px}.pm-root .cljs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f104\";top:2px}.pm-root .closure-tpl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea82\";top:2px}.pm-root .cloudfoundry-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ead0\";top:2px}.pm-root .cmake-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e93f\";top:1px;font-size:14px}.pm-root .cobol-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea44\";top:2px;font-size:16px}.pm-root .cocoapods-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea97\";top:2px}.pm-root .codacy-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea8b\";top:2px}.pm-root .codecov-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2602\";top:2px}.pm-root .codekit-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea41\";top:2px}.pm-root .codemeta-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb8f\";top:2px}.pm-root .codeship-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea6a\";top:2px}.pm-root .commitlint-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f191\";top:2px}.pm-root .composer-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e683\";top:3px;font-size:17px}.pm-root .conan-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ead1\";top:2px}.pm-root .conda-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb3c\";top:2px;font-size:16px}.pm-root .config-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f07c\";top:2px;font-size:14px}.pm-root .config-coffee-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb18\";top:3px;font-size:17px}.pm-root .config-go-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb12\";top:3px;font-size:18px}.pm-root .config-hs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb14\";top:3px;font-size:17px}.pm-root .config-js-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb1a\";top:3px;font-size:17px}.pm-root .config-perl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb19\";top:3px;font-size:17px}.pm-root .config-python-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb15\";top:3px;font-size:17px}.pm-root .config-react-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb16\";top:3px;font-size:17px}.pm-root .config-ruby-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb17\";top:3px;font-size:17px}.pm-root .config-rust-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb13\";top:3px;font-size:17px}.pm-root .config-ts-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb1b\";top:3px;font-size:17px}.pm-root .conll-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaa6\";top:2px}.pm-root .coq-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e95f\";top:2px;font-size:16px;left:1px}.pm-root .cordova-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea11\";top:2px}.pm-root .corel-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea91\";top:3px;font-size:16px}.pm-root .coreldraw-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea90\";top:2px}.pm-root .coveralls-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\272a\";top:2px}.pm-root .cp-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e942\";top:3px;font-size:17px}.pm-root .cpan-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea87\";top:2px}.pm-root .cpcdosc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb8d\";top:2px;font-size:16px}.pm-root .crafttweaker-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb89\";top:2px;font-size:17px}.pm-root .creole-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e95e\";top:2px}.pm-root .crowdin-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ead3\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .crystal-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e902\";top:2px;left:1px}.pm-root .csound-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9f0\";top:2px}.pm-root .csscript-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9e2\";top:2px}.pm-root .cubit-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb92\";top:2px;font-size:16px}.pm-root .cuneiform-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb76\";top:2px}.pm-root .cucumber-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f02b\";top:3px}.pm-root .curl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"/\";top:3px;font-size:16px}.pm-root .curry-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb78\";top:3px;font-size:17px}.pm-root .cvs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f41f\";top:1px;font-size:16px}.pm-root .cwl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\29d9\";top:2px;font-size:16px}.pm-root .cython-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e963\";top:2px}.pm-root .d3-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea10\";top:2px}.pm-root .dafny-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb8c\";top:3px;font-size:17px}.pm-root .darcs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e964\";top:2px}.pm-root .dashboard-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f07d\";top:2px;font-size:13px}.pm-root .dataweave-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea99\";top:2px}.pm-root .dbase-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9f1\";top:2px}.pm-root .dna-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2624\";top:2px;font-size:16px}.pm-root .default-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f5cc\";top:2px;font-size:14px}.pm-root .delphi-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea40\";top:2px;font-size:16px}.pm-root .deno-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaef\";top:2px;font-size:16px}.pm-root .dependabot-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb3e\";top:3px;font-size:17px}.pm-root .devcontainer-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb83\";top:2px}.pm-root .devicetree-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea57\";top:2px;font-size:17px;text-shadow:0 0 0}.pm-root .dhall-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f58b\";top:3px;font-size:17px}.pm-root .dia-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eab5\";top:2px}.pm-root .digdag-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb03\";top:2px}.pm-root .diff-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e960\";top:2px}.pm-root .docbook-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\13167\";top:2px;font-size:16px}.pm-root .docker-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f106\";top:3px;font-size:18px}.pm-root .doclets-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea3f\";top:2px}.pm-root .docpad-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\21b9\";top:4px;font-size:17px}.pm-root .doge-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e946\";top:2px}.pm-root .dosbox-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaf2\";top:2px;font-size:16px}.pm-root .dotjs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb0b\";top:2px;font-size:16px}.pm-root .doxygen-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e928\";top:1px;font-size:13px}.pm-root .dragula-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f44c\";top:3px;font-size:17px}.pm-root .drawio-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb93\";top:2px}.pm-root .drone-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea3d\";top:2px}.pm-root .dvc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb98\";top:4px;font-size:17px;transform:scale(1.1)}.pm-root .dyalog-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e90c\";top:1px;font-size:14px;left:1px}.pm-root .dylib-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea15\";top:2px}.pm-root .e-icon:before{font-family:pm-file-icons;font-size:15px;content:\"E\";top:1px;font-size:14px}.pm-root .eagle-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e965\";top:2px}.pm-root .easybuild-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea85\";top:2px}.pm-root .ec-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9c9\";top:2px}.pm-root .ecere-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e966\";top:3px;font-size:16px}.pm-root .eclipse-lang-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb80\";top:2px}.pm-root .editorconfig-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea1b\";top:3px}.pm-root .edge-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea78\";top:2px}.pm-root .eiffel-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e967\";top:2px;font-size:16px}.pm-root .ejs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea4b\";top:3px;font-size:16px}.pm-root .electron-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea27\";top:3px;font-size:16px;text-shadow:0 0 0}.pm-root .elm-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f102\";top:2px}.pm-root .em-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e968\";top:3px;font-size:16px}.pm-root .emacs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e926\";top:2px}.pm-root .ember-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e61b\";top:2px;font-size:14px}.pm-root .ensime-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ead4\";top:2px}.pm-root .eq-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea0a\";top:5px}.pm-root .esdoc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea5c\";top:2px}.pm-root .eslint-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea0f\";top:3px;font-size:16px}.pm-root .excel-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9ee\";top:2px}.pm-root .expo-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb71\";top:2px;font-size:17px}.pm-root .fabric-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f4dc\";top:3px;font-size:16px}.pm-root .fabfile-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e94b\";top:2px;font-size:16px}.pm-root .factor-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e96a\";top:3px;font-size:18px;left:-2px;transform:scale(1.2)}.pm-root .falcon-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eae4\";top:2px}.pm-root .fancy-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e96b\";top:2px;font-size:16px}.pm-root .fantom-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e96f\";top:2px;left:1px}.pm-root .faust-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\22c0\";top:2px}.pm-root .fbx-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9fc\";top:2px}.pm-root .fexl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb20\";top:4px;font-size:17px}.pm-root .ff-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\fb00\";top:3px}.pm-root .finaldraft-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1d4bb\";top:2px;font-size:16px}.pm-root .finder-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9e9\";top:3px;font-size:16px}.pm-root .firebase-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea7f\";top:2px}.pm-root .firebase-bolt-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\26A1\";top:3px}.pm-root .flask-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f704\";top:2px}.pm-root .floobits-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ead5\";top:3px;font-size:16px}.pm-root .flow-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e921\";top:1px}.pm-root .flutter-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaeb\";top:2px;left:-1px}.pm-root .flux-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e969\";top:2px}.pm-root .font-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaaa\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .font-bitmap-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaab\";top:2px}.pm-root .fork-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2442\";top:2px}.pm-root .fortran-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e90a\";top:1px;font-size:14px;left:1px}.pm-root .fossa-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eac3\";top:3px;font-size:17px}.pm-root .fossil-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ead6\";top:2px;font-size:17px;text-shadow:0 0 0}.pm-root .fountain-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f135\";top:2px;font-size:16px}.pm-root .franca-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea56\";top:2px}.pm-root .freemarker-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e970\";top:2px;font-size:16px;left:1px}.pm-root .frege-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e96e\";top:2px;font-size:16px;left:1px}.pm-root .fthtml-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb97\";top:2px}.pm-root .fuelux-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea09\";top:3px;font-size:16px;left:2px;transform:scale(1.15);text-shadow:0 0 0}.pm-root .fusebox-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ead7\";top:2px}.pm-root .futhark-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb77\";top:3px;font-size:18px;left:-1px}.pm-root .gams-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e973\";top:2px;left:1px}.pm-root .galaxy-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb74\";top:2px}.pm-root .galen-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ead8\";top:2px}.pm-root .gap-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e971\";top:3px;font-size:16px;left:1px}.pm-root .gatsby-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\24bc\";top:2px}.pm-root .gauss-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb7e\";top:2px}.pm-root .gdb-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea08\";top:3px;font-size:16px;transform:scale(1.15);text-shadow:0 0 0}.pm-root .genshi-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e976\";top:3px}.pm-root .genstat-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\223f\";top:2px}.pm-root .gentoo-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e96d\";top:1px;font-size:14px;left:1px}.pm-root .gf-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e978\";top:2px}.pm-root .gimp-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea88\";top:2px;font-size:17px;transform:scale(1.15)}.pm-root .gitlab-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea3c\";top:3px;font-size:16px}.pm-root .glade-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e938\";top:2px}.pm-root .glide-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eacb\";top:3px;font-size:17px;transform:scale(1.15)}.pm-root .gltf-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaa7\";top:3px;font-size:17px}.pm-root .glyphs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"G\";top:3px}.pm-root .gml-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e975\";top:3px;font-size:16px}.pm-root .gn-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea25\";top:2px}.pm-root .gnu-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e679\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .gnuplot-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f4c8\";top:3px;font-size:16px;text-shadow:0 0 0}.pm-root .go-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaae\";top:4px;font-size:18px;left:-1px}.pm-root .godot-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e974\";top:2px}.pm-root .golo-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e979\";top:2px}.pm-root .goreleaser-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb90\";top:4px;font-size:18px;left:1px}.pm-root .gosu-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e97a\";top:2px}.pm-root .gradle-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e903\";top:3px;font-size:16px;left:1px}.pm-root .graphite-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea8a\";top:2px;font-size:17px}.pm-root .graphql-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e97c\";top:2px}.pm-root .graphviz-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e97d\";top:4px;font-size:17px;left:1px}.pm-root .greenkeeper-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb0c\";top:3px;font-size:16px}.pm-root .gvdesign-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb02\";top:2px}.pm-root .gridsome-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eae7\";top:2px}.pm-root .groovy-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e904\";top:4px;font-size:17px;left:-1px}.pm-root .grunt-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e611\";top:1px;font-size:14px}.pm-root .gulp-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e610\";top:2px;font-size:16px}.pm-root .hack-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9ce\";top:2px}.pm-root .haml-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f15b\";top:2px}.pm-root .hoplon-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea4d\";top:2px}.pm-root .harbour-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e97b\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .hashicorp-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e97e\";top:2px}.pm-root .haxe-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e907\";top:2px}.pm-root .haxedevelop-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea3b\";top:2px;font-size:16px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .helix-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2695\";top:2px;font-size:16px}.pm-root .hg-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\263f\";top:2px}.pm-root .hjson-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eac2\";top:2px;font-size:16px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .houndci-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaaf\";top:2px}.pm-root .hp-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\33cb\";top:2px}.pm-root .hy-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e97f\";top:2px}.pm-root .hygen-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f4c3\";top:2px;font-size:16px}.pm-root .hyper-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb37\";top:2px}.pm-root .kx-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea9b\";top:2px}.pm-root .husky-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f436\";top:2px;font-size:17px;text-shadow:0 0 0}.pm-root .icomoon-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaea\";top:2px}.pm-root .idl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e947\";top:3px;font-size:18px}.pm-root .idris-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e983\";top:2px;font-size:16px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .igorpro-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e980\";top:2px;font-size:16px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .indesign-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9f4\";top:2px}.pm-root .infopath-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea35\";top:2px;font-size:16px}.pm-root .inform7-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e984\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .inkscape-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea8e\";top:3px;font-size:16px}.pm-root .inno-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e985\";top:2px}.pm-root .imba-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\26ff\";top:2px;font-size:16px}.pm-root .ink-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eace\";top:2px;font-size:16px}.pm-root .io-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e981\";top:1px;font-size:13px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .ioke-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e982\";top:2px}.pm-root .ionic-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f14b\";top:2px}.pm-root .isabelle-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e945\";top:2px;font-size:16px}.pm-root .istanbul-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f54c\";top:2px;font-size:17px}.pm-root .j-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e937\";top:1px;font-size:13px}.pm-root .jade-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e90d\";top:1px;font-size:14px}.pm-root .jake-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e948\";top:3px;font-size:16px}.pm-root .janet-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb2a\";top:2px;font-size:17px}.pm-root .jasmine-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea3a\";top:3px;font-size:16px}.pm-root .jenkins-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e667\";top:3px;font-size:18px;text-shadow:0 0 0}.pm-root .jest-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea39\";top:2px}.pm-root .jolie-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea75\";top:2px}.pm-root .jinja-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e944\";top:2px}.pm-root .jison-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea55\";top:2px}.pm-root .jscpd-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb95\";top:3px;font-size:17px;text-shadow:0 0 0}.pm-root .json-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eabe\";top:2px}.pm-root .json5-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2478\";top:2px}.pm-root .jsonld-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e958\";top:3px;font-size:17px}.pm-root .jsonnet-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb1e\";top:3px;font-size:16px}.pm-root .jsx-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9e6\";top:1px;font-size:14px}.pm-root .julia-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\26ec\";top:1px;font-size:14px}.pm-root .junos-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea81\";top:2px}.pm-root .jupyter-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e987\";top:3px;font-size:16px}.pm-root .kaitai-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\30ab\";top:3px;font-size:16px}.pm-root .karma-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9cd\";top:2px}.pm-root .keybase-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaf8\";top:2px;font-size:17px}.pm-root .keynote-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9e5\";top:2px}.pm-root .khronos-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9f8\";top:2px}.pm-root .kicad-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea4c\";top:2px}.pm-root .kitchenci-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea38\";top:2px}.pm-root .kivy-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e901\";top:2px}.pm-root .knockout-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\4B\";top:2px}.pm-root .kos-icon:before{font-family:pm-file-icons;font-size:15px;content:\"k\";top:4px;font-size:17px}.pm-root .kotlin-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e989\";top:1px;font-size:14px}.pm-root .krl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e988\";top:1px;font-size:14px}.pm-root .kubernetes-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2388\";top:2px;font-size:16px}.pm-root .kusto-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb9a\";top:2px}.pm-root .labview-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e98a\";top:2px;font-size:16px}.pm-root .lasso-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e98c\";top:2px;left:1px}.pm-root .latino-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f426\";top:4px;font-size:17px;transform:scale(1.25)}.pm-root .leaflet-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea07\";top:2px}.pm-root .lean-icon:before{font-family:pm-file-icons;font-size:15px;content:\"L\";top:1px;font-size:13px}.pm-root .lefthook-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb8b\";top:3px;font-size:17px}.pm-root .lein-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f105\";top:3px;font-size:16px;text-shadow:0 0 0;transform:scale(1.15)}.pm-root .lektor-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eab9\";top:2px;font-size:16px}.pm-root .lerna-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea37\";top:2px;font-size:16px;transform:scale(1.15)}.pm-root .lex-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\101ef\";top:3px;font-size:16px}.pm-root .lfe-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e94c\";top:2px;font-size:16px}.pm-root .lgtm-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f435\";top:4px;font-size:17px;transform:scale(1.15)}.pm-root .lighthouse-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\26ef\";top:2px;font-size:16px}.pm-root .lightwave-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9fb\";top:2px}.pm-root .lilypond-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f4ae\";top:2px;font-size:16px}.pm-root .lime-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea36\";top:2px;font-size:16px}.pm-root .linqpad-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1d6cc\";top:2px}.pm-root .lisp-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e908\";top:3px;font-size:17px}.pm-root .llvm-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e91d\";top:3px;font-size:17px}.pm-root .logtalk-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e98d\";top:2px;text-shadow:0 0 0}.pm-root .lolcode-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f63a\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .lookml-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e98e\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .ls-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e914\";top:2px;font-size:14px}.pm-root .lsl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e98b\";top:1px}.pm-root .lua-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e91b\";top:2px;font-size:14px}.pm-root .lync-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ead9\";top:2px;font-size:16px}.pm-root .macaulay2-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2644\";top:3px;font-size:17px}.pm-root .mako-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e98f\";top:4px;font-size:16px}.pm-root .manpage-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e936\";top:3px}.pm-root .mapbox-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e941\";top:1px;font-size:13px}.pm-root .marko-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e920\";top:4px;font-size:18px;left:-1px;transform:scale(1.05)}.pm-root .markdownlint-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f0c9\";top:3px;font-size:17px;transform:scale(1.25);transform-origin:0 60%}.pm-root .mathematica-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e990\";top:2px;font-size:16px}.pm-root .mathjax-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea06\";top:2px}.pm-root .matlab-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e991\";top:2px}.pm-root .matroska-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2668\";top:2px}.pm-root .max-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e993\";top:2px}.pm-root .maxscript-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e900\";top:2px}.pm-root .maya-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9f6\";top:2px;font-size:16px}.pm-root .mdx-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eab7\";top:3px;font-size:16px}.pm-root .mediawiki-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e954\";top:2px;font-size:16px}.pm-root .melpa-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\33ab\";top:2px;font-size:16px}.pm-root .mercury-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e994\";top:3px;font-size:16px;transform:scale(1.2)}.pm-root .mermaid-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb84\";top:3px;font-size:17px}.pm-root .meson-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea54\";top:2px}.pm-root .metal-icon:before{font-family:pm-file-icons;font-size:15px;content:\"M\";top:1px;left:1px}.pm-root .meteor-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e6a5\";top:1px}.pm-root .minecraft-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9dc\";top:2px}.pm-root .minizinc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea53\";top:2px}.pm-root .mirah-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e995\";top:2px}.pm-root .miranda-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea52\";top:3px;font-size:16px}.pm-root .mirc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb3a\";top:2px;font-size:16px}.pm-root .mjml-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea6f\";top:2px}.pm-root .mocha-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\26fe\";top:2px;font-size:17px}.pm-root .model-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9e8\";top:2px;font-size:16px}.pm-root .modula2-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e996\";top:2px}.pm-root .modula3-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2778\";top:3px;font-size:17px}.pm-root .modelica-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaff\";top:4px;font-size:17px;transform:scale(1.2)}.pm-root .modo-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f01f\";top:2px;font-size:16px}.pm-root .moho-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaee\";top:3px;font-size:16px}.pm-root .moleculer-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb0e\";top:3px;font-size:16px}.pm-root .moment-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f558\";top:2px}.pm-root .moment-tz-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f30d\";top:2px}.pm-root .monotone-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f400\";top:2px;font-size:18px}.pm-root .monkey-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e997\";top:3px;font-size:18px;left:-1px}.pm-root .mruby-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea18\";top:2px}.pm-root .msproject-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eae8\";top:2px}.pm-root .mupad-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9ca\";top:3px;font-size:16px}.pm-root .mustache-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e60f\";top:2px;font-size:16px}.pm-root .n64-icon:before{font-family:pm-file-icons;font-size:15px;content:\"n\";top:2px;font-size:16px}.pm-root .nailpolish-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f485\";top:3px;font-size:16px;left:1px}.pm-root .nano-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea76\";top:2px}.pm-root .nanoc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea51\";top:2px}.pm-root .nant-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9e1\";top:3px;transform:scale(1.2)}.pm-root .nasm-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea72\";top:2px}.pm-root .ndepend-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eab4\";top:2px}.pm-root .neko-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea05\";top:2px}.pm-root .neo4j-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eab3\";top:2px}.pm-root .neon-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb8e\";top:2px}.pm-root .nessus-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\23e3\";top:2px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .netlify-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eabf\";top:3px;font-size:16px}.pm-root .netlogo-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e99c\";top:2px;left:1px}.pm-root .newrelic-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9d7\";top:2px}.pm-root .nextflow-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaa5\";top:2px;font-size:16px}.pm-root .nextjs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\24c3\";top:2px}.pm-root .nestjs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eac9\";top:2px}.pm-root .nginx-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f146b\";top:2px}.pm-root .nib-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2712\";top:2px}.pm-root .nickle-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\a2\";top:3px;font-size:16px}.pm-root .nightwatch-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb08\";top:3px;font-size:16px}.pm-root .nimble-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb85\";top:3px;font-size:16px}.pm-root .nimrod-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e998\";top:2px}.pm-root .nit-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e999\";top:2px}.pm-root .nix-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e99a\";top:3px;font-size:16px}.pm-root .nmap-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e94d\";top:3px;font-size:16px;transform:scale(1.1)}.pm-root .nodemon-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea26\";top:2px}.pm-root .nomad-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea96\";top:2px}.pm-root .noon-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb33\";top:2px}.pm-root .normalize-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea04\";top:3px;font-size:16px}.pm-root .npm-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e91c\";top:3px;font-size:17px}.pm-root .nsis-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea1e\";top:3px;font-size:16px}.pm-root .nsri-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb2f\";top:2px}.pm-root .nsri-alt-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb2b\";top:2px;font-size:16px}.pm-root .nuclide-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea34\";top:2px}.pm-root .nuget-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9d9\";top:2px}.pm-root .numpy-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e99d\";top:2px;font-size:14px}.pm-root .nunjucks-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e953\";top:2px;font-size:16px}.pm-root .nuxt-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaca\";top:2px;font-size:16px}.pm-root .nx-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb9c\";top:3px;font-size:17px}.pm-root .nxc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea6b\";top:2px;font-size:16px}.pm-root .nvidia-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e95d\";top:2px}.pm-root .oberon-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb3f\";top:3px;font-size:17px;transform:scale(1.1)}.pm-root .objj-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e99e\";top:2px}.pm-root .ocaml-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e91a\";top:1px;font-size:14px}.pm-root .octave-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea33\";top:2px}.pm-root .odin-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb36\";top:2px}.pm-root .onenote-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9eb\";top:2px}.pm-root .ooc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9cb\";top:2px}.pm-root .opa-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2601\";top:2px}.pm-root .openbsd-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f421\";top:3px;font-size:17px;text-shadow:0 0 0;transform:scale(1.1)}.pm-root .opencl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e99f\";top:2px;font-size:16px}.pm-root .opengl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea7a\";top:3px;font-size:18px;transform:scale(1.1)}.pm-root .openoffice-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9e4\";top:2px}.pm-root .openpolicy-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb39\";top:2px;font-size:16px}.pm-root .openvms-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eac6\";top:1px;font-size:16px;transform:scale(1.1)}.pm-root .openvpn-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaf3\";top:2px}.pm-root .org-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e917\";top:1px;font-size:14px;left:1px}.pm-root .outlook-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eada\";top:2px;font-size:16px}.pm-root .owl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e957\";top:2px}.pm-root .ox-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9a1\";top:3px;font-size:16px;text-shadow:0 0 0}.pm-root .oxygene-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9bf\";top:2px}.pm-root .oz-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9be\";top:2px}.pm-root .p4-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea50\";top:2px}.pm-root .pan-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9bd\";top:2px}.pm-root .papyrus-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9bc\";top:2px}.pm-root .parrot-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9bb\";top:3px;font-size:16px}.pm-root .pascal-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e92a\";top:2px}.pm-root .patch-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e961\";top:2px}.pm-root .patreon-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb42\";top:2px}.pm-root .pawn-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\265f\";top:1px;font-size:14px}.pm-root .pcd-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\26c5\";top:2px;font-size:16px}.pm-root .peg-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea74\";top:3px;font-size:16px}.pm-root .perl6-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e96c\";top:2px}.pm-root .phalcon-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e94a\";top:2px}.pm-root .phoenix-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea5f\";top:3px;font-size:17px;transform:scale(1.1)}.pm-root .php-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f147\";top:1px;font-size:14px;left:1px}.pm-root .phpunit-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea32\";top:2px}.pm-root .phraseapp-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eadb\";top:2px}.pm-root .pickle-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9c4\";top:2px}.pm-root .pico8-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eabc\";top:2px}.pm-root .picolisp-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb25\";top:3px;font-size:17px}.pm-root .pike-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9b9\";top:4px;font-size:16px;-webkit-font-smoothing:subpixel-antialiased;transform:scale(1.15)}.pm-root .pinescript-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb30\";top:2px}.pm-root .pipenv-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f381\";top:2px}.pm-root .platformio-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea2c\";top:2px;font-size:16px}.pm-root .pm2-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2630\";top:3px}.pm-root .pnpm-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb86\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .pod-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea84\";top:2px;left:1px}.pm-root .pogo-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9b8\";top:3px;font-size:14px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .pointwise-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e977\";top:2px}.pm-root .polymer-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea2b\";top:3px}.pm-root .pony-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9b7\";top:3px;font-size:16px}.pm-root .postcss-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e910\";top:2px;font-size:14px}.pm-root .postscript-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e955\";top:2px;left:1px}.pm-root .povray-icon:before{font-family:pm-file-icons;font-size:15px;content:\"P\";top:2px;left:1px}.pm-root .powerbuilder-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea14\"}.pm-root .powerpoint-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9ec\";top:2px}.pm-root .powershell-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9da\";top:2px;font-size:16px}.pm-root .precommit-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eac1\";top:2px}.pm-root .premiere-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9f5\";top:2px}.pm-root .prettier-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaa1\";top:2px}.pm-root .prisma-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eac5\";top:2px}.pm-root .processing-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9a0\";top:2px}.pm-root .progress-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eadc\";top:2px}.pm-root .proselint-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea6d\";top:2px;font-size:16px}.pm-root .pros-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaad\";top:3px;font-size:16px}.pm-root .propeller-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9b5\";top:3px;font-size:16px}.pm-root .protractor-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9de\";top:3px}.pm-root .psd-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e6b8\";top:2px}.pm-root .publisher-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eadd\";top:2px;font-size:16px}.pm-root .pug-alt-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9d0\";top:3px;font-size:16px}.pm-root .pug-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea13\";top:3px;font-size:16px}.pm-root .puppet-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f0c3\";top:2px;left:1px}.pm-root .pure-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f4a7\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .purebasic-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\01b5\";top:2px}.pm-root .purescript-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9b2\";top:3px}.pm-root .pullapprove-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\293e\";top:2px}.pm-root .pypi-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea94\";top:2px}.pm-root .pyret-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2620\";top:2px;font-size:16px}.pm-root .pyup-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb26\";top:2px}.pm-root .qiskit-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb81\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .qlik-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f50d\";top:2px}.pm-root .qsharp-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb91\";top:3px;font-size:16px}.pm-root .qt-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb00\";top:2px;font-size:16px}.pm-root .quasar-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eacc\";top:2px}.pm-root .r-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e905\";top:3px;font-size:17px}.pm-root .racket-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9b1\";top:2px;left:1px}.pm-root .raml-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e913\";top:1px;font-size:14px}.pm-root .rascal-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea24\";top:2px}.pm-root .razzle-icon:before{font-family:pm-file-icons;font-size:15px;content:\"R\";top:2px}.pm-root .rdata-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb49\";top:2px}.pm-root .rdoc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9b0\";top:2px;left:1px}.pm-root .react-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f100\";top:2px}.pm-root .reason-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea1d\";top:3px}.pm-root .reasonstudios-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb44\";top:2px}.pm-root .rebol-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9ae\";top:1px;font-size:13px}.pm-root .red-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaec\";top:3px;font-size:16px}.pm-root .redux-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea30\";top:2px}.pm-root .reek-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaa0\";top:3px;font-size:17px;text-shadow:0 0 0}.pm-root .regex-icon:before{font-family:pm-file-icons;font-size:15px;content:\"*\";top:1px;font-size:12px;left:1px}.pm-root .remark-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb1d\";top:2px}.pm-root .renovate-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb2d\";top:2px;font-size:17px}.pm-root .rexx-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea16\";top:2px;font-size:14px;left:1px}.pm-root .rhino-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea4a\";top:4px;font-size:16px;left:1px;transform:scale(1.1)}.pm-root .ring-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f48d\";top:2px}.pm-root .riot-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb2e\";top:2px}.pm-root .rmarkdown-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\211b\";top:3px;font-size:17px}.pm-root .robot-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb0d\";top:2px}.pm-root .robots-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f916\";top:2px}.pm-root .rollup-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea20\";top:2px}.pm-root .rspec-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea31\";top:3px;font-size:16px}.pm-root .rst-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9cc\";top:3px;font-size:16px}.pm-root .rstudio-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\24c7\";top:2px}.pm-root .rubocop-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eade\";top:2px}.pm-root .sac-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\203c\";top:3px;font-size:16px}.pm-root .sage-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9ab\";top:3px;font-size:16px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .sails-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb87\";top:2px}.pm-root .saltstack-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e915\";top:2px;font-size:14px}.pm-root .sas-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e95a\";top:2px}.pm-root .san-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eae6\";top:2px}.pm-root .sbt-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9d2\";top:2px;font-size:14px}.pm-root .scad-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e911\";top:2px;font-size:14px}.pm-root .scd-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9a2\";top:2px}.pm-root .scheme-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\03bb\";top:2px}.pm-root .scilab-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9a9\";top:3px;font-size:18px;left:-1px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .scilla-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eae2\";top:3px;font-size:16px}.pm-root .scratch-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\a7\";top:2px}.pm-root .scrutinizer-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9d4\";top:2px;font-size:14px}.pm-root .self-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9a8\";top:3px;font-size:16px;text-shadow:0 0 0;transform:scale(1.2)}.pm-root .semrelease-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f7cd\";top:2px;font-size:16px}.pm-root .sentry-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb1c\";top:3px;font-size:16px}.pm-root .serverless-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eab8\";top:2px}.pm-root .sequelize-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea2f\";top:3px;font-size:16px}.pm-root .sf-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9db\";top:2px}.pm-root .sgi-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2318\";top:2px}.pm-root .shadowcljs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb88\";top:2px;font-size:16px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .shen-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9a7\";top:2px;font-size:16px}.pm-root .shipit-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\26f5\";top:2px;font-size:16px;transform:scale(1.1)}.pm-root .shippable-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea2d\";top:2px}.pm-root .shopify-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9cf\";top:2px}.pm-root .shuriken-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\272b\";top:2px;font-size:14px}.pm-root .sigils-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f764\";top:3px;font-size:16px;text-shadow:0 0 0}.pm-root .silverstripe-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e800\";top:2px}.pm-root .sketch-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e927\";top:2px}.pm-root .sketchup-lo-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea7c\";top:2px}.pm-root .sketchup-mk-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea7e\";top:2px}.pm-root .sketchup-sb-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea7d\";top:2px}.pm-root .slash-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9a6\";top:2px}.pm-root .snapcraft-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb09\";top:3px;font-size:16px}.pm-root .snort-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f43d\";top:3px;font-size:17px}.pm-root .snyk-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea1c\";top:2px;font-size:16px}.pm-root .solidarity-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1d5e6\";top:2px}.pm-root .solidity-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea86\";top:2px}.pm-root .sophia-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb72\";top:3px;font-size:17px}.pm-root .sorbet-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f366\";top:2px;font-size:16px}.pm-root .source-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb82\";top:2px}.pm-root .spacemacs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaa4\";top:2px}.pm-root .sparql-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e959\";top:2px}.pm-root .sqf-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9a5\";top:1px;text-shadow:0 0 0}.pm-root .sqlite-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9dd\";top:3px}.pm-root .squarespace-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea5e\";top:2px}.pm-root .stan-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9a4\";top:2px}.pm-root .stata-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9a3\";top:2px}.pm-root .stdlibjs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb70\";top:2px}.pm-root .stencil-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea95\";top:2px}.pm-root .storyist-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9ef\";top:2px;font-size:16px}.pm-root .strings-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9e0\";top:2px}.pm-root .stylable-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eae0\";top:2px}.pm-root .storybook-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eadf\";top:2px;font-size:16px}.pm-root .stylelint-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e93d\";top:2px}.pm-root .stylishhaskell-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb3d\";top:3px;font-size:16px}.pm-root .stylus-icon:before{font-family:pm-file-icons;font-size:15px;content:\"s\";top:2px;left:1px}.pm-root .sublime-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e986\";top:2px}.pm-root .svelte-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\33dc\";top:3px;font-size:16px}.pm-root .svn-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea17\";top:2px}.pm-root .swagger-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea29\";top:2px}.pm-root .sysverilog-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9c3\";top:2px}.pm-root .tag-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f015\";top:2px;font-size:14px}.pm-root .tailwind-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\301c\";top:3px;font-size:17px}.pm-root .tcl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e956\";top:2px;font-size:16px}.pm-root .telegram-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2708\";top:2px}.pm-root .templeos-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2696\";top:4px;font-size:18px}.pm-root .terminal-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f0c8\";top:2px;font-size:14px}.pm-root .tern-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f54a\";top:4px;font-size:16px}.pm-root .terraform-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e916\";top:1px;font-size:14px}.pm-root .terser-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\272c\";top:2px}.pm-root .testcafe-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2714\";top:3px;font-size:17px}.pm-root .test-coffee-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea62\";top:3px;font-size:17px}.pm-root .test-dir-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea60\";top:2px}.pm-root .test-generic-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea63\";top:3px;font-size:17px}.pm-root .test-go-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb0f\";top:3px;font-size:17px}.pm-root .test-hs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb10\";top:3px;font-size:17px}.pm-root .test-js-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea64\";top:3px;font-size:17px}.pm-root .test-perl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea65\";top:3px;font-size:17px}.pm-root .test-python-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea66\";top:3px;font-size:17px}.pm-root .test-react-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea67\";top:3px;font-size:17px}.pm-root .test-ruby-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea68\";top:3px;font-size:17px}.pm-root .test-rust-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb11\";top:3px;font-size:17px}.pm-root .test-ts-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea69\";top:3px;font-size:17px}.pm-root .tex-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e600\";top:4px;font-size:16px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .textile-icon:before{font-family:pm-file-icons;font-size:15px;content:\"t\";top:2px}.pm-root .textmate-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2122\";top:2px;font-size:16px}.pm-root .tfs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eae1\";top:3px}.pm-root .thor-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9d8\";top:2px}.pm-root .tilt-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb8a\";top:2px}.pm-root .tipe-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaa9\";top:3px;font-size:16px}.pm-root .tla-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eab2\";top:2px}.pm-root .tmux-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea8c\";top:2px}.pm-root .toml-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f143\";top:2px}.pm-root .tortoise-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea93\";top:3px;font-size:17px;transform:scale(1.15)}.pm-root .totvs-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb34\";top:2px}.pm-root .truffle-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb3b\";top:2px}.pm-root .ts-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2a6\";top:1px;font-size:14px}.pm-root .tsx-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9e7\";top:1px;font-size:14px}.pm-root .tt-icon:before{font-family:pm-file-icons;font-size:15px;content:\"T\";top:2px}.pm-root .ttcn3-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2476\";top:2px}.pm-root .turing-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9b6\";top:2px}.pm-root .twine-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea5d\";top:2px}.pm-root .twig-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2e19\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .txl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9c1\";top:2px}.pm-root .typedoc-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9fe\";top:2px}.pm-root .typings-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9df\";top:2px}.pm-root .ufo-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f144\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .unbeautify-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eac4\";top:2px;font-size:16px;text-shadow:0 0 0}.pm-root .unicode-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb6e\";top:2px}.pm-root .uno-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9b3\";top:2px}.pm-root .unreal-icon:before{font-family:pm-file-icons;font-size:15px;content:\"u\";top:2px}.pm-root .urweb-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9ba\";top:4px;font-size:18px;left:-1px;text-shadow:0 0 0}.pm-root .v-icon:before{font-family:pm-file-icons;font-size:15px;content:\"v\";top:2px}.pm-root .v8-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea1f\";top:3px;font-size:16px}.pm-root .v8-turbofan-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaac\";top:3px;font-size:17px}.pm-root .vagrant-icon:before{font-family:pm-file-icons;font-size:15px;content:\"V\";top:2px;font-size:14px}.pm-root .vala-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1d4b1\";top:2px}.pm-root .varnish-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9b4\";top:1px;font-size:14px}.pm-root .velocity-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2b94\";top:3px;font-size:17px;transform:scale(1.1)}.pm-root .verilog-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e949\";top:2px}.pm-root .vertex-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea79\";top:2px;font-size:16px}.pm-root .vhdl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9aa\";top:2px}.pm-root .video-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\f057\";top:1px;font-size:14px}.pm-root .virtualbox-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea3e\";top:2px;font-size:16px}.pm-root .visio-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea83\";top:2px}.pm-root .vmware-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea49\";top:3px;font-size:16px;text-shadow:0 0 0}.pm-root .vue-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e906\";top:3px}.pm-root .vyper-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb31\";top:3px;font-size:16px}.pm-root .vsts-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eac0\";top:3px;font-size:16px;left:-1px}.pm-root .wallaby-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\231f\";top:2px}.pm-root .walt-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaba\";top:3px;font-size:16px}.pm-root .wasm-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea70\";top:2px}.pm-root .watchman-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea4f\";top:2px}.pm-root .wenyan-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\8a00\";top:3px;font-size:17px}.pm-root .wdl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eab1\";top:2px}.pm-root .webgl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea7b\";top:3px;font-size:18px;transform:scale(1.1)}.pm-root .webhint-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb35\";top:2px;font-size:16px}.pm-root .webpack-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea61\";top:3px;font-size:16px}.pm-root .webvtt-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb24\";top:4px;font-size:16px;transform:scale(1.1)}.pm-root .wercker-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea19\";top:2px}.pm-root .wget-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb38\";top:2px}.pm-root .wix-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eab0\";top:3px;font-size:16px}.pm-root .word-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9ed\";top:2px}.pm-root .workbox-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eaa8\";top:2px}.pm-root .wurst-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f32d\";top:2px;font-size:16px}.pm-root .xamarin-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea77\";top:2px}.pm-root .x10-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\2169\";top:2px}.pm-root .xmake-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\eb94\";top:3px}.pm-root .xmos-icon:before{font-family:pm-file-icons;font-size:15px;content:\"X\";top:1px;font-size:14px}.pm-root .xojo-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9af\";top:2px}.pm-root .xpages-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9c5\";top:2px}.pm-root .xtend-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9c6\";top:2px}.pm-root .yaml-icon:before{font-family:pm-file-icons;font-size:15px;content:\"y\";top:2px}.pm-root .yandex-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\42f\";top:2px}.pm-root .yang-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\262f\";top:2px}.pm-root .yara-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea9f\";top:2px}.pm-root .yarn-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea1a\";top:2px;font-size:16px}.pm-root .yorick-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1f480\";top:2px}.pm-root .yui-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\ea00\";top:2px}.pm-root .zbrush-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9f2\";top:2px;font-size:16px}.pm-root .zeit-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\25B2\";top:2px}.pm-root .zephir-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9c7\";top:2px;-webkit-font-smoothing:subpixel-antialiased}.pm-root .zig-icon:before{font-family:pm-file-icons;font-size:15px;content:\"z\";top:3px;font-size:16px}.pm-root .zimpl-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\e9c8\";top:2px;font-size:16px;left:1px}.pm-root .zork-icon:before{font-family:pm-file-icons;font-size:15px;content:\"\\1b6\";top:2px}"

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

    const emptyUiState = {
      tab: 'projects',
      selectedProjectId: null,
      collapsedGroups: [],
      grouping: 'folder',
    }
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
        const grouping = parsed && (parsed.grouping === 'folder' || parsed.grouping === 'recentAll')
          ? parsed.grouping
          : 'folder'
        return { tab, selectedProjectId, collapsedGroups, grouping }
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
          const iconClass = typeof value.iconClass === 'string' ? value.iconClass.slice(0, 80) : ''
          if (tags.length > 0 || icon !== '' || iconClass !== '') {
            result[workspaceId] = { tags, icon, iconClass }
          }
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
      const [grouping, setGrouping] = useState(initialUi.grouping || 'folder')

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
          grouping,
        })
      }, [tab, selectedId, collapsedGroups, grouping])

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
        const folderGroups = Array.from(map.values())
        for (const group of folderGroups) {
          group.projects.sort((left, right) => right.lastActivityAt - left.lastActivityAt)
        }
        const ungroupedGroup = folderGroups.find((group) => group.key === UNGROUPED_GROUP) || null
        const realProjects = projectEntries
          .filter((project) => !project.synthetic)
          .slice()
          .sort((left, right) => right.lastActivityAt - left.lastActivityAt)
        const recentProjects = realProjects.slice(0, RECENT_PROJECT_LIMIT)
        const recentGroup = recentProjects.length > 0
          ? {
            key: RECENT_GROUP,
            label: t('group.recent'),
            fullPath: '',
            pinned: true,
            projects: recentProjects,
          }
          : null
        if (grouping === 'recentAll') {
          const result = []
          if (recentGroup) result.push(recentGroup)
          if (realProjects.length > 0) {
            result.push({
              key: ALL_GROUP,
              label: t('group.all'),
              fullPath: '',
              projects: realProjects,
            })
          }
          if (ungroupedGroup) result.push(ungroupedGroup)
          return result
        }
        const result = []
        if (recentGroup) result.push(recentGroup)
        for (const group of folderGroups) {
          if (group.key !== UNGROUPED_GROUP) result.push(group)
        }
        if (ungroupedGroup) result.push(ungroupedGroup)
        return result
      }, [projectEntries, grouping, t])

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
        const fallbackGroupKey = grouping === 'recentAll' ? ALL_GROUP : groupKeyOf(project.path)
        let cardKey = originKey
        if (typeof cardKey !== 'string' || !cardKey.endsWith(`::${workspaceId}`)) {
          cardKey = `${fallbackGroupKey}::${project.id}`
          setCollapsedGroups((previous) => {
            if (!previous.has(fallbackGroupKey)) return previous
            const next = new Set(previous)
            next.delete(fallbackGroupKey)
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
      const toggleGrouping = () => {
        clearInlineForms()
        setGrouping((current) => (current === 'folder' ? 'recentAll' : 'folder'))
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
          const iconClass = typeof result.iconClass === 'string' ? result.iconClass.slice(0, 80) : ''
          setAppearances((previous) => ({
            ...previous,
            [workspaceId]: { tags, icon, iconClass },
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
        const appearanceIconClass = appearance && typeof appearance.iconClass === 'string'
          ? appearance.iconClass
          : ''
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
                  : appearanceIconClass !== ''
                    ? h('i', { className: appearanceIconClass, 'aria-hidden': true })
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
        const projectIconClass = projectAppearance && typeof projectAppearance.iconClass === 'string'
          ? projectAppearance.iconClass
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
                projectIconClass !== '' || projectIcon !== ''
                  ? h(
                    'span',
                    {
                      className: 'pm-session-lang',
                      title: projectTags[0] || undefined,
                    },
                    projectIconClass !== ''
                      ? h('i', { className: projectIconClass, 'aria-hidden': true })
                      : projectIcon,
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
      const groupingModeLabel = grouping === 'folder'
        ? t('grouping.folder')
        : t('grouping.recentAll')
      const groupingLabel = t('grouping.switch', { mode: groupingModeLabel })

      return h(
        React.Fragment,
        null,
        h('style', null, STYLES),
        h('style', null, FILE_ICON_STYLES),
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
                title: groupingLabel,
                'aria-label': groupingLabel,
                onClick: toggleGrouping,
              },
              grouping === 'folder'
                ? h(IconFolder, { size: 16 })
                : h(IconGrid, { size: 16 }),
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

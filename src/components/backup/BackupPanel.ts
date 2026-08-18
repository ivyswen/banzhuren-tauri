/**
 * 数据库备份与恢复可视化面板组件
 */
import { AppState, esc, fmt } from '../../services/state';
import { BackupSnapshot, BackupInspection, IntegrityIssue } from '../../types';
import { Icons } from '../../icons';

let currentTab: 'snapshots' | 'restore' | 'tables' | 'health' = 'snapshots';
let activeTag: 'manual' | 'milestone' = 'manual';
let currentInspection: BackupInspection | null = null;
let integrityIssues: IntegrityIssue[] | null = null;
let isCheckingHealth = false;

const TABLE_NAMES_ZH: Record<string, { label: string }> = {
  classes: { label: '班级信息表' },
  students: { label: '学生档案表' },
  exams: { label: '考试列表' },
  scores: { label: '学生成绩明细' },
  attendance: { label: '每日考勤记录' },
  leaves: { label: '请假审批表' },
  homework: { label: '作业布置记录' },
  todos: { label: '教师待办清单' },
  communications: { label: '家校沟通档案' },
  notices: { label: '通知公告表' },
  points: { label: '德育量化积分' },
  violations: { label: '违纪与安全记录' },
  logs: { label: '工作日志留痕' },
  activities: { label: '德育班级活动' },
  holidays: { label: '校历与重要节假日' },
  resources: { label: '常用教研书签' }
};

export function renderBackupPanel(): string {
  const state = AppState.get();
  const snapshots = state.backupManager.getSnapshots();
  const lastSnapshot = snapshots[0];

  // 计算全库总记录数
  let totalRecords = 0;
  for (const rows of Object.values(state.cache)) {
    if (Array.isArray(rows)) totalRecords += rows.length;
  }

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">系统工具 / 备份与恢复</p>
        <h1>数据库备份与恢复管理中心</h1>
        <p class="muted">提供本地时光机快照、全库/单表导出、智能文件恢复与数据库健康体检。</p>
      </div>
      <div class="title-actions">
        <button class="outline" id="refresh-backup-stats">刷新状态</button>
        <button class="primary" id="instant-quick-backup" style="display:flex;align-items:center;gap:5px">${Icons.Zap({ size: 14 })} 极速创建快照</button>
      </div>
    </div>

    <!-- 顶部状态看板 HUD -->
    <div class="backup-hud">
      <div class="backup-hud-card">
        <small>当前存储引擎</small>
        <div class="hud-status ${state.db.isDesktop ? 'ok' : 'web'}">
          <span class="dot-live"></span>
          ${esc(state.db.storageName)}
        </div>
        <em>${state.db.isDesktop ? '已连接本地 SQLite' : '运行于 Web LocalStorage'}</em>
      </div>

      <div class="backup-hud-card">
        <small>全库数据总量</small>
        <strong>${fmt(totalRecords)} <span style="font-size:13px;font-weight:normal;color:#64748b">条</span></strong>
        <em>覆盖 ${Object.keys(TABLE_NAMES_ZH).length} 个核心业务数据表</em>
      </div>

      <div class="backup-hud-card">
        <small>历史快照总数</small>
        <strong>${snapshots.length} <span style="font-size:13px;font-weight:normal;color:#64748b">份</span></strong>
        <em>最近备份：${lastSnapshot ? esc(lastSnapshot.createdAt) : '暂未创建'}</em>
      </div>

      <div class="backup-hud-card">
        <small>数据库位置</small>
        <strong style="font-size:14px;word-break:break-all;line-height:1.4;margin:4px 0" id="hud-location-text">
          ${state.db.isDesktop ? 'SQLite 本地数据库 (banzhuren.db)' : '浏览器本地存储 (localStorage)'}
        </strong>
        <span class="copy-badge" id="copy-db-location" style="display:inline-flex;align-items:center;gap:4px">${Icons.Copy({ size: 12 })} 查看/复制路径</span>
      </div>
    </div>

    <!-- 标签导航栏 -->
    <div class="tab-nav">
      <button class="tab-btn ${currentTab === 'snapshots' ? 'active' : ''}" data-backup-tab="snapshots" style="display:flex;align-items:center;gap:6px">
        ${Icons.Reset({ size: 14 })} 实时快照时光机 (${snapshots.length})
      </button>
      <button class="tab-btn ${currentTab === 'restore' ? 'active' : ''}" data-backup-tab="restore" style="display:flex;align-items:center;gap:6px">
        ${Icons.Upload({ size: 14 })} 智能恢复向导 ${currentInspection ? '•' : ''}
      </button>
      <button class="tab-btn ${currentTab === 'tables' ? 'active' : ''}" data-backup-tab="tables" style="display:flex;align-items:center;gap:6px">
        ${Icons.Layers({ size: 14 })} 单表精细化导出 (${Object.keys(TABLE_NAMES_ZH).length})
      </button>
      <button class="tab-btn ${currentTab === 'health' ? 'active' : ''}" data-backup-tab="health" style="display:flex;align-items:center;gap:6px">
        ${Icons.Activity({ size: 14 })} 数据体检与维护
      </button>
    </div>

    <!-- 标签页内容区域 -->
    <div class="backup-tab-content">
      ${renderActiveTabContent(snapshots)}
    </div>
  `;
}

function renderActiveTabContent(snapshots: BackupSnapshot[]): string {
  switch (currentTab) {
    case 'snapshots':
      return renderSnapshotsTab(snapshots);
    case 'restore':
      return renderRestoreTab();
    case 'tables':
      return renderTablesTab();
    case 'health':
      return renderHealthTab();
    default:
      return '';
  }
}

/**
 * 标签 1: 实时快照时光机
 */
function renderSnapshotsTab(snapshots: BackupSnapshot[]): string {
  const state = AppState.get();
  return `
    <div class="quick-snapshot-card">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <h3 style="margin:0;font-size:16px">创建即时快照与导出</h3>
          <p class="muted" style="margin:4px 0 0">随时抓取当前全库状态，支持 1 秒秒级回滚与导出物理备份文件。</p>
        </div>
        <div style="display:flex;gap:8px">
          ${
            state.db.isDesktop
              ? `<button class="outline" id="export-sqlite-btn">导出为 SQLite (.db)</button>`
              : ''
          }
          <button class="outline" id="export-json-btn">导出完整 JSON 归档</button>
        </div>
      </div>

      <div class="snapshot-input-row">
        <input type="text" id="snapshot-name-input" placeholder="输入快照备注，如：期中考前归档 / 排座调整备份 / 每日留存…" />
        <button class="primary" id="btn-create-snapshot" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 创建新快照</button>
      </div>

      <div class="tag-chips">
        <span style="font-size:11px;color:#64748b">标签类型：</span>
        <button class="tag-chip ${activeTag === 'manual' ? 'active' : ''}" data-tag="manual">日常手动备份</button>
        <button class="tag-chip ${activeTag === 'milestone' ? 'active' : ''}" data-tag="milestone">重要节点归档</button>
      </div>
    </div>

    <div style="margin-top:24px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h3 style="margin:0;font-size:15px">本地快照历史记录 (${snapshots.length})</h3>
        ${
          snapshots.length > 0
            ? `<button class="text-btn danger-text" id="clear-all-snapshots">清空快照历史</button>`
            : ''
        }
      </div>

      <div class="snapshot-list">
        ${
          snapshots.length > 0
            ? snapshots
                .map(
                  s => `
              <div class="snapshot-item">
                <div class="snapshot-item-main">
                  <div class="snapshot-icon" style="display:grid;place-items:center">${s.tag === 'milestone' ? Icons.Award({ size: 18, color: '#f59e0b' }) : s.tag === 'pre-restore' ? Icons.Shield({ size: 18, color: '#dc2626' }) : Icons.Reset({ size: 18, color: '#2563eb' })}</div>
                  <div class="snapshot-info">
                    <div style="display:flex;align-items:center;gap:8px">
                      <b>${esc(s.name)}</b>
                      <span class="badge ${
                        s.tag === 'milestone'
                          ? 'warn'
                          : s.tag === 'pre-restore'
                          ? 'danger'
                          : 'info'
                      }">${esc(s.tagLabel)}</span>
                    </div>
                    <small style="display:flex;gap:12px;align-items:center;margin-top:4px">
                      <span style="display:inline-flex;align-items:center;gap:3px">${Icons.Calendar({ size: 12 })} ${esc(s.createdAt)}</span>
                      <span style="display:inline-flex;align-items:center;gap:3px">${Icons.FileText({ size: 12 })} ${fmt(s.recordCount)} 条数据</span>
                      <span style="display:inline-flex;align-items:center;gap:3px">${Icons.Save({ size: 12 })} ${(s.sizeBytes / 1024).toFixed(1)} KB</span>
                    </small>
                  </div>
                </div>

                <div class="snapshot-actions">
                  <button class="primary" data-restore-snap="${s.id}">一键回滚恢复</button>
                  <button class="outline" data-download-snap="${s.id}">下载备份包</button>
                  <button class="icon-btn danger-text" data-del-snap="${s.id}" title="删除快照" style="padding:4px">${Icons.Trash({ size: 14, color: '#dc2626' })}</button>
                </div>
              </div>
            `
                )
                .join('')
            : `
            <div class="card empty">
              <div style="margin-bottom:8px">${Icons.Save({ size: 36, color: '#94a3b8' })}</div>
              <b>暂无本地快照</b>
              <p style="margin:6px 0 0;color:#94a3b8">点击上方「创建新快照」即可为当前班级与所有数据建立第一份安全还原点。</p>
            </div>
          `
        }
      </div>
    </div>
  `;
}

/**
 * 标签 2: 智能恢复向导
 */
function renderRestoreTab(): string {
  const state = AppState.get();
  return `
    <div class="card">
      <div class="card-head">
        <div>
          <h3>从外部备份文件恢复</h3>
          <p class="muted" style="margin:4px 0 0">
            支持 <code>.json</code> 数据归档文件${state.db.isDesktop ? '及 <code>.db / .sqlite</code> 数据库文件' : ''}。
          </p>
        </div>
      </div>

      <div class="dropzone" id="restore-dropzone">
        <div style="display:grid;place-items:center;margin-bottom:8px">${Icons.FolderOpen({ size: 38, color: 'var(--primary)' })}</div>
        <b>点击选择文件 或 将备份文件拖拽至此</b>
        <p>支持班主任工作台导出的 JSON 归档文件（全平台通用）${state.db.isDesktop ? '或 SQLite 数据库' : ''}</p>
        <input type="file" id="restore-file-input" accept=".json,.db,.sqlite,.sqlite3" style="display:none" />
      </div>

      ${
        currentInspection
          ? `
        <div class="inspection-box">
          <div class="inspection-head">
            <div>
              <div style="display:flex;align-items:center;gap:8px">
                <span class="badge ${currentInspection.isValid ? 'success' : 'danger'}" style="display:flex;align-items:center;gap:4px">
                  ${currentInspection.isValid ? `${Icons.Check({ size: 12 })} 文件校验通过` : `${Icons.Close({ size: 12 })} 文件格式异常`}
                </span>
                <b>${esc(currentInspection.fileName)}</b>
              </div>
              <small style="color:#64748b;margin-top:4px;display:block">
                大小：${(currentInspection.sizeBytes / 1024).toFixed(1)} KB · 格式：${currentInspection.format.toUpperCase()} · ${esc(currentInspection.settingsSummary)}
              </small>
            </div>
            <button class="outline" id="clear-inspection">取消选择</button>
          </div>

          ${
            currentInspection.isValid
              ? `
            <div class="diff-grid">
              <div class="diff-item">
                <small>班级数量</small>
                <b>${currentInspection.classesCount} <span style="font-size:12px;font-weight:normal">个</span></b>
                <span>当前：${state.cache.classes?.length || 0} 个</span>
              </div>
              <div class="diff-item">
                <small>学生档案</small>
                <b>${currentInspection.studentsCount} <span style="font-size:12px;font-weight:normal">人</span></b>
                <span>当前：${state.cache.students?.length || 0} 人</span>
              </div>
              <div class="diff-item">
                <small>考试与成绩</small>
                <b>${currentInspection.scoresCount} <span style="font-size:12px;font-weight:normal">条</span></b>
                <span>当前：${state.cache.scores?.length || 0} 条</span>
              </div>
              <div class="diff-item">
                <small>全部数据总计</small>
                <b>${fmt(currentInspection.totalRecords)} <span style="font-size:12px;font-weight:normal">条</span></b>
                <span>待载入全量数据</span>
              </div>
            </div>

            <div style="margin:16px 0;padding:12px 14px;background:#fff8e6;border:1px solid #ffecb5;border-radius:10px;color:#8a5800;font-size:12px;display:flex;align-items:center;gap:10px">
              <span>${Icons.Alert({ size: 18, color: '#d97706' })}</span>
              <span><b>重要提醒：</b>执行恢复将使用备份文件中的内容完全覆盖当前数据。系统将在恢复前自动为您创建一份「恢复前安全快照」，确保万无一失。</span>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px">
              <label style="display:flex;align-items:center;gap:6px;font-size:13px;color:#475569;cursor:pointer">
                <input type="checkbox" id="auto-snapshot-checkbox" checked />
                <span>恢复前自动生成安全快照（推荐）</span>
              </label>
              <button class="primary" id="confirm-execute-restore" style="padding:10px 22px;font-size:13px;display:flex;align-items:center;gap:6px">
                ${Icons.Check({ size: 15 })} 确认执行恢复并重新载入
              </button>
            </div>
          `
              : `
            <div style="padding:16px;background:#fff1f1;border:1px solid #ffd5d5;border-radius:10px;color:#c93636;font-size:13px">
              <b>无法解析该文件：</b> ${esc(currentInspection.error)}
            </div>
          `
          }
        </div>
      `
          : ''
      }
    </div>
  `;
}

/**
 * 标签 3: 单表精细化导出
 */
function renderTablesTab(): string {
  const state = AppState.get();
  return `
    <div class="card" style="margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <h3 style="margin:0">单表独立导出</h3>
          <p class="muted" style="margin:4px 0 0">按需单独下载某一模块数据为 JSON 格式，方便进行二次分析、报表整理或跨班级调档。</p>
        </div>
      </div>
    </div>

    <div class="table-export-grid">
      ${Object.entries(TABLE_NAMES_ZH)
        .map(([tableName, info]) => {
          const count = (state.cache[tableName] || []).length;
          return `
          <div class="table-export-item">
            <div class="table-export-item-info">
              <div style="display:flex;align-items:center;gap:6px">
                <span style="color:var(--primary);display:grid;place-items:center">${Icons.FileText({ size: 15 })}</span>
                <b>${esc(info.label)}</b>
              </div>
              <small>数据表：<code>${tableName}</code> · ${count} 条记录</small>
            </div>
            <button class="outline" data-export-single="${tableName}" style="padding:6px 12px;font-size:11px">
              导出 JSON
            </button>
          </div>
        `;
        })
        .join('')}
    </div>
  `;
}

/**
 * 标签 4: 数据体检与维护
 */
function renderHealthTab(): string {
  return `
    <div class="card">
      <div class="card-head">
        <div>
          <h3>数据库一致性与健康体检</h3>
          <p class="muted" style="margin:4px 0 0">检查各业务数据表之间的外键关联完整性、孤立记录与数据异常。</p>
        </div>
        <button class="primary" id="run-health-check" ${isCheckingHealth ? 'disabled' : ''} style="display:flex;align-items:center;gap:5px">
          ${isCheckingHealth ? '体检中…' : `${Icons.Search({ size: 14 })} 开始全面数据体检`}
        </button>
      </div>

      ${
        integrityIssues !== null
          ? `
        <div style="margin-top:14px">
          ${
            integrityIssues.length === 0
              ? `
            <div class="integrity-item ok" style="display:flex;align-items:center;gap:12px">
              <div style="display:grid;place-items:center">${Icons.CheckCircle({ size: 24, color: '#16a34a' })}</div>
              <div>
                <b>数据库健康状态完美（100% 正常）</b>
                <p style="margin:4px 0 0;font-size:12px">所有学生档案、班级关联、成绩记录及考勤记录外键完整，未发现任何孤立数据或结构异常。</p>
              </div>
            </div>
          `
              : `
            <div style="margin-bottom:12px">
              <b style="color:#b45309">体检发现 ${integrityIssues.length} 项需关注的记录：</b>
            </div>
            ${integrityIssues
              .map(
                issue => `
              <div class="integrity-item ${issue.type}" style="display:flex;align-items:center;gap:10px">
                <div style="display:grid;place-items:center">${issue.type === 'error' ? Icons.XCircle({ size: 16, color: '#dc2626' }) : issue.type === 'warning' ? Icons.AlertCircle({ size: 16, color: '#d97706' }) : Icons.Info({ size: 16, color: '#2563eb' })}</div>
                <div style="flex:1">
                  <b>【${esc(TABLE_NAMES_ZH[issue.table]?.label || issue.table)}】${esc(issue.message)}</b>
                  <p style="margin:2px 0 0;font-size:11px;opacity:.85">涉及 ${issue.count} 条记录</p>
                </div>
              </div>
            `
              )
              .join('')}
          `
          }
        </div>
      `
          : `
        <div class="empty" style="padding:40px 10px;text-align:center">
          <div style="margin-bottom:8px">${Icons.Activity({ size: 36, color: '#94a3b8' })}</div>
          <b>尚未进行体检</b>
          <p style="margin:4px 0 0;color:#94a3b8">点击右上角「开始全面数据体检」对数据库做完整性与关联关系校验。</p>
        </div>
      `
      }
    </div>

    <div class="card" style="margin-top:18px;border-color:#fee2e2">
      <div class="card-head">
        <h3 style="color:#dc2626">危险操作与重置</h3>
      </div>
      <p class="muted" style="margin:0 0 14px">清空所有班级、学生、考试、成绩及日志等全部数据，并重新初始化为官方标准演示数据集。</p>
      <button class="danger-btn" id="reset-with-seed">清空并重新载入演示数据</button>
    </div>
  `;
}

/**
 * 绑定备份面板的全部交互事件
 */
export function bindBackupPanelEvents(onLayoutUpdate: () => void): void {
  const state = AppState.get();

  // 标签切换
  document.querySelectorAll<HTMLElement>('[data-backup-tab]').forEach(btn => {
    btn.onclick = () => {
      currentTab = btn.dataset.backupTab as any;
      onLayoutUpdate();
    };
  });

  // 刷新状态
  document.querySelector('#refresh-backup-stats')?.addEventListener('click', async () => {
    await state.refresh();
    state.showToast('数据状态已刷新');
    onLayoutUpdate();
  });

  // 复制/查看数据库位置
  document.querySelector('#copy-db-location')?.addEventListener('click', async () => {
    try {
      const loc = await state.db.getLocation();
      await navigator.clipboard.writeText(loc);
      state.showToast(`路径已复制到剪贴板：${loc}`);
    } catch {
      const loc = await state.db.getLocation();
      alert(`数据库存储位置：\n${loc}`);
    }
  });

  // 极速创建快照 (顶部按钮)
  document.querySelector('#instant-quick-backup')?.addEventListener('click', async () => {
    try {
      const snap = await state.backupManager.createSnapshot(
        `极速快照 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`,
        'manual'
      );
      state.showToast(`快照 [${snap.name}] 已成功创建！`);
      onLayoutUpdate();
    } catch (e) {
      state.showToast(`创建快照失败：${String(e)}`, false);
    }
  });

  // 标签选择
  document.querySelectorAll<HTMLElement>('[data-tag]').forEach(chip => {
    chip.onclick = () => {
      activeTag = chip.dataset.tag as any;
      document.querySelectorAll('[data-tag]').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
    };
  });

  // 创建新快照 (表单按钮)
  document.querySelector('#btn-create-snapshot')?.addEventListener('click', async () => {
    const input = document.querySelector<HTMLInputElement>('#snapshot-name-input');
    const name = input?.value.trim() || '';
    try {
      const snap = await state.backupManager.createSnapshot(name, activeTag);
      if (input) input.value = '';
      state.showToast(`快照 [${snap.name}] 创建成功！`);
      onLayoutUpdate();
    } catch (e) {
      state.showToast(`创建失败：${String(e)}`, false);
    }
  });

  // 导出为 SQLite (.db)
  document.querySelector('#export-sqlite-btn')?.addEventListener('click', async () => {
    try {
      const res = await state.backupManager.exportToFile('sqlite');
      if (res.success) {
        state.showToast(res.message);
        onLayoutUpdate();
      }
    } catch (e) {
      state.showToast(`导出失败：${String(e)}`, false);
    }
  });

  // 导出完整 JSON 归档
  document.querySelector('#export-json-btn')?.addEventListener('click', async () => {
    try {
      const res = await state.backupManager.exportToFile('json');
      if (res.success) {
        state.showToast(res.message);
        onLayoutUpdate();
      }
    } catch (e) {
      state.showToast(`导出失败：${String(e)}`, false);
    }
  });

  // 从快照回滚
  document.querySelectorAll<HTMLElement>('[data-restore-snap]').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.restoreSnap!;
      if (confirm('确认将数据回滚到此快照吗？系统将在回滚前自动为您生成一份安全保护快照。')) {
        try {
          const count = await state.backupManager.restoreFromSnapshot(id, true);
          await state.refresh();
          state.showToast(`数据已成功恢复！已重新载入 ${count} 条记录。`);
          onLayoutUpdate();
        } catch (e) {
          state.showToast(`恢复失败：${String(e)}`, false);
        }
      }
    };
  });

  // 下载指定快照
  document.querySelectorAll<HTMLElement>('[data-download-snap]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.downloadSnap!;
      const list = state.backupManager.getSnapshots();
      const target = list.find(s => s.id === id);
      if (target) {
        const blob = new Blob([target.data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${target.name.replace(/[\\/:*?"<>|]/g, '_')}_${target.createdAt.slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        state.showToast(`快照备份包 [${target.name}] 已开始下载`);
      }
    };
  });

  // 删除单份快照
  document.querySelectorAll<HTMLElement>('[data-del-snap]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.delSnap!;
      if (confirm('确认删除此快照吗？')) {
        state.backupManager.deleteSnapshot(id);
        state.showToast('快照已删除');
        onLayoutUpdate();
      }
    };
  });

  // 清空所有快照
  document.querySelector('#clear-all-snapshots')?.addEventListener('click', () => {
    if (confirm('确认清空所有历史快照记录吗？此操作不可逆。')) {
      state.backupManager.clearAllSnapshots();
      state.showToast('所有快照历史已清空');
      onLayoutUpdate();
    }
  });

  // 拖拽与文件上传区域
  const dropzone = document.querySelector<HTMLElement>('#restore-dropzone');
  const fileInput = document.querySelector<HTMLInputElement>('#restore-file-input');

  if (dropzone && fileInput) {
    dropzone.onclick = () => fileInput.click();

    dropzone.ondragover = e => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    };
    dropzone.ondragleave = () => dropzone.classList.remove('dragover');
    dropzone.ondrop = async e => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) {
        currentInspection = await state.backupManager.inspectFile(file);
        onLayoutUpdate();
      }
    };

    fileInput.onchange = async () => {
      const file = fileInput.files?.[0];
      if (file) {
        currentInspection = await state.backupManager.inspectFile(file);
        onLayoutUpdate();
      }
    };
  }

  // 取消预检选择
  document.querySelector('#clear-inspection')?.addEventListener('click', () => {
    currentInspection = null;
    onLayoutUpdate();
  });

  // 执行预检恢复
  document.querySelector('#confirm-execute-restore')?.addEventListener('click', async () => {
    if (!currentInspection) return;
    const autoSnap =
      document.querySelector<HTMLInputElement>('#auto-snapshot-checkbox')?.checked ?? true;

    if (confirm(`确认使用文件 [${currentInspection.fileName}] 恢复数据库吗？当前数据将被覆盖。`)) {
      try {
        const count = await state.backupManager.executeRestore(currentInspection, autoSnap);
        currentInspection = null;
        await state.refresh();
        state.showToast(`恢复成功！已导入并重构 ${count} 条记录。`);
        onLayoutUpdate();
      } catch (e) {
        state.showToast(`恢复失败：${String(e)}`, false);
      }
    }
  });

  // 单表独立导出
  document.querySelectorAll<HTMLElement>('[data-export-single]').forEach(btn => {
    btn.onclick = async () => {
      const table = btn.dataset.exportSingle!;
      try {
        await state.backupManager.exportSingleTable(table);
        state.showToast(`【${TABLE_NAMES_ZH[table]?.label || table}】数据已成功导出`);
      } catch (e) {
        state.showToast(`导出失败：${String(e)}`, false);
      }
    };
  });

  // 全面数据体检
  document.querySelector('#run-health-check')?.addEventListener('click', async () => {
    isCheckingHealth = true;
    onLayoutUpdate();
    try {
      integrityIssues = await state.backupManager.checkDataIntegrity();
      state.showToast('数据完整性体检已完成');
    } catch (e) {
      state.showToast(`体检失败：${String(e)}`, false);
    } finally {
      isCheckingHealth = false;
      onLayoutUpdate();
    }
  });

  // 重置演示数据
  document.querySelector('#reset-with-seed')?.addEventListener('click', async () => {
    if (confirm('确认清空全部数据并重新生成官方演示数据吗？')) {
      for (const t of Object.keys(TABLE_NAMES_ZH)) {
        await state.db.execute(`DELETE FROM ${t}`);
      }
      await state.db.execute('DELETE FROM settings');
      await state.seed();
      state.showToast('已清空并恢复为初始演示数据');
      onLayoutUpdate();
    }
  });
}

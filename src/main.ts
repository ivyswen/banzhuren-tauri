/**
 * 班主任智能工作台 - 全功能模块路由装配与主入口
 */
import { AppState, esc } from './services/state';
import { NavGroup } from './types';
import './styles.css';

// 视图组件导入
import { renderBackupPanel, bindBackupPanelEvents } from './components/backup/BackupPanel';
import { renderDashboardView, bindDashboardEvents } from './components/dashboard/DashboardView';
import { renderClassesView, bindClassesEvents } from './components/classes/ClassesView';
import { renderStudentsView, bindStudentsEvents } from './components/students/StudentsView';
import { renderScoresView, bindScoresEvents } from './components/scores/ScoresView';
import { renderAttendanceView, bindAttendanceEvents } from './components/attendance/AttendanceView';
import { renderCalendarView, bindCalendarEvents } from './components/common/CalendarView';
import { renderHomeworkView, bindHomeworkEvents } from './components/homework/HomeworkView';
import { renderLeaveView, bindLeaveEvents } from './components/leaves/LeaveView';
import { renderAffairsView, bindAffairsEvents } from './components/affairs/AffairsView';
import { renderActivitiesView, bindActivitiesEvents } from './components/activities/ActivitiesView';
import { renderCommunicationView, bindCommunicationEvents } from './components/communication/CommunicationView';
import { renderEvaluationView, bindEvaluationEvents } from './components/evaluation/EvaluationView';
import { renderWorkView, bindWorkEvents } from './components/work/WorkView';
import { renderSafetyView, bindSafetyEvents } from './components/safety/SafetyView';
import { renderAssistantView, bindAssistantEvents } from './components/assistant/AssistantView';
import { renderSubjectsToolView, bindSubjectsToolEvents } from './components/tools/SubjectsToolView';
import { renderResourcesView, bindResourcesEvents } from './components/resources/ResourcesView';
import { renderSettingsView, bindSettingsEvents } from './components/settings/SettingsView';
import { renderOnboardingModal, bindOnboardingEvents } from './components/onboarding/OnboardingModal';
import { Icons } from './icons';

const modules: NavGroup[] = [
  {
    group: '总览',
    items: [
      ['dashboard', '仪表盘', Icons.Dashboard({ size: 16 })],
      ['classes', '班级管理', Icons.Classes({ size: 16 })],
      ['students', '学生管理', Icons.Students({ size: 16 })],
      ['calendar', '日历假期', Icons.Calendar({ size: 16 })]
    ]
  },
  {
    group: '教学',
    items: [
      ['scores', '成绩管理', Icons.Scores({ size: 16 })],
      ['attendance', '考勤管理', Icons.Attendance({ size: 16 })],
      ['homework', '作业管理', Icons.Homework({ size: 16 })],
      ['leave', '请假管理', Icons.Leave({ size: 16 })]
    ]
  },
  {
    group: '班级',
    items: [
      ['affairs', '班级事务', Icons.Affairs({ size: 16 })],
      ['activities', '德育活动', Icons.Activities({ size: 16 })]
    ]
  },
  {
    group: '家校',
    items: [
      ['communication', '家校沟通', Icons.Communication({ size: 16 })],
      ['evaluation', '学生评价', Icons.Evaluation({ size: 16 })]
    ]
  },
  {
    group: '工作',
    items: [
      ['work', '工作管理', Icons.Work({ size: 16 })],
      ['safety', '安全特殊', Icons.Safety({ size: 16 })]
    ]
  },
  {
    group: '智能',
    items: [
      ['assistant', '智能助手', Icons.Assistant({ size: 16 })],
      ['subjects', '学科工具', Icons.Tools({ size: 16 })],
      ['resources', '网页书签', Icons.Resources({ size: 16 })]
    ]
  },
  {
    group: '系统',
    items: [
      ['backup', '备份恢复', Icons.Backup({ size: 16 })],
      ['data', '系统设置', Icons.Data({ size: 16 })]
    ]
  }
];

const root = document.querySelector<HTMLDivElement>('#app')!;
const state = AppState.get();

function titleOf(id: string): string {
  for (const g of modules) {
    const x = g.items.find(i => i[0] === id);
    if (x) return x[1];
  }
  return '工作台';
}

function renderContent(): string {
  switch (state.current) {
    case 'backup':
      return renderBackupPanel();
    case 'dashboard':
      return renderDashboardView();
    case 'classes':
      return renderClassesView();
    case 'students':
      return renderStudentsView();
    case 'calendar':
      return renderCalendarView();
    case 'scores':
      return renderScoresView();
    case 'attendance':
      return renderAttendanceView();
    case 'homework':
      return renderHomeworkView();
    case 'leave':
      return renderLeaveView();
    case 'affairs':
      return renderAffairsView();
    case 'activities':
      return renderActivitiesView();
    case 'communication':
      return renderCommunicationView();
    case 'evaluation':
      return renderEvaluationView();
    case 'work':
      return renderWorkView();
    case 'safety':
      return renderSafetyView();
    case 'assistant':
      return renderAssistantView();
    case 'subjects':
      return renderSubjectsToolView();
    case 'resources':
      return renderResourcesView();
    case 'data':
      return renderSettingsView();
    default:
      return renderDashboardView();
  }
}

function bindCurrentViewEvents(): void {
  switch (state.current) {
    case 'backup':
      bindBackupPanelEvents(layout);
      break;
    case 'dashboard':
      bindDashboardEvents(layout);
      break;
    case 'classes':
      bindClassesEvents(layout);
      break;
    case 'students':
      bindStudentsEvents(layout);
      break;
    case 'calendar':
      bindCalendarEvents(layout);
      break;
    case 'scores':
      bindScoresEvents(layout);
      break;
    case 'attendance':
      bindAttendanceEvents(layout);
      break;
    case 'homework':
      bindHomeworkEvents(layout);
      break;
    case 'leave':
      bindLeaveEvents(layout);
      break;
    case 'affairs':
      bindAffairsEvents(layout);
      break;
    case 'activities':
      bindActivitiesEvents(layout);
      break;
    case 'communication':
      bindCommunicationEvents(layout);
      break;
    case 'evaluation':
      bindEvaluationEvents(layout);
      break;
    case 'work':
      bindWorkEvents(layout);
      break;
    case 'safety':
      bindSafetyEvents(layout);
      break;
    case 'assistant':
      bindAssistantEvents(layout);
      break;
    case 'subjects':
      bindSubjectsToolEvents(layout);
      break;
    case 'resources':
      bindResourcesEvents(layout);
      break;
    case 'data':
      bindSettingsEvents(layout);
      break;
  }
}

function layout(): void {
  const teacher = esc(state.settings.teacher_name || '老师');
  document.title = `${teacher}的工作台`;

  const dbStatusHtml = state.db.isDesktop
    ? '本地 SQLite 已启用<br><small>数据保存在本机 SQLite</small>'
    : 'Web 预览模式 (LocalStorage)<br><small>桌面端请运行 pnpm tauri dev</small>';

  root.innerHTML = `
    <div class="shell theme-${esc(state.settings.theme || 'blue')}">
      <aside class="sidebar">
        <div class="brand">
          <div class="brand-mark">班</div>
          <div>
            <strong>班主任工作台</strong>
            <small>智慧班级 · 高效管理</small>
          </div>
        </div>

        ${modules
          .map(
            g => `
          <div class="nav-group">
            <span>${g.group}</span>
            ${g.items
              .map(
                ([id, label, icon]) => `
              <button class="nav-item ${state.current === id ? 'active' : ''} ${
                  id === 'assistant' ? 'smart' : ''
                }" data-nav="${id}">
                <i>${icon}</i>${label}
              </button>
            `
              )
              .join('')}
          </div>
        `
          )
          .join('')}

        <div class="side-foot" style="cursor:pointer" id="side-foot-jump-backup">
          ${dbStatusHtml}
        </div>
      </aside>

      <main class="main">
        <header class="topbar">
          <button class="mobile-menu" id="menu">${Icons.Menu({ size: 18 })}</button>
          <div class="crumb">
            <b>${titleOf(state.current)}</b>
            <span> / ${new Date().toLocaleDateString('zh-CN', {
              month: 'long',
              day: 'numeric',
              weekday: 'long'
            })}</span>
          </div>

          <div class="top-actions">
            <select id="class-switch">
              <option value="all">全部班级</option>
              ${(state.cache.classes || [])
                .map(
                  c => `
                <option value="${c.id}" ${c.id === state.currentClass ? 'selected' : ''}>
                  ${esc(c.name)}
                </option>
              `
                )
                .join('')}
            </select>

            <div class="clock" id="topbar-realtime-clock" style="font-variant-numeric:tabular-nums;font-weight:600;color:#475569;font-size:13px;letter-spacing:0.5px">
              ${
                state.settings.clock
                  ? new Date().toLocaleTimeString('zh-CN', { hour12: false })
                  : ''
              }
            </div>

            <div class="avatar">${teacher.slice(0, 1)}</div>
          </div>
        </header>

        <section class="content">
          ${renderContent()}
        </section>
      </main>
    </div>
  `;

  // 启动/维持顶部实时秒级时钟更新
  startRealtimeClock();

  // 绑定全局导航与顶部切换
  root.querySelectorAll<HTMLElement>('[data-nav]').forEach(b => {
    b.onclick = () => {
      state.current = b.dataset.nav!;
      layout();
    };
  });

  const classSwitch = root.querySelector<HTMLSelectElement>('#class-switch');
  if (classSwitch) {
    classSwitch.onchange = e => {
      state.currentClass = (e.target as HTMLSelectElement).value;
      layout();
    };
  }

  root.querySelector('#menu')?.addEventListener('click', () => {
    root.querySelector('.sidebar')?.classList.toggle('open');
  });

  root.querySelector('#side-foot-jump-backup')?.addEventListener('click', () => {
    state.current = 'backup';
    layout();
  });

  // 绑定当前视图内部事件
  bindCurrentViewEvents();

  // 若为首次启动或未设定教师名称，弹出初始化设定向导
  if (!state.settings.onboarding_completed || !state.settings.teacher_name) {
    document.querySelector('#onboarding-container')?.remove();
    const obContainer = document.createElement('div');
    obContainer.id = 'onboarding-container';
    obContainer.innerHTML = renderOnboardingModal();
    root.appendChild(obContainer);
    bindOnboardingEvents(() => {
      document.querySelector('#onboarding-container')?.remove();
      layout();
    });
  }
}

let clockInterval: any = null;
function startRealtimeClock(): void {
  if (clockInterval) clearInterval(clockInterval);
  clockInterval = setInterval(() => {
    const clockEl = document.querySelector('#topbar-realtime-clock');
    if (!clockEl) return;
    const state = AppState.get();
    if (state.settings.clock) {
      clockEl.textContent = new Date().toLocaleTimeString('zh-CN', { hour12: false });
    } else {
      clockEl.textContent = '';
    }
  }, 1000);
}

async function start(): Promise<void> {
  try {
    await state.init();
    layout();
  } catch (e) {
    root.innerHTML = `
      <div class="fatal">
        <h1>工作台启动失败</h1>
        <p>${esc(e)}</p>
        <p style="margin-top:12px;color:#64748b;">
          提示：若在普通浏览器中预览，请刷新页面；如需启动桌面端 SQLite，请使用 <code>pnpm tauri dev</code>。
        </p>
        <button class="primary" style="margin-top:16px;" onclick="location.reload()">重新载入</button>
      </div>
    `;
    console.error(e);
  }
}

start();

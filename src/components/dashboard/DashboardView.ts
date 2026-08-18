import { AppState, esc, fmt } from '../../services/state';

function stat(label: string, value: string, sub: string, color: string): string {
  return `
    <div class="stat">
      <span class="dot ${color}"></span>
      <small>${label}</small>
      <strong>${value}</strong>
      <em>${sub}</em>
    </div>
  `;
}

function card(title: string, body: string, action = ''): string {
  return `
    <article class="card">
      <div class="card-head">
        <h3>${title}</h3>
        ${action}
      </div>
      ${body}
    </article>
  `;
}

export function renderDashboardView(): string {
  const state = AppState.get();
  const ss = state.activeClassStudents();
  const todos = (state.cache.todos || []).filter(x => !x.done);
  const notices = (state.cache.notices || []).slice(-3).reverse();
  const warnings = ss.filter(s => s.warning);
  const avg = ss.length
    ? Math.round(ss.reduce((a, s) => a + Number(s.score || 0), 0) / ss.length)
    : 0;

  return `
    <div class="hero">
      <div>
        <p class="eyebrow">${new Date().toLocaleDateString('zh-CN', { weekday: 'long' })}</p>
        <h1>${esc(state.settings.teacher_name)}，今天也要保持从容。</h1>
        <p class="muted">把琐碎交给工作台，把时间留给真正重要的学生。</p>
      </div>
      <div class="hero-date">
        <b>${new Date().getDate()}</b>
        <span>${new Date().toLocaleDateString('zh-CN', { month: 'long' })}</span>
      </div>
    </div>

    <div class="stats-grid">
      ${stat('当前班级', fmt(ss.length), '右上角可切换班级', 'blue')}
      ${stat(
        '班级基础',
        `${ss.filter(s => s.gender === '男').length} / ${ss.filter(s => s.gender === '女').length}`,
        '男生 / 女生',
        'purple'
      )}
      ${stat('平均成绩', `${avg}`, '最近一次考试', 'orange')}
      ${stat(
        '出勤率',
        `${Math.round((ss.reduce((a, s) => a + Number(s.attendance || 0), 0) / (ss.length || 1)) * 100)}%`,
        '近 7 日平均',
        'green'
      )}
      ${stat('待办事项', `${todos.length}`, '尚未完成', 'amber')}
      ${stat('预警关注', `${warnings.length}`, '需要跟进', 'red')}
      ${stat('家校沟通', `${(state.cache.communications || []).length}`, '累计记录', 'teal')}
      ${stat('工作留痕', `${(state.cache.logs || []).length}`, '日志条数', 'pink')}
    </div>

    <div class="dashboard-grid">
      ${card(
        '红线预警',
        warnings.length
          ? warnings
              .slice(0, 4)
              .map(
                s => `
                <div class="list-row">
                  <span class="avatar mini">${esc(s.name).slice(0, 1)}</span>
                  <div>
                    <b>${esc(s.name)}</b>
                    <small>${esc(s.warning)}</small>
                  </div>
                  <span class="badge danger">重点关注</span>
                </div>
              `
              )
              .join('')
          : `<div class="empty">暂无红线预警，继续保持。</div>`
      )}

      ${card(
        '今日待办',
        todos
          .slice(0, 5)
          .map(
            t => `
            <div class="todo-row">
              <button class="check" data-todo="${t.id}"></button>
              <span>${esc(t.content)}</span>
              <em class="badge ${
                t.priority === '高' ? 'danger' : t.priority === '中' ? 'warn' : 'info'
              }">${t.priority}</em>
            </div>
          `
          )
          .join('') || '<div class="empty">今日暂无待办</div>'
      )}

      ${card(
        '最新通知',
        notices
          .map(
            n => `
            <div class="notice">
              <b>${esc(n.title)}</b>
              <small>${esc(n.date)} · ${esc(n.content)}</small>
            </div>
          `
          )
          .join('') || '<div class="empty">暂无通知</div>'
      )}

      ${card(
        '量化积分 TOP 5',
        ss
          .sort((a, b) => b.points - a.points)
          .slice(0, 5)
          .map(
            (s, i) => `
            <div class="rank-row">
              <strong>${i + 1}</strong>
              <span>${esc(s.name)}</span>
              <b>${s.points} 分</b>
            </div>
          `
          )
          .join('')
      )}
    </div>
  `;
}

export function bindDashboardEvents(onLayoutUpdate: () => void): void {
  const state = AppState.get();
  document.querySelectorAll<HTMLElement>('[data-todo]').forEach(x => {
    x.onclick = async () => {
      await state.db.execute('UPDATE todos SET done=1 WHERE id=?', [x.dataset.todo]);
      await state.refresh();
      onLayoutUpdate();
    };
  });
}

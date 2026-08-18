import { AppState, esc } from '../../services/state';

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

export function renderScoresView(): string {
  const state = AppState.get();
  const exams = state.cache.exams || [];
  const ss = state.activeClassStudents();

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">教学 / 成绩管理</p>
        <h1>成绩管理</h1>
        <p class="muted">录入考试成绩，自动计算总分、排名与班级学情。</p>
      </div>
      <button class="primary" id="add-exam">＋ 新建考试</button>
    </div>

    <div class="subtabs">
      <button class="selected">成绩录入</button>
      <button>成绩对比</button>
      <button>学情分析</button>
    </div>

    <div class="stats-grid compact">
      ${stat('考试次数', `${exams.length}`, '累计考试', 'blue')}
      ${stat('当前人数', `${ss.length}`, '当前班级', 'purple')}
      ${stat(
        '班级平均分',
        `${ss.length ? Math.round(ss.reduce((a, s) => a + s.score, 0) / ss.length) : 0}`,
        '最近一次考试',
        'orange'
      )}
      ${stat('最高分', `${Math.max(0, ...ss.map(s => s.score))}`, '最近一次考试', 'green')}
    </div>

    ${card(
      '考试记录',
      `<div class="exam-list">
        ${exams
          .map(
            e => `
            <div class="exam-row">
              <div class="exam-date">
                <b>${esc(e.date).slice(5)}</b>
                <small>${esc(e.date).slice(0, 4)}</small>
              </div>
              <div>
                <b>${esc(e.name)}</b>
                <small>${esc(e.subjects)} · 满分 ${e.total}</small>
              </div>
              <span class="badge success">已完成</span>
              <button class="icon-btn">查看成绩</button>
            </div>
          `
          )
          .join('')}
      </div>`
    )}
  `;
}

export function bindScoresEvents(_onLayoutUpdate: () => void): void {
  // Bind score-related events
}

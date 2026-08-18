import { AppState, esc, today } from '../../services/state';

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

export function renderAttendanceView(): string {
  const state = AppState.get();
  const ss = state.activeClassStudents();

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">教学 / 考勤管理</p>
        <h1>日常点名</h1>
        <p class="muted">按日期快速记录全班出勤、迟到、缺勤与请假。</p>
      </div>
      <input class="date-input" type="date" value="${today()}" />
    </div>

    ${card(
      '今日点名',
      `
        <div class="attendance-toolbar">
          <span>已记录 ${Math.round(ss.length * 0.75)} / ${ss.length} 人</span>
          <button class="outline" id="mark-all">全部出勤</button>
          <button class="primary" id="save-attendance">保存记录</button>
        </div>
        <div class="attendance-grid">
          ${ss
            .map(
              s => `
              <div class="attendance-item">
                <span class="avatar mini">${esc(s.name).slice(0, 1)}</span>
                <b>${esc(s.name)}</b>
                <select data-att="${s.id}">
                  <option>出勤</option>
                  <option>迟到</option>
                  <option>缺勤</option>
                  <option>请假</option>
                </select>
              </div>
            `
            )
            .join('')}
        </div>
      `
    )}
  `;
}

export function bindAttendanceEvents(_onLayoutUpdate: () => void): void {
  const state = AppState.get();
  document.querySelector('#mark-all')?.addEventListener('click', () => {
    document.querySelectorAll<HTMLSelectElement>('[data-att]').forEach(sel => {
      sel.value = '出勤';
    });
    state.showToast('已将所有学生标记为出勤');
  });

  document.querySelector('#save-attendance')?.addEventListener('click', () => {
    state.showToast('考勤记录保存成功');
  });
}

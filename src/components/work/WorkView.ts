/**
 * 班主任工作管理与四象限待办 (Work & Quadrant Todos)
 */
import { AppState, esc, uid, today } from '../../services/state';
import { showModal } from '../common/Modal';
import { Icons } from '../../icons';

let currentTab = 'todos';

export function renderWorkView(): string {
  const state = AppState.get();
  const todos = state.cache.todos || [];
  const logs = state.cache.logs || [];

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">工作 / 工作管理</p>
        <h1>班主任专业工作台</h1>
        <p class="muted">四象限高效待办清单、每日治班工作日志与反思随笔。</p>
      </div>
    </div>

    <!-- 选项卡 -->
    <div class="subtabs" style="margin-bottom:20px">
      <button class="${currentTab === 'todos' ? 'selected' : ''}" data-work-tab="todos" style="display:flex;align-items:center;gap:6px">${Icons.Check({ size: 14 })} 四象限智能待办</button>
      <button class="${currentTab === 'logs' ? 'selected' : ''}" data-work-tab="logs" style="display:flex;align-items:center;gap:6px">${Icons.BookOpen({ size: 14 })} 每日工作周志与反思</button>
    </div>

    ${currentTab === 'todos' ? renderTodosQuadrant(todos) : renderWorkLogs(logs)}
  `;
}

function renderTodosQuadrant(todos: any[]): string {
  const quadrants = [
    { key: '紧急重要', title: '重要且紧急', desc: '优先立即处理', color: '#ef4444', bg: '#fef2f2', border: '#fecaca' },
    { key: '重要不紧急', title: '重要不紧急', desc: '制定长远计划与防范', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' },
    { key: '紧急不重要', title: '紧急不重要', desc: '高效完成或委派班委', color: '#d97706', bg: '#fffbeb', border: '#fde68a' },
    { key: '不重要不紧急', title: '不重要不紧急', desc: '琐碎事务空闲整理', color: '#64748b', bg: '#f8fafc', border: '#e2e8f0' }
  ];

  return `
    <div class="page-title" style="margin-bottom:14px">
      <h3 style="font-size:16px;margin:0">时间管理四象限法则看板</h3>
      <button class="primary" id="btn-add-todo" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 新建待办事项</button>
    </div>

    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:18px">
      ${quadrants
        .map(q => {
          const list = todos.filter(t => t.quadrant === q.key);
          const activeList = list.filter(t => !t.done);

          return `
            <article class="card" style="background:${q.bg};border:1px solid ${q.border};display:flex;flex-direction:column;gap:12px;min-height:260px">
              <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid ${q.border};padding-bottom:8px">
                <div>
                  <b style="font-size:15px;color:${q.color}">${q.title}</b>
                  <small style="color:#64748b;display:block;margin-top:2px">${q.desc}</small>
                </div>
                <span class="badge" style="background:#fff;color:${q.color};font-weight:bold">${activeList.length} 待办</span>
              </div>

              <!-- 待办清单 -->
              <div style="display:flex;flex-direction:column;gap:8px;flex:1;overflow-y:auto">
                ${
                  list.length === 0
                    ? `<div style="text-align:center;color:#94a3b8;font-size:12px;margin:auto 0">暂无待办事项</div>`
                    : list
                        .map(
                          t => `
                        <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:#fff;border-radius:8px;box-shadow:0 1px 3px rgba(0,0,0,0.05)">
                          <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:${t.done ? '#94a3b8' : '#1e293b'};cursor:pointer;flex:1">
                            <input type="checkbox" ${t.done ? 'checked' : ''} data-toggle-todo="${t.id}" />
                            <span style="${t.done ? 'text-decoration:line-through' : ''}">${esc(t.content)}</span>
                          </label>
                          <button class="icon-btn danger-text" data-del-todo="${t.id}" title="删除" style="padding:4px">${Icons.Trash({ size: 14, color: '#dc2626' })}</button>
                        </div>
                      `
                        )
                        .join('')
                }
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderWorkLogs(logs: any[]): string {
  return `
    <div class="page-title" style="margin-bottom:14px">
      <h3 style="font-size:16px;margin:0">班主任治班育人工作日记与反思随笔</h3>
      <button class="primary" id="btn-add-log" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 记录今日反思</button>
    </div>

    <div style="display:flex;flex-direction:column;gap:14px">
      ${
        logs.length === 0
          ? `<div class="card empty">暂无工作日记，点击右上角「记录今日反思」开始</div>`
          : logs
              .map(l => `
                <article class="card">
                  <div class="card-head" style="margin-bottom:8px">
                    <div style="display:flex;align-items:center;gap:10px">
                      <span class="badge info" style="display:flex;align-items:center;gap:4px">${Icons.Calendar({ size: 12 })} ${esc(l.date)}</span>
                      <span class="badge success">工时：${l.hours || 8}小时</span>
                      <span class="badge warn">状态：${esc(l.mood || '充实')}</span>
                    </div>
                    <button class="icon-btn danger-text" data-del-log="${l.id}" title="删除" style="padding:4px">${Icons.Trash({ size: 14, color: '#dc2626' })}</button>
                  </div>

                  <p style="font-size:14px;color:#1e293b;line-height:1.6;margin:8px 0">
                    ${esc(l.content)}
                  </p>

                  ${
                    l.reflection
                      ? `
                        <div style="background:#f8fafc;border-left:3px solid var(--primary);padding:8px 12px;margin-top:8px;font-size:13px;color:#475569">
                          <b>明日展望与教育反思：</b>${esc(l.reflection)}
                        </div>
                      `
                      : ''
                  }
                </article>
              `)
              .join('')
      }
    </div>
  `;
}

export function bindWorkEvents(onUpdate: () => void): void {
  const state = AppState.get();

  // 选项卡切换
  document.querySelectorAll<HTMLElement>('[data-work-tab]').forEach(btn => {
    btn.onclick = () => {
      currentTab = btn.dataset.workTab!;
      onUpdate();
    };
  });

  // 新增待办
  document.querySelector('#btn-add-todo')?.addEventListener('click', () => {
    showModal(
      '新建四象限待办事项',
      `
        <div class="form-grid">
          <label style="grid-column:span 2">
            待办内容 <span style="color:#ef4444">*</span>
            <input name="content" required placeholder="例如：准备下周家长会发言 PPT 与学生考情大表" />
          </label>
          <label>
            所属四象限
            <select name="quadrant">
              <option value="紧急重要" selected>重要且紧急（必须优先做）</option>
              <option value="重要不紧急">重要不紧急（早规划早防范）</option>
              <option value="紧急不重要">紧急不重要（快速完成）</option>
              <option value="不重要不紧急">不重要不紧急（闲暇整理）</option>
            </select>
          </label>
          <label>
            优先级
            <select name="priority">
              <option value="高" selected>高</option>
              <option value="中">中</option>
              <option value="低">低</option>
            </select>
          </label>
          <label style="grid-column:span 2">
            截止日期
            <input name="due_date" type="date" value="${today()}" />
          </label>
        </div>
      `,
      async data => {
        const content = String(data.get('content') || '').trim();
        const quadrant = String(data.get('quadrant') || '紧急重要');
        const priority = String(data.get('priority') || '高');
        const due_date = String(data.get('due_date') || today());

        await state.db.execute(
          'INSERT INTO todos(id,content,priority,quadrant,due_date,done) VALUES(?,?,?,?,?,?)',
          [uid('todo'), content, priority, quadrant, due_date, 0]
        );

        await state.refresh();
        state.showToast('待办已添加');
        onUpdate();
      }
    );
  });

  // 待办完成状态勾选
  document.querySelectorAll<HTMLInputElement>('[data-toggle-todo]').forEach(chk => {
    chk.onchange = async () => {
      const isDone = chk.checked ? 1 : 0;
      await state.db.execute('UPDATE todos SET done = ? WHERE id = ?', [isDone, chk.dataset.toggleTodo!]);
      await state.refresh();
      onUpdate();
    };
  });

  // 删除待办
  document.querySelectorAll<HTMLElement>('[data-del-todo]').forEach(btn => {
    btn.onclick = async () => {
      await state.db.execute('DELETE FROM todos WHERE id = ?', [btn.dataset.delTodo!]);
      await state.refresh();
      onUpdate();
    };
  });

  // 新增工作日记
  document.querySelector('#btn-add-log')?.addEventListener('click', () => {
    showModal(
      '记录今日工作反思随笔',
      `
        <div class="form-grid">
          <label>
            日期
            <input name="date" type="date" value="${today()}" />
          </label>
          <label>
            投入工时 (小时)
            <input name="hours" type="number" step="0.5" value="8.0" />
          </label>
          <label>
            今日心情 / 状态
            <select name="mood">
              <option value="充实" selected>充实从容</option>
              <option value="愉悦">愉悦欣慰</option>
              <option value="忙碌">忙碌有序</option>
              <option value="反思">深刻反思</option>
            </select>
          </label>
          <label style="grid-column:span 2">
            今日工作纪实与班级动态 <span style="color:#ef4444">*</span>
            <textarea name="content" rows="4" style="width:100%;margin-top:6px;border:1px solid #cbd5e1;border-radius:8px;padding:8px" required placeholder="记录今日班级重点工作落实情况、课堂纪律、巡视发现或师生交流心得..."></textarea>
          </label>
          <label style="grid-column:span 2">
            明日工作展望与育人反思
            <textarea name="reflection" rows="2" style="width:100%;margin-top:6px;border:1px solid #cbd5e1;border-radius:8px;padding:8px" placeholder="明日需要重点关注的学生或跟进的工作提醒..."></textarea>
          </label>
        </div>
      `,
      async data => {
        const date = String(data.get('date') || today());
        const hours = Number(data.get('hours') || 8);
        const mood = String(data.get('mood') || '充实');
        const content = String(data.get('content') || '').trim();
        const reflection = String(data.get('reflection') || '').trim();

        await state.db.execute(
          'INSERT INTO logs(id,date,content,hours,mood,reflection) VALUES(?,?,?,?,?,?)',
          [uid('log'), date, content, hours, mood, reflection]
        );

        await state.refresh();
        state.showToast('工作日记已保存');
        onUpdate();
      }
    );
  });

  // 删除日志
  document.querySelectorAll<HTMLElement>('[data-del-log]').forEach(btn => {
    btn.onclick = async () => {
      if (confirm('确认删除该条工作日志吗？')) {
        await state.db.execute('DELETE FROM logs WHERE id = ?', [btn.dataset.delLog!]);
        await state.refresh();
        state.showToast('日记已删除');
        onUpdate();
      }
    };
  });
}

/**
 * 日历与学期假期倒计时组件 (Calendar & Countdown)
 */
import { AppState, esc, uid, today } from '../../services/state';
import { showModal } from './Modal';
import { Icons } from '../../icons';

let currentYear = 2026;
let currentMonth = 3; // 1-12

export function renderCalendarView(): string {
  const state = AppState.get();
  const holidays = state.cache.holidays || [];

  // 计算本月日历
  const firstDayOfWeek = new Date(currentYear, currentMonth - 1, 1).getDay(); // 0(Sun) - 6(Sat)
  const offset = (firstDayOfWeek + 6) % 7; // 转换为周一为 0
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();

  // 倒计时计算（针对高考/期末等节点）
  const t = new Date().getTime();
  const countCards = holidays
    .map(h => {
      const targetTime = new Date(h.date).getTime();
      const diffDays = Math.ceil((targetTime - t) / (1000 * 60 * 60 * 24));
      return { id: h.id, name: h.name, date: h.date, icon: h.icon, type: h.type, diffDays };
    })
    .filter(h => h.diffDays >= 0)
    .sort((a, b) => a.diffDays - b.diffDays)
    .slice(0, 4);

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">总览 / 日历假期</p>
        <h1>校历安排与大考倒计时</h1>
        <p class="muted">查看本月日程安排、法定节假日与重要考试倒计时牌。</p>
      </div>
      <div class="title-actions">
        <button class="primary" id="btn-add-calendar-event" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 添加校历安排</button>
      </div>
    </div>

    <!-- 倒计时里程碑大卡片 -->
    <div class="stats-grid compact">
      ${
        countCards.length === 0
          ? `<div class="stat"><small>重要日程</small><strong>0</strong><em>暂无临近事件</em><span class="dot blue"></span></div>`
          : countCards
              .map((c, i) => `
                <div class="stat">
                  <small>${esc(c.name)} (${esc(c.date)})</small>
                  <strong style="color:${c.diffDays <= 7 ? '#dc2626' : 'var(--primary)'}">
                    ${c.diffDays === 0 ? '今日举行' : `倒计时 ${c.diffDays} 天`}
                  </strong>
                  <em>${esc(c.type || '重要节点')}</em>
                  <span class="dot ${['blue', 'purple', 'orange', 'green'][i % 4]}"></span>
                </div>
              `)
              .join('')
      }
    </div>

    <div style="display:grid;grid-template-columns:1.6fr 1fr;gap:20px;margin-top:20px">
      <!-- 月历主体 -->
      <article class="card">
        <div class="card-head">
          <div style="display:flex;align-items:center;gap:12px">
            <h3 style="font-size:16px">${currentYear} 年 ${currentMonth} 月</h3>
            <div style="display:flex;gap:6px">
              <button class="outline" style="padding:3px 8px;font-size:11px" id="btn-cal-prev">上个月</button>
              <button class="outline" style="padding:3px 8px;font-size:11px" id="btn-cal-today">今日</button>
              <button class="outline" style="padding:3px 8px;font-size:11px" id="btn-cal-next">下个月</button>
            </div>
          </div>
        </div>

        <div class="calendar">
          <div class="week">
            ${['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map(x => `<b>${x}</b>`).join('')}
          </div>
          <div class="days">
            ${Array.from({ length: offset }, () => `<div class="day" style="opacity:0.3;background:#fafafa"></div>`).join('')}
            ${Array.from({ length: daysInMonth }, (_, i) => {
              const d = i + 1;
              const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
              const isToday = dateStr === today();
              const events = holidays.filter(h => h.date === dateStr);

              return `
                <div class="day ${isToday ? 'today' : ''}">
                  <b>${d}</b>
                  ${events.map(e => `<small class="event">${esc(e.name)}</small>`).join('')}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </article>

      <!-- 校历事件清单 -->
      <article class="card">
        <div class="card-head">
          <h3 style="font-size:15px">本学期校历与大考节点清单</h3>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;max-height:60vh;overflow-y:auto">
          ${
            holidays.length === 0
              ? `<div class="empty">暂无校历安排</div>`
              : holidays
                  .map(h => `
                    <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px">
                      <div style="display:flex;align-items:center;gap:10px">
                        <span class="avatar mini" style="background:#eff6ff;color:#2563eb;width:32px;height:32px;display:grid;place-items:center;border-radius:8px">${Icons.Calendar({ size: 16 })}</span>
                        <div>
                          <b style="font-size:14px">${esc(h.name)}</b>
                          <small style="color:#64748b;display:block;margin-top:2px">${esc(h.date)} &nbsp;·&nbsp; ${esc(h.type || '重要事件')}</small>
                        </div>
                      </div>
                      <button class="icon-btn danger-text" data-del-holiday="${h.id}" title="删除" style="padding:4px">${Icons.Trash({ size: 14, color: '#dc2626' })}</button>
                    </div>
                  `)
                  .join('')
          }
        </div>
      </article>
    </div>
  `;
}

export function bindCalendarEvents(onUpdate: () => void): void {
  const state = AppState.get();

  // 上下月切换
  document.querySelector('#btn-cal-prev')?.addEventListener('click', () => {
    if (currentMonth === 1) {
      currentMonth = 12;
      currentYear--;
    } else {
      currentMonth--;
    }
    onUpdate();
  });

  document.querySelector('#btn-cal-next')?.addEventListener('click', () => {
    if (currentMonth === 12) {
      currentMonth = 1;
      currentYear++;
    } else {
      currentMonth++;
    }
    onUpdate();
  });

  document.querySelector('#btn-cal-today')?.addEventListener('click', () => {
    const now = new Date();
    currentYear = now.getFullYear();
    currentMonth = now.getMonth() + 1;
    onUpdate();
  });

  // 新增安排
  document.querySelector('#btn-add-calendar-event')?.addEventListener('click', () => {
    showModal(
      '添加校历安排或大考节点',
      `
        <div class="form-grid">
          <label style="grid-column:span 2">
            安排名称 / 考试主题 <span style="color:#ef4444">*</span>
            <input name="name" required placeholder="例如：高考第二次模拟考试 / 春季研学活动" />
          </label>
          <label>
            举行日期 <span style="color:#ef4444">*</span>
            <input name="date" type="date" value="${today()}" required />
          </label>
          <label>
            类型标签
            <select name="type">
              <option value="核心大考" selected>核心大考（中高考/模拟考）</option>
              <option value="学期节点">学期节点（开学/放假/期中）</option>
              <option value="法定节假日">法定节假日</option>
              <option value="班级活动">班级特色活动</option>
            </select>
          </label>
        </div>
      `,
      async data => {
        const name = String(data.get('name') || '').trim();
        const date = String(data.get('date') || today());
        const type = String(data.get('type') || '核心大考');
        const icon = 'calendar';

        await state.db.execute('INSERT INTO holidays(id,name,date,icon,type) VALUES(?,?,?,?,?)', [
          uid('hl'), name, date, icon, type
        ]);

        await state.refresh();
        state.showToast('日程安排已添加');
        onUpdate();
      }
    );
  });

  // 删除日程
  document.querySelectorAll<HTMLElement>('[data-del-holiday]').forEach(btn => {
    btn.onclick = async () => {
      if (confirm('确认删除该日程安排吗？')) {
        await state.db.execute('DELETE FROM holidays WHERE id = ?', [btn.dataset.delHoliday!]);
        await state.refresh();
        state.showToast('安排已删除');
        onUpdate();
      }
    };
  });
}

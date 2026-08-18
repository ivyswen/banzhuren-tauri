/**
 * 家校沟通管理组件 (Home-School Communication)
 */
import { AppState, esc, uid, today } from '../../services/state';
import { showModal } from '../common/Modal';
import { Icons } from '../../icons';

export function renderCommunicationView(): string {
  const state = AppState.get();
  const comms = state.cache.communications || [];
  const students = state.cache.students || [];

  const needFollowup = comms.filter(c => c.status === '需跟进');

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">家校 / 家校沟通</p>
        <h1>家校沟通协同</h1>
        <p class="muted">电访、面谈、微信家访记录留档，重点诉求与待跟进事项闭环管理。</p>
      </div>
      <div class="title-actions">
        <button class="primary" id="btn-add-comm" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 新增沟通记录</button>
      </div>
    </div>

    <!-- 顶部状态栏 -->
    <div class="stats-grid compact">
      <div class="stat">
        <small>累计沟通总次数</small>
        <strong>${comms.length} 次</strong>
        <em>全学期家校联系</em>
        <span class="dot blue"></span>
      </div>
      <div class="stat">
        <small>待跟进/回访事项</small>
        <strong style="color:${needFollowup.length > 0 ? '#f59e0b' : '#16a34a'}">${needFollowup.length} 项</strong>
        <em>需在预定时间回访</em>
        <span class="dot ${needFollowup.length > 0 ? 'orange' : 'green'}"></span>
      </div>
      <div class="stat">
        <small>电话与面谈深入沟通</small>
        <strong>${comms.filter(c => c.method === '电话沟通' || c.method === '家长面谈').length} 次</strong>
        <em>深度家校互动</em>
        <span class="dot purple"></span>
      </div>
      <div class="stat">
        <small>覆盖学生人数</small>
        <strong>${new Set(comms.map(c => c.student_id)).size} 人</strong>
        <em>班级学生覆盖率</em>
        <span class="dot teal"></span>
      </div>
    </div>

    <!-- 待跟进事项提醒卡片 -->
    ${
      needFollowup.length > 0
        ? `
          <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:14px 18px;margin-top:16px">
            <b style="color:#b45309;font-size:14px;display:flex;align-items:center;gap:5px;margin-bottom:8px">${Icons.Alert({ size: 15, color: '#b45309' })} 重点待回访事项 (${needFollowup.length}项)：</b>
            <div style="display:flex;flex-direction:column;gap:6px">
              ${needFollowup
                .map(c => {
                  const s = students.find(x => x.id === c.student_id);
                  return `
                    <div style="display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#78350f">
                      <span>• <b>${esc(s?.name || c.student_id)}</b> 的家长：${esc(c.followup || c.content)}</span>
                      <button class="outline" style="padding:2px 8px;font-size:11px" data-mark-comm-done="${c.id}">标记已完成回访</button>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        `
        : ''
    }

    <!-- 沟通明细列表 -->
    <div class="table-wrap card" style="margin-top:20px">
      <table>
        <thead>
          <tr>
            <th>学生姓名</th>
            <th>沟通日期</th>
            <th>方式</th>
            <th>沟通核心内容与家长反馈</th>
            <th>后续跟进要点</th>
            <th>状态</th>
            <th style="text-align:right">操作</th>
          </tr>
        </thead>
        <tbody>
          ${
            comms.length === 0
              ? `<tr><td colspan="7" class="empty">暂无沟通记录</td></tr>`
              : comms
                  .map(c => {
                    const st = students.find(s => s.id === c.student_id);
                    return `
                      <tr>
                        <td>
                          <b>${esc(st?.name || c.student_id)}</b>
                          <small style="color:#94a3b8;display:block">${esc(st?.parent || '家长')}</small>
                        </td>
                        <td>${esc(c.date)}</td>
                        <td><span class="badge info">${esc(c.method)}</span></td>
                        <td style="max-width:320px;white-space:normal;font-size:13px;line-height:1.5;color:#334155">${esc(c.content)}</td>
                        <td style="font-size:12px;color:#d97706">${esc(c.followup || '-')}</td>
                        <td>
                          <span class="badge ${c.status === '需跟进' ? 'warn' : 'success'}">${esc(c.status)}</span>
                        </td>
                        <td style="text-align:right">
                          <button class="outline" style="padding:4px 8px;font-size:11px" data-toggle-comm="${c.id}">
                            ${c.status === '需跟进' ? '办结' : '标记需跟进'}
                          </button>
                          <button class="icon-btn danger-text" data-del-comm="${c.id}" title="删除记录" style="padding:4px">${Icons.Trash({ size: 14, color: '#dc2626' })}</button>
                        </td>
                      </tr>
                    `;
                  })
                  .join('')
          }
        </tbody>
      </table>
    </div>
  `;
}

export function bindCommunicationEvents(onUpdate: () => void): void {
  const state = AppState.get();
  const students = state.activeClassStudents();

  // 添加沟通记录
  document.querySelector('#btn-add-comm')?.addEventListener('click', () => {
    showModal(
      '新增家校沟通记录',
      `
        <div class="form-grid">
          <label style="grid-column:span 2">
            学生对象 <span style="color:#ef4444">*</span>
            <select name="student_id" required>
              ${students.map(s => `<option value="${s.id}">${esc(s.name)} (${esc(s.parent || '家长')}: ${esc(s.phone || '无电话')})</option>`).join('')}
            </select>
          </label>
          <label>
            沟通方式
            <select name="method">
              <option value="电话沟通" selected>电话沟通</option>
              <option value="家长面谈">家长来校面谈</option>
              <option value="微信沟通">微信留言/在线沟通</option>
              <option value="实地上门家访">实地上门家访</option>
            </select>
          </label>
          <label>
            沟通日期
            <input name="date" type="date" value="${today()}" />
          </label>
          <label>
            跟进状态
            <select name="status">
              <option value="已反馈" selected>已反馈办结</option>
              <option value="需跟进">需后续回访跟进</option>
            </select>
          </label>
          <label>
            后续跟进计划（选填）
            <input name="followup" placeholder="例如：两周后回访月考复习状态" />
          </label>
          <label style="grid-column:span 2">
            沟通核心内容、家长反馈及共识 <span style="color:#ef4444">*</span>
            <textarea name="content" rows="4" style="width:100%;margin-top:6px;border:1px solid #cbd5e1;border-radius:8px;padding:8px" required placeholder="请记录向家长反馈的学生在校表现、家长提出的诉求以及双方达成的教育共识..."></textarea>
          </label>
        </div>
      `,
      async data => {
        const student_id = String(data.get('student_id') || '');
        const method = String(data.get('method') || '电话沟通');
        const date = String(data.get('date') || today());
        const status = String(data.get('status') || '已反馈');
        const followup = String(data.get('followup') || '已完成');
        const content = String(data.get('content') || '').trim();

        await state.db.execute(
          'INSERT INTO communications(id,student_id,date,method,content,followup,status) VALUES(?,?,?,?,?,?,?)',
          [uid('cm'), student_id, date, method, content, followup, status]
        );

        await state.refresh();
        state.showToast('家校沟通记录已录入');
        onUpdate();
      }
    );
  });

  // 状态切换
  document.querySelectorAll<HTMLElement>('[data-toggle-comm]').forEach(btn => {
    btn.onclick = async () => {
      const commId = btn.dataset.toggleComm!;
      const c = (state.cache.communications || []).find(x => x.id === commId);
      if (!c) return;
      const newStatus = c.status === '需跟进' ? '已反馈' : '需跟进';
      await state.db.execute('UPDATE communications SET status = ? WHERE id = ?', [newStatus, commId]);
      await state.refresh();
      state.showToast(`状态已更新为：${newStatus}`);
      onUpdate();
    };
  });

  // 标记完成回访
  document.querySelectorAll<HTMLElement>('[data-mark-comm-done]').forEach(btn => {
    btn.onclick = async () => {
      await state.db.execute('UPDATE communications SET status = ? WHERE id = ?', ['已反馈', btn.dataset.markCommDone!]);
      await state.refresh();
      state.showToast('已办结该跟进事项');
      onUpdate();
    };
  });

  // 删除
  document.querySelectorAll<HTMLElement>('[data-del-comm]').forEach(btn => {
    btn.onclick = async () => {
      if (confirm('确认删除该条沟通记录吗？')) {
        await state.db.execute('DELETE FROM communications WHERE id = ?', [btn.dataset.delComm!]);
        await state.refresh();
        state.showToast('记录已删除');
        onUpdate();
      }
    };
  });
}

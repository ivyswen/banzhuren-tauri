/**
 * 请假管理组件 (Leave Management)
 */
import { AppState, esc, uid, today } from '../../services/state';
import { showModal } from '../common/Modal';
import { Icons } from '../../icons';

export function renderLeaveView(): string {
  const state = AppState.get();
  const leaves = state.cache.leaves || [];
  const students = state.cache.students || [];

  // 今日请假人员
  const t = today();
  const todayLeaves = leaves.filter(l => l.start_date <= t && l.end_date >= t && l.status === '已批准');
  const pendingLeaves = leaves.filter(l => l.status === '待审批');

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">教学 / 请假管理</p>
        <h1>请假管理</h1>
        <p class="muted">学生事假/病假申请录入、请假审批流转与今日离校考勤联动。</p>
      </div>
      <div class="title-actions">
        <button class="primary" id="btn-add-leave" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 录入请假申请</button>
      </div>
    </div>

    <!-- 状态看板 -->
    <div class="stats-grid compact">
      <div class="stat">
        <small>今日离校请假学生</small>
        <strong style="color:${todayLeaves.length > 0 ? '#ef4444' : '#15803d'}">${todayLeaves.length} 人</strong>
        <em>实时考勤同步</em>
        <span class="dot ${todayLeaves.length > 0 ? 'red' : 'green'}"></span>
      </div>
      <div class="stat">
        <small>待处理审批申请</small>
        <strong style="color:${pendingLeaves.length > 0 ? '#f59e0b' : '#64748b'}">${pendingLeaves.length} 单</strong>
        <em>需班主任核验</em>
        <span class="dot ${pendingLeaves.length > 0 ? 'orange' : 'teal'}"></span>
      </div>
      <div class="stat">
        <small>学期累计病假</small>
        <strong>${leaves.filter(l => l.type === '病假').length}</strong>
        <em>人次</em>
        <span class="dot purple"></span>
      </div>
      <div class="stat">
        <small>学期累计事假/公假</small>
        <strong>${leaves.filter(l => l.type !== '病假').length}</strong>
        <em>人次</em>
        <span class="dot blue"></span>
      </div>
    </div>

    <!-- 今日请假学生快速通知横幅 -->
    ${
      todayLeaves.length > 0
        ? `
          <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:12px 18px;margin-top:16px;display:flex;align-items:center;gap:12px">
            <span style="display:flex;align-items:center">${Icons.Alert({ size: 18, color: '#dc2626' })}</span>
            <div style="flex:1;font-size:13px;color:#991b1b">
              <b>今日在册请假名单：</b>
              ${todayLeaves
                .map(l => {
                  const s = students.find(x => x.id === l.student_id);
                  return `<span class="badge danger" style="margin-left:6px">${esc(s?.name || l.student_id)} (${esc(l.type)}: ${esc(l.reason)})</span>`;
                })
                .join('')}
            </div>
          </div>
        `
        : ''
    }

    <!-- 请假记录总表 -->
    <div class="table-wrap card" style="margin-top:20px">
      <table>
        <thead>
          <tr>
            <th>学生姓名</th>
            <th>请假类型</th>
            <th>起始日期</th>
            <th>结束日期</th>
            <th>事由说明</th>
            <th>当前状态</th>
            <th style="text-align:right">审批与流转操作</th>
          </tr>
        </thead>
        <tbody>
          ${
            leaves.length === 0
              ? `<tr><td colspan="7" class="empty">暂无请假记录</td></tr>`
              : leaves
                  .map(l => {
                    const st = students.find(s => s.id === l.student_id);
                    const statusBadge =
                      l.status === '已批准'
                        ? '<span class="badge success">已批准</span>'
                        : l.status === '待审批'
                        ? '<span class="badge warn">待审批</span>'
                        : l.status === '已销假'
                        ? '<span class="badge info">已销假</span>'
                        : '<span class="badge danger">已驳回</span>';

                    return `
                      <tr>
                        <td>
                          <b>${esc(st?.name || l.student_id)}</b>
                          <small style="color:#94a3b8;display:block">${esc(st?.student_no || '')}</small>
                        </td>
                        <td><span class="badge ${l.type === '病假' ? 'danger' : 'info'}">${esc(l.type)}</span></td>
                        <td>${esc(l.start_date)}</td>
                        <td>${esc(l.end_date)}</td>
                        <td style="max-width:260px;white-space:normal;font-size:12px;color:#475569">${esc(l.reason)}</td>
                        <td>${statusBadge}</td>
                        <td style="text-align:right">
                          ${
                            l.status === '待审批'
                              ? `
                                <button class="primary" style="padding:4px 8px;font-size:11px" data-approve-leave="${l.id}">批准</button>
                                <button class="outline" style="padding:4px 8px;font-size:11px" data-reject-leave="${l.id}">驳回</button>
                              `
                              : l.status === '已批准'
                              ? `
                                <button class="outline" style="padding:4px 8px;font-size:11px" data-finish-leave="${l.id}">确认销假</button>
                              `
                              : `<span style="font-size:12px;color:#94a3b8">流程已办结</span>`
                          }
                          <button class="icon-btn danger-text" data-del-leave="${l.id}" title="删除记录" style="padding:4px">${Icons.Trash({ size: 14, color: '#dc2626' })}</button>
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

export function bindLeaveEvents(onUpdate: () => void): void {
  const state = AppState.get();
  const students = state.activeClassStudents();

  // 新增请假申请
  document.querySelector('#btn-add-leave')?.addEventListener('click', () => {
    showModal(
      '录入学生请假申请',
      `
        <div class="form-grid">
          <label style="grid-column:span 2">
            请假学生 <span style="color:#ef4444">*</span>
            <select name="student_id" required>
              ${students.map(s => `<option value="${s.id}">${esc(s.name)} (${esc(s.student_no)})</option>`).join('')}
            </select>
          </label>
          <label>
            请假类型
            <select name="type">
              <option value="病假" selected>病假（遵医嘱）</option>
              <option value="事假">事假（家庭事务）</option>
              <option value="公假">公假（比赛/活动）</option>
            </select>
          </label>
          <label>
            审批状态
            <select name="status">
              <option value="已批准" selected>已批准（直接准假）</option>
              <option value="待审批">待审批（留档复核）</option>
            </select>
          </label>
          <label>
            起始日期
            <input name="start_date" type="date" value="${today()}" required />
          </label>
          <label>
            结束日期
            <input name="end_date" type="date" value="${today()}" required />
          </label>
          <label style="grid-column:span 2">
            请假事由与家长告知说明 <span style="color:#ef4444">*</span>
            <input name="reason" required placeholder="例如：突发急性胃肠炎就医，已电话与家长张先生确认。" />
          </label>
        </div>
      `,
      async data => {
        const student_id = String(data.get('student_id') || '');
        const type = String(data.get('type') || '病假');
        const status = String(data.get('status') || '已批准');
        const start_date = String(data.get('start_date') || today());
        const end_date = String(data.get('end_date') || today());
        const reason = String(data.get('reason') || '').trim();

        await state.db.execute(
          'INSERT INTO leaves(id,student_id,type,start_date,end_date,reason,status) VALUES(?,?,?,?,?,?,?)',
          [uid('lv'), student_id, type, start_date, end_date, reason, status]
        );

        await state.refresh();
        state.showToast('请假单已录入');
        onUpdate();
      }
    );
  });

  // 批准
  document.querySelectorAll<HTMLElement>('[data-approve-leave]').forEach(btn => {
    btn.onclick = async () => {
      await state.db.execute('UPDATE leaves SET status = ? WHERE id = ?', ['已批准', btn.dataset.approveLeave!]);
      await state.refresh();
      state.showToast('已批准请假');
      onUpdate();
    };
  });

  // 驳回
  document.querySelectorAll<HTMLElement>('[data-reject-leave]').forEach(btn => {
    btn.onclick = async () => {
      await state.db.execute('UPDATE leaves SET status = ? WHERE id = ?', ['已驳回', btn.dataset.rejectLeave!]);
      await state.refresh();
      state.showToast('已驳回请假');
      onUpdate();
    };
  });

  // 销假
  document.querySelectorAll<HTMLElement>('[data-finish-leave]').forEach(btn => {
    btn.onclick = async () => {
      await state.db.execute('UPDATE leaves SET status = ? WHERE id = ?', ['已销假', btn.dataset.finishLeave!]);
      await state.refresh();
      state.showToast('已确认销假返校');
      onUpdate();
    };
  });

  // 删除
  document.querySelectorAll<HTMLElement>('[data-del-leave]').forEach(btn => {
    btn.onclick = async () => {
      if (confirm('确认删除该请假记录吗？')) {
        await state.db.execute('DELETE FROM leaves WHERE id = ?', [btn.dataset.delLeave!]);
        await state.refresh();
        state.showToast('记录已删除');
        onUpdate();
      }
    };
  });
}

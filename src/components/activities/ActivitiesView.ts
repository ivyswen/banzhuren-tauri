/**
 * 德育活动管理组件 (Moral Education & Activities)
 */
import { AppState, esc, uid, today } from '../../services/state';
import { showModal } from '../common/Modal';
import { Icons } from '../../icons';

export function renderActivitiesView(): string {
  const state = AppState.get();
  const activities = state.cache.activities || [];

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">班级 / 德育活动</p>
        <h1>德育活动管理</h1>
        <p class="muted">主题班会教案纪要、集体研学文体活动策划与班级荣誉荣誉墙。</p>
      </div>
      <div class="title-actions">
        <button class="primary" id="btn-add-activity" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 策划/记录新活动</button>
      </div>
    </div>

    <!-- 顶部统计 -->
    <div class="stats-grid compact">
      <div class="stat">
        <small>学期主题班会</small>
        <strong>${activities.filter(a => a.type === '主题班会').length} 场</strong>
        <em>思政德育主阵地</em>
        <span class="dot blue"></span>
      </div>
      <div class="stat">
        <small>文体与社会实践</small>
        <strong>${activities.filter(a => a.type !== '主题班会').length} 次</strong>
        <em>研学、拔河、文艺</em>
        <span class="dot green"></span>
      </div>
      <div class="stat">
        <small>筹备与进行中</small>
        <strong>${activities.filter(a => a.status === '筹备中').length} 项</strong>
        <em>近期重点活动</em>
        <span class="dot orange"></span>
      </div>
      <div class="stat">
        <small>圆满办结归档</small>
        <strong>${activities.filter(a => a.status === '已完成').length} 场</strong>
        <em>已沉淀纪要总结</em>
        <span class="dot purple"></span>
      </div>
    </div>

    <!-- 活动列表 -->
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:20px">
      ${
        activities.length === 0
          ? `<div class="card empty" style="grid-column:span 2">暂无德育活动记录，点击右上角快速添加</div>`
          : activities
              .map(a => `
                <article class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px">
                  <div>
                    <div class="card-head" style="margin-bottom:6px">
                      <div style="display:flex;align-items:center;gap:8px">
                        <span class="badge ${a.type === '主题班会' ? 'info' : 'success'}">${esc(a.type)}</span>
                        <h3 style="font-size:16px;margin:0">${esc(a.name)}</h3>
                      </div>
                      <span class="badge ${a.status === '已完成' ? 'success' : 'warn'}">${esc(a.status)}</span>
                    </div>

                    <div style="font-size:12px;color:#64748b;margin:6px 0 10px;display:flex;gap:16px">
                      <span>日期：${esc(a.date)}</span>
                      <span>地点：${esc(a.location || '教室')}</span>
                      <span>主持/负责：${esc(a.leader || '班主任')}</span>
                    </div>

                    <div style="background:#f8fafc;border:1px solid #edf2f7;border-radius:8px;padding:10px 12px;font-size:13px;color:#334155;line-height:1.6">
                      <b>活动纪要与总结：</b><br>
                      ${esc(a.summary || '暂无总结内容。')}
                    </div>
                  </div>

                  <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #f1f5f9;padding-top:10px;margin-top:4px">
                    <span style="font-size:12px;color:#94a3b8">参与对象：${esc(a.students || '全班学生')}</span>
                    <div style="display:flex;gap:8px">
                      <button class="outline" data-toggle-act-status="${a.id}">
                        ${a.status === '已完成' ? '标记为筹备中' : '标记为已完成'}
                      </button>
                      <button class="icon-btn danger-text" data-del-act="${a.id}" title="删除记录" style="padding:4px">${Icons.Trash({ size: 14, color: '#dc2626' })}</button>
                    </div>
                  </div>
                </article>
              `)
              .join('')
      }
    </div>
  `;
}

export function bindActivitiesEvents(onUpdate: () => void): void {
  const state = AppState.get();

  // 添加活动
  document.querySelector('#btn-add-activity')?.addEventListener('click', () => {
    showModal(
      '策划 / 记录德育活动',
      `
        <div class="form-grid">
          <label style="grid-column:span 2">
            活动名称 / 班会主题 <span style="color:#ef4444">*</span>
            <input name="name" required placeholder="例如：“决战高考 · 逐梦远航”百日誓师主题班会" />
          </label>
          <label>
            活动类型
            <select name="type">
              <option value="主题班会" selected>主题班会</option>
              <option value="文体活动">文体活动（体育节/拔河等）</option>
              <option value="社会实践">社会实践（研学/志愿服务）</option>
              <option value="安全教育">安全主题教育</option>
              <option value="家校活动">家校共育活动</option>
            </select>
          </label>
          <label>
            活动状态
            <select name="status">
              <option value="已完成" selected>已完成（录入纪要归档）</option>
              <option value="筹备中">筹备中（待举行）</option>
            </select>
          </label>
          <label>
            举行日期
            <input name="date" type="date" value="${today()}" />
          </label>
          <label>
            举行地点
            <input name="location" placeholder="例如：启明楼 302 / 学校大礼堂" />
          </label>
          <label>
            主持学生 / 负责人
            <input name="leader" placeholder="例如：班长与学习委员" />
          </label>
          <label>
            参与人员
            <input name="students" value="全班同学" />
          </label>
          <label style="grid-column:span 2">
            活动过程纪要与反思总结 <span style="color:#ef4444">*</span>
            <textarea name="summary" rows="4" style="width:100%;margin-top:6px;border:1px solid #cbd5e1;border-radius:8px;padding:8px" required placeholder="请简要记录班会或活动核心流程、学生反馈以及班级凝聚力变化总结..."></textarea>
          </label>
        </div>
      `,
      async data => {
        const name = String(data.get('name') || '').trim();
        const type = String(data.get('type') || '主题班会');
        const status = String(data.get('status') || '已完成');
        const date = String(data.get('date') || today());
        const location = String(data.get('location') || '教室');
        const leader = String(data.get('leader') || '班主任');
        const students = String(data.get('students') || '全班同学');
        const summary = String(data.get('summary') || '').trim();

        await state.db.execute(
          'INSERT INTO activities(id,name,type,date,status,leader,students,summary,location) VALUES(?,?,?,?,?,?,?,?,?)',
          [uid('act'), name, type, date, status, leader, students, summary, location]
        );

        await state.refresh();
        state.showToast('活动记录已保存');
        onUpdate();
      }
    );
  });

  // 状态切换
  document.querySelectorAll<HTMLElement>('[data-toggle-act-status]').forEach(btn => {
    btn.onclick = async () => {
      const actId = btn.dataset.toggleActStatus!;
      const act = (state.cache.activities || []).find(a => a.id === actId);
      if (!act) return;
      const newStatus = act.status === '已完成' ? '筹备中' : '已完成';
      await state.db.execute('UPDATE activities SET status = ? WHERE id = ?', [newStatus, actId]);
      await state.refresh();
      state.showToast(`状态已更新为：${newStatus}`);
      onUpdate();
    };
  });

  // 删除
  document.querySelectorAll<HTMLElement>('[data-del-act]').forEach(btn => {
    btn.onclick = async () => {
      if (confirm('确认删除该活动记录吗？')) {
        await state.db.execute('DELETE FROM activities WHERE id = ?', [btn.dataset.delAct!]);
        await state.refresh();
        state.showToast('记录已删除');
        onUpdate();
      }
    };
  });
}

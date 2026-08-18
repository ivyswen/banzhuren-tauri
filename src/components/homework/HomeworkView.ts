/**
 * 作业管理组件 (Homework Management)
 */
import { AppState, esc, uid, today } from '../../services/state';
import { showModal } from '../common/Modal';
import { Icons } from '../../icons';

export function renderHomeworkView(): string {
  const state = AppState.get();
  const homeworkList = state.cache.homework || [];
  const currentClassStudents = state.activeClassStudents();

  // 汇总统计
  const totalHw = homeworkList.length;
  let totalSubmitted = 0;
  let totalMissing = 0;

  homeworkList.forEach(hw => {
    try {
      const sub = JSON.parse(hw.submitted || '[]');
      const mis = JSON.parse(hw.missing || '[]');
      totalSubmitted += sub.length;
      totalMissing += mis.length;
    } catch {}
  });

  const rate = totalSubmitted + totalMissing > 0 
    ? Math.round((totalSubmitted / (totalSubmitted + totalMissing)) * 100) 
    : 100;

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">教学 / 作业管理</p>
        <h1>作业管理</h1>
        <p class="muted">全班作业布置、提交与批改打卡、完成率统计与未交催交。</p>
      </div>
      <div class="title-actions">
        <button class="primary" id="btn-add-homework" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 布置新作业</button>
      </div>
    </div>

    <!-- 顶部统计栏 -->
    <div class="stats-grid compact">
      <div class="stat">
        <small>累计布置作业</small>
        <strong>${totalHw}</strong>
        <em>全学期记录</em>
        <span class="dot blue"></span>
      </div>
      <div class="stat">
        <small>平均收缴完成率</small>
        <strong>${rate}%</strong>
        <em>准时交作业比例</em>
        <span class="dot green"></span>
      </div>
      <div class="stat">
        <small>累计提交人次</small>
        <strong>${totalSubmitted}</strong>
        <em>人次已批改</em>
        <span class="dot purple"></span>
      </div>
      <div class="stat">
        <small>待补交人次</small>
        <strong>${totalMissing}</strong>
        <em>未按时提交</em>
        <span class="dot ${totalMissing > 0 ? 'orange' : 'teal'}"></span>
      </div>
    </div>

    <!-- 作业列表卡片 -->
    <div style="display:flex;flex-direction:column;gap:16px">
      ${
        homeworkList.length === 0
          ? `<div class="card empty">当前班级暂无作业记录，点击右上角「发布新作业」开始布置</div>`
          : homeworkList
              .map(hw => {
                let submittedArr: string[] = [];
                let excellentArr: string[] = [];
                try {
                  submittedArr = JSON.parse(hw.submitted || '[]');
                  excellentArr = JSON.parse(hw.excellent || '[]');
                } catch {
                  submittedArr = [];
                  excellentArr = [];
                }

                // 如果未初始化学生列表，默认以当前全班为基准
                const totalCount = currentClassStudents.length || 1;
                const subCount = submittedArr.length;
                const pct = Math.min(100, Math.round((subCount / totalCount) * 100));

                const excellentList = excellentArr;
                const missingList = currentClassStudents.filter(s => !submittedArr.includes(s.id)).map(s => s.id);

                return `
                  <article class="card" style="display:flex;flex-direction:column;gap:14px">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start">
                      <div>
                        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
                          <span class="badge info">${esc(hw.subject)}</span>
                          <b style="font-size:16px;color:#1e293b">${esc(hw.title)}</b>
                        </div>
                        <div style="font-size:13px;color:#64748b">
                          <span>截止：<b>${esc(hw.deadline || '今日晚修')}</b></span>
                          <span style="margin-left:14px">布置日期：${esc(hw.date)}</span>
                        </div>
                      </div>

                      <div style="display:flex;align-items:center;gap:12px">
                        <span style="font-size:13px;color:#475569">
                          收缴率：<b style="color:var(--primary)">${subCount}</b> / ${totalCount} (${pct}%)
                        </span>
                        <button class="outline" data-check-hw="${hw.id}">登记批改 / 收缴打卡</button>
                        <button class="icon-btn danger-text" data-del-hw="${hw.id}" title="删除" style="padding:4px">${Icons.Trash({ size: 14, color: '#dc2626' })}</button>
                      </div>
                    </div>

                    <!-- 进度条 -->
                    <div style="height:8px;background:#edf0f6;border-radius:10px;overflow:hidden">
                      <div style="height:100%;background:${pct === 100 ? '#22c55e' : 'var(--primary)'};width:${pct}%"></div>
                    </div>

                    <!-- 优秀与待交学生徽章 -->
                    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px">
                      ${
                        excellentList.length > 0
                          ? `
                            <span style="color:#d97706;font-weight:600;display:flex;align-items:center;gap:4px">${Icons.Award({ size: 13, color: '#d97706' })} 优秀作业 (${excellentList.length}人):</span>
                            ${excellentList
                              .map(sid => {
                                const st = (state.cache.students || []).find(s => s.id === sid);
                                return `<span class="badge warn">${esc(st?.name || sid)}</span>`;
                              })
                              .join('')}
                          `
                          : ''
                      }

                      ${
                        missingList.length > 0
                          ? `
                            <span style="color:#ef4444;font-weight:600;margin-left:10px;display:flex;align-items:center;gap:4px">${Icons.Alert({ size: 13, color: '#ef4444' })} 待补交 (${missingList.length}人):</span>
                            ${missingList
                              .map(sid => {
                                const st = (state.cache.students || []).find(s => s.id === sid);
                                return `<span class="badge danger">${esc(st?.name || sid)}</span>`;
                              })
                              .join('')}
                          `
                          : `<span class="badge success" style="margin-left:auto;display:flex;align-items:center;gap:4px">${Icons.Check({ size: 12 })} 全员已按时收齐</span>`
                      }
                    </div>
                  </article>
                `;
              })
              .join('')
      }
    </div>
  `;
}

export function bindHomeworkEvents(onUpdate: () => void): void {
  const state = AppState.get();

  // 新增作业
  document.querySelector('#btn-add-homework')?.addEventListener('click', () => {
    const classes = state.cache.classes || [];
    showModal(
      '布置新作业',
      `
        <div class="form-grid">
          <label style="grid-column:span 2">
            作业标题 <span style="color:#ef4444">*</span>
            <input name="title" required placeholder="例如：高考数学导数专题训练 A 卷" />
          </label>
          <label>
            学科
            <select name="subject">
              <option value="语文">语文</option>
              <option value="数学" selected>数学</option>
              <option value="英语">英语</option>
              <option value="物理">物理</option>
              <option value="化学">化学</option>
              <option value="生物">生物</option>
              <option value="政治">政治</option>
              <option value="历史">历史</option>
              <option value="地理">地理</option>
            </select>
          </label>
          <label>
            布置班级
            <select name="class_id">
              ${classes.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
            </select>
          </label>
          <label>
            布置日期
            <input name="assign_date" type="date" value="${today()}" />
          </label>
          <label>
            截止日期
            <input name="due_date" type="date" value="${today()}" />
          </label>
        </div>
      `,
      async data => {
        const title = String(data.get('title') || '').trim();
        const subject = String(data.get('subject') || '数学');
        const class_id = String(data.get('class_id') || (classes[0]?.id || 'c1'));
        const assign_date = String(data.get('assign_date') || today());
        const due_date = String(data.get('due_date') || today());

        // 默认将当前班级所有学生加入已提交/未提交待勾选
        const students = (state.cache.students || []).filter(s => s.class_id === class_id);
        const subIds = students.slice(0, Math.floor(students.length * 0.8)).map(s => s.id);
        const misIds = students.slice(Math.floor(students.length * 0.8)).map(s => s.id);

        await state.db.execute(
          'INSERT INTO homework(id,title,subject,class_id,assign_date,due_date,submitted,missing,excellent) VALUES(?,?,?,?,?,?,?,?,?)',
          [
            uid('hw'),
            title,
            subject,
            class_id,
            assign_date,
            due_date,
            JSON.stringify(subIds),
            JSON.stringify(misIds),
            JSON.stringify(subIds.slice(0, 3))
          ]
        );

        await state.refresh();
        state.showToast('作业布置成功');
        onUpdate();
      }
    );
  });

  // 删除作业
  document.querySelectorAll<HTMLElement>('[data-del-hw]').forEach(btn => {
    btn.onclick = async () => {
      if (confirm('确认删除该项作业记录吗？')) {
        await state.db.execute('DELETE FROM homework WHERE id = ?', [btn.dataset.delHw!]);
        await state.refresh();
        state.showToast('作业记录已删除');
        onUpdate();
      }
    };
  });

  // 批改/收缴打卡
  document.querySelectorAll<HTMLElement>('[data-check-hw]').forEach(btn => {
    btn.onclick = () => {
      const hwId = btn.dataset.checkHw!;
      const hw = (state.cache.homework || []).find(h => h.id === hwId);
      if (!hw) return;

      const students = (state.cache.students || []).filter(s => !hw.class_id || s.class_id === hw.class_id);
      let subSet = new Set<string>();
      let excSet = new Set<string>();
      try {
        subSet = new Set(JSON.parse(hw.submitted || '[]'));
        excSet = new Set(JSON.parse(hw.excellent || '[]'));
      } catch {}

      showModal(
        `作业批改与收缴打卡 · ${esc(hw.title)}`,
        `
          <p class="muted" style="margin:0 0 12px;font-size:12px">
            点击学生状态按钮，可快速切换「已交 / 待交 / 优秀」状态：
          </p>
          <div style="max-height:50vh;overflow-y:auto;display:grid;grid-template-columns:repeat(2,1fr);gap:10px;padding:4px">
            ${students
              .map(s => {
                const isSub = subSet.has(s.id);
                const isExc = excSet.has(s.id);
                return `
                  <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px">
                    <span style="font-size:13px;font-weight:600">${esc(s.name)}</span>
                    <select name="status_${s.id}" style="font-size:12px;padding:4px 8px;border-radius:6px;border:1px solid #cbd5e1">
                      <option value="submitted" ${isSub && !isExc ? 'selected' : ''}>已提交</option>
                      <option value="excellent" ${isExc ? 'selected' : ''}>优秀</option>
                      <option value="missing" ${!isSub && !isExc ? 'selected' : ''}>未交</option>
                    </select>
                  </div>
                `;
              })
              .join('')}
          </div>
        `,
        async data => {
          const newSub: string[] = [];
          const newMis: string[] = [];
          const newExc: string[] = [];

          students.forEach(s => {
            const val = data.get(`status_${s.id}`);
            if (val === 'excellent') {
              newSub.push(s.id);
              newExc.push(s.id);
            } else if (val === 'submitted') {
              newSub.push(s.id);
            } else {
              newMis.push(s.id);
            }
          });

          await state.db.execute(
            'UPDATE homework SET submitted = ?, missing = ?, excellent = ? WHERE id = ?',
            [JSON.stringify(newSub), JSON.stringify(newMis), JSON.stringify(newExc), hwId]
          );

          await state.refresh();
          state.showToast('批改与收缴状态已更新');
          onUpdate();
        }
      );
    };
  });
}

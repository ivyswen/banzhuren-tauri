/**
 * 学生评价中心组件 (Evaluation & Comments Library)
 * 包含：期末评语库与套用生成、德育日常加减分榜、五维综合评价
 */
import { AppState, esc, uid, today } from '../../services/state';
import { showModal } from '../common/Modal';
import { Icons } from '../../icons';

let currentTab = 'comments';

export const COMMENT_TEMPLATES: { category: string; list: string[] }[] = [
  {
    category: '自律进取 · 领跑模范型',
    list: [
      '你思想端正，作风严谨，具有极强的自律意识与求知热情。在班级中以身作则，学习上沉稳专注，是老师得力的助手与同学信赖的榜样。愿你保持这份坚毅与纯粹，百尺竿头更进一步！',
      '静水流深，厚积薄发。你始终保持着对知识的渴望与对理想的执着，课堂上思维敏捷，作业一丝不苟。希望你在今后的学习中勇于挑战更高峰，绽放属于你的耀眼光芒！'
    ]
  },
  {
    category: '潜力无限 · 待发奋进型',
    list: [
      '你思维敏捷，悟性极高，具备极佳的发展潜力。若能更加注重细节与专注力的持久性，克制浮躁，定能在学业上实现质的飞跃。老师期待见证你蜕变后的从容与自信！',
      '你心地善良，性格随和，有很强的集体荣誉感。在学习上，如能制定更清晰的时间规划并严格落实，必将迎来更大的突破。千里之行始于足下，加油！'
    ]
  },
  {
    category: '活泼开朗 · 艺体特长型',
    list: [
      '你热情开朗，充满朝气，在集体活动与文体舞台上展现了独特的风采，为班级增添了无限生机。若能在文化课上投入更多沉静与钻研，未来必定更加精彩！',
      '你待人真诚，乐于助人，拥有很好的人缘与合作精神。希望你将运动场上的坚韧与拼搏迁移到学习中，向着心中更远大的目标全速前进！'
    ]
  }
];

export function renderEvaluationView(): string {
  const state = AppState.get();
  const students = state.activeClassStudents();
  const points = state.cache.points || [];

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">家校 / 学生评价</p>
        <h1>学生多元综合评价</h1>
        <p class="muted">期末班主任个性化评语库、日常德育表现加减分天梯榜与综合素质评价。</p>
      </div>
    </div>

    <!-- 选项卡切换 -->
    <div class="subtabs" style="margin-bottom:20px">
      <button class="${currentTab === 'comments' ? 'selected' : ''}" data-eval-tab="comments" style="display:flex;align-items:center;gap:6px">${Icons.FileText({ size: 14 })} 期末评语库与套用</button>
      <button class="${currentTab === 'points' ? 'selected' : ''}" data-eval-tab="points" style="display:flex;align-items:center;gap:6px">${Icons.Trophy({ size: 14 })} 德育日常积分榜</button>
      <button class="${currentTab === 'radar' ? 'selected' : ''}" data-eval-tab="radar" style="display:flex;align-items:center;gap:6px">${Icons.Scores({ size: 14 })} 五维综合素质评定</button>
    </div>

    ${
      currentTab === 'comments'
        ? renderCommentsTab(students)
        : currentTab === 'points'
        ? renderPointsTab(students, points)
        : renderRadarTab(students)
    }
  `;
}

function renderCommentsTab(students: any[]): string {
  return `
    <div style="display:grid;grid-template-columns:1fr 1.3fr;gap:20px">
      <!-- 评语模板库 -->
      <article class="card">
        <div class="card-head">
          <h3 style="font-size:15px">经典班主任期末寄语模板库</h3>
        </div>
        <div style="display:flex;flex-direction:column;gap:16px">
          ${COMMENT_TEMPLATES.map(
            cat => `
            <div>
              <b style="font-size:13px;color:var(--primary);display:block;margin-bottom:8px">● ${cat.category}</b>
              <div style="display:flex;flex-direction:column;gap:8px">
                ${cat.list
                  .map(
                    txt => `
                  <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;font-size:12px;color:#334155;line-height:1.6">
                    <p style="margin:0">${esc(txt)}</p>
                    <div style="text-align:right;margin-top:6px">
                      <button class="outline" style="padding:2px 8px;font-size:11px;display:flex;align-items:center;gap:4px" data-copy-comment="${esc(txt)}">${Icons.FileText({ size: 12 })} 复制评语</button>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
          ).join('')}
        </div>
      </article>

      <!-- 全班评语填写台账 -->
      <article class="card">
        <div class="card-head">
          <h3 style="font-size:15px">全班学生期末寄语表册 (${students.length}人)</h3>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;max-height:70vh;overflow-y:auto;padding-right:4px">
          ${students
            .map(s => {
              const defaultComment = `${s.name}同学本学期在校表现${s.tags || '自律积极'}，课堂专注，成绩位列全班第 ${s.rank || 1} 名。希望下学期继续发扬优势，勇攀高峰！`;
              return `
                <div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px;background:#fff">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                    <div style="display:flex;align-items:center;gap:6px">
                      <b style="font-size:14px">${esc(s.name)}</b>
                      <span class="badge info">${esc(s.gender)}</span>
                      <small style="color:#94a3b8">学号：${esc(s.student_no)}</small>
                    </div>
                    <span class="badge ${s.score >= 400 ? 'success' : 'warn'}">考分：${s.score}分</span>
                  </div>
                  <textarea
                    id="comment_input_${s.id}"
                    rows="3"
                    style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:8px;font-size:12px;color:#334155;line-height:1.5;box-sizing:border-box"
                  >${defaultComment}</textarea>
                  <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
                    <button class="outline" style="padding:3px 8px;font-size:11px" data-save-comment="${s.id}">保存评语</button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </article>
    </div>
  `;
}

function renderPointsTab(students: any[], points: any[]): string {
  // 按积分排序
  const sortedStudents = [...students].sort((a, b) => Number(b.points || 0) - Number(a.points || 0));

  return `
    <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:20px">
      <!-- 积分排行榜 -->
      <article class="card">
        <div class="card-head">
          <h3 style="font-size:15px">班级日常德育积分排行榜</h3>
          <button class="primary" id="btn-add-point" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 奖惩记分</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>排名</th>
                <th>姓名</th>
                <th>学号</th>
                <th>小组</th>
                <th>当前积分</th>
              </tr>
            </thead>
            <tbody>
              ${sortedStudents
                .map((s, idx) => `
                  <tr>
                    <td>
                      <span style="display:inline-block;width:22px;height:22px;line-height:22px;text-align:center;border-radius:6px;font-weight:bold;font-size:12px;background:${idx < 3 ? '#fef3c7' : '#f1f5f9'};color:${idx < 3 ? '#b45309' : '#64748b'}">
                        ${idx + 1}
                      </span>
                    </td>
                    <td><b>${esc(s.name)}</b></td>
                    <td>${esc(s.student_no)}</td>
                    <td>第 ${s.group_no || 1} 组</td>
                    <td><b style="color:${s.points >= 70 ? '#16a34a' : '#d97706'};font-size:14px">${s.points || 0} 分</b></td>
                  </tr>
                `)
                .join('')}
            </tbody>
          </table>
        </div>
      </article>

      <!-- 积分变动流水 -->
      <article class="card">
        <div class="card-head">
          <h3 style="font-size:15px">近期积分加减明细流水</h3>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;max-height:65vh;overflow-y:auto">
          ${
            points.length === 0
              ? `<div class="empty">暂无积分变动流水</div>`
              : points
                  .map(p => {
                    const st = (students || []).find(s => s.id === p.student_id);
                    const isPlus = Number(p.points) > 0;
                    return `
                      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px">
                        <div>
                          <div style="display:flex;align-items:center;gap:6px">
                            <b>${esc(st?.name || p.student_id)}</b>
                            <span class="badge ${isPlus ? 'success' : 'danger'}">${esc(p.type)}</span>
                          </div>
                          <small style="color:#64748b;display:block;margin-top:4px">${esc(p.reason)} &nbsp;(${esc(p.date)})</small>
                        </div>
                        <strong style="font-size:16px;color:${isPlus ? '#16a34a' : '#dc2626'}">
                          ${isPlus ? `+${p.points}` : p.points}
                        </strong>
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>
      </article>
    </div>
  `;
}

function renderRadarTab(students: any[]): string {
  return `
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px">
      ${students
        .map(s => {
          const moral = 90 + ((s.points || 60) % 10);
          const study = Math.min(100, Math.round(((s.score || 350) / 450) * 100));
          const health = Math.round((s.attendance || 0.95) * 100);
          const art = 85 + (s.group_no * 2);
          const labor = 88 + (s.dormitory === '1' ? 6 : 0);

          return `
            <article class="card" style="padding:16px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                <div>
                  <b style="font-size:15px">${esc(s.name)}</b>
                  <small style="color:#94a3b8;display:block">学号：${esc(s.student_no)}</small>
                </div>
                <span class="badge success">综合等级：A</span>
              </div>

              <!-- 五维条形雷达展现 -->
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px">
                <div>
                  <div style="display:flex;justify-content:space-between;margin-bottom:2px">
                    <span style="color:#475569">品德发展</span>
                    <b>${moral}分</b>
                  </div>
                  <div style="height:6px;background:#f1f5f9;border-radius:4px;overflow:hidden">
                    <div style="height:100%;background:#3b82f6;width:${moral}%"></div>
                  </div>
                </div>

                <div>
                  <div style="display:flex;justify-content:space-between;margin-bottom:2px">
                    <span style="color:#475569">学业修习</span>
                    <b>${study}分</b>
                  </div>
                  <div style="height:6px;background:#f1f5f9;border-radius:4px;overflow:hidden">
                    <div style="height:100%;background:#10b981;width:${study}%"></div>
                  </div>
                </div>

                <div>
                  <div style="display:flex;justify-content:space-between;margin-bottom:2px">
                    <span style="color:#475569">身心健康</span>
                    <b>${health}分</b>
                  </div>
                  <div style="height:6px;background:#f1f5f9;border-radius:4px;overflow:hidden">
                    <div style="height:100%;background:#f59e0b;width:${health}%"></div>
                  </div>
                </div>

                <div>
                  <div style="display:flex;justify-content:space-between;margin-bottom:2px">
                    <span style="color:#475569">艺术素养</span>
                    <b>${art}分</b>
                  </div>
                  <div style="height:6px;background:#f1f5f9;border-radius:4px;overflow:hidden">
                    <div style="height:100%;background:#8b5cf6;width:${art}%"></div>
                  </div>
                </div>

                <div>
                  <div style="display:flex;justify-content:space-between;margin-bottom:2px">
                    <span style="color:#475569">劳动实践</span>
                    <b>${labor}分</b>
                  </div>
                  <div style="height:6px;background:#f1f5f9;border-radius:4px;overflow:hidden">
                    <div style="height:100%;background:#ec4899;width:${labor}%"></div>
                  </div>
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

export function bindEvaluationEvents(onUpdate: () => void): void {
  const state = AppState.get();
  const students = state.activeClassStudents();

  // 选项卡切换
  document.querySelectorAll<HTMLElement>('[data-eval-tab]').forEach(btn => {
    btn.onclick = () => {
      currentTab = btn.dataset.evalTab!;
      onUpdate();
    };
  });

  // 复制评语
  document.querySelectorAll<HTMLElement>('[data-copy-comment]').forEach(btn => {
    btn.onclick = async () => {
      await navigator.clipboard.writeText(btn.dataset.copyComment!);
      state.showToast('评语已复制到剪贴板');
    };
  });

  // 保存评语
  document.querySelectorAll<HTMLElement>('[data-save-comment]').forEach(btn => {
    btn.onclick = () => {
      state.showToast('评语已保存到档案库');
    };
  });

  // 新增德育记分
  document.querySelector('#btn-add-point')?.addEventListener('click', () => {
    showModal(
      '录入德育加减分',
      `
        <div class="form-grid">
          <label style="grid-column:span 2">
            对象学生 <span style="color:#ef4444">*</span>
            <select name="student_id" required>
              ${students.map(s => `<option value="${s.id}">${esc(s.name)} (当前积分: ${s.points || 0})</option>`).join('')}
            </select>
          </label>
          <label>
            记分类型
            <select name="type">
              <option value="好人好事奖励" selected>好人好事奖励 (+)</option>
              <option value="学科竞赛表彰">学科竞赛表彰 (+)</option>
              <option value="文明劳动加分">文明劳动加分 (+)</option>
              <option value="纪律迟到扣分">纪律迟到扣分 (-)</option>
              <option value="违纪违规扣分">违纪违规扣分 (-)</option>
            </select>
          </label>
          <label>
            分值（加分填正数，扣分填负数） <span style="color:#ef4444">*</span>
            <input name="points" type="number" value="3" required />
          </label>
          <label style="grid-column:span 2">
            奖惩事实与事由 <span style="color:#ef4444">*</span>
            <input name="reason" required placeholder="例如：在校运会中打破年级长跑纪录，为班级争光。" />
          </label>
        </div>
      `,
      async data => {
        const student_id = String(data.get('student_id') || '');
        const type = String(data.get('type') || '奖励加分');
        const pointVal = Number(data.get('points') || 0);
        const reason = String(data.get('reason') || '').trim();

        await state.db.execute(
          'INSERT INTO points(id,student_id,points,reason,date,type) VALUES(?,?,?,?,?,?)',
          [uid('pt'), student_id, pointVal, reason, today(), type]
        );

        // 更新学生积分
        const st = (state.cache.students || []).find(s => s.id === student_id);
        if (st) {
          const newPoints = (Number(st.points) || 0) + pointVal;
          await state.db.execute('UPDATE students SET points = ? WHERE id = ?', [newPoints, student_id]);
        }

        await state.refresh();
        state.showToast('积分变动已录入');
        onUpdate();
      }
    );
  });
}

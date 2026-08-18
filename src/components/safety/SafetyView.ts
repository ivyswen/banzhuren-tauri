/**
 * 安全管理与特殊学生关怀 (Safety & Special Care)
 */
import { AppState, esc, uid, today } from '../../services/state';
import { showModal } from '../common/Modal';
import { Icons } from '../../icons';

export function renderSafetyView(): string {
  const state = AppState.get();
  const students = state.activeClassStudents();
  const specialStudents = students.filter(s => s.warning && s.warning.trim() !== '');
  const safetyChecks = state.cache.safety_checks || [];

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">工作 / 安全特殊</p>
        <h1>校园安全与关爱台账</h1>
        <p class="muted">特殊体质与心理关怀学生档案、安全隐患排查台账与一键紧急联络卡。</p>
      </div>
      <div class="title-actions">
        <button class="primary" id="btn-add-safety-check" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 记录安全隐患排查</button>
      </div>
    </div>

    <!-- 顶部核心指标 -->
    <div class="stats-grid compact">
      <div class="stat">
        <small>重点关怀学生档案</small>
        <strong style="color:${specialStudents.length > 0 ? '#ef4444' : '#16a34a'}">${specialStudents.length} 人</strong>
        <em>过敏/特困/心理关怀</em>
        <span class="dot red"></span>
      </div>
      <div class="stat">
        <small>排查安全隐患记录</small>
        <strong>${safetyChecks.length} 项</strong>
        <em>用电/消防/课间安全</em>
        <span class="dot orange"></span>
      </div>
      <div class="stat">
        <small>隐患整改闭环率</small>
        <strong>${Math.round((safetyChecks.filter(s => s.status === '已整改').length / (safetyChecks.length || 1)) * 100)}%</strong>
        <em>全部完成验收</em>
        <span class="dot green"></span>
      </div>
      <div class="stat">
        <small>紧急联络直通通道</small>
        <strong>24 小时</strong>
        <em>家长/校医/保卫科</em>
        <span class="dot blue"></span>
      </div>
    </div>

    <!-- 特殊关怀学生列表 -->
    <div style="margin-top:20px">
      <div class="page-title" style="margin-bottom:12px">
        <h3 style="font-size:16px;margin:0">重点关注与特殊体质学生关怀档案 (${specialStudents.length}人)</h3>
      </div>

      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px">
        ${
          specialStudents.length === 0
            ? `<div class="card empty" style="grid-column:span 3">当前班级暂无特殊体质标记学生</div>`
            : specialStudents
                .map(s => `
                  <article class="card" style="border-left:4px solid #ef4444">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start">
                      <div>
                        <b style="font-size:16px">${esc(s.name)}</b>
                        <span class="badge danger" style="margin-left:6px">${esc(s.warning)}</span>
                      </div>
                      <span class="badge info">${esc(s.gender)}</span>
                    </div>

                    <div style="margin:10px 0;font-size:12px;color:#475569;display:flex;flex-direction:column;gap:4px">
                      <div><b>监护人：</b>${esc(s.parent || '家长')}</div>
                      <div><b>紧急电话：</b><a href="tel:${esc(s.phone)}" style="color:var(--primary);font-weight:bold">${esc(s.phone || '未填写')}</a></div>
                      <div><b>家庭状况：</b>${esc(s.family || '正常')}</div>
                      <div><b>住宿情况：</b>${s.dormitory === '1' ? '住宿生' : '走读生'}</div>
                    </div>
                  </article>
                `)
                .join('')
        }
      </div>
    </div>

    <!-- 安全隐患排查总台账 -->
    <div style="margin-top:28px">
      <div class="page-title" style="margin-bottom:12px">
        <h3 style="font-size:16px;margin:0">校园与班级安全隐患排查台账</h3>
      </div>

      <div class="table-wrap card">
        <table>
          <thead>
            <tr>
              <th>排查项目</th>
              <th>所在地点</th>
              <th>风险等级</th>
              <th>排查日期</th>
              <th>整改措施与落实情况</th>
              <th>状态</th>
              <th style="text-align:right">操作</th>
            </tr>
          </thead>
          <tbody>
            ${
              safetyChecks.length === 0
                ? `<tr><td colspan="7" class="empty">暂无排查记录</td></tr>`
                : safetyChecks
                    .map(sc => `
                      <tr>
                        <td><b>${esc(sc.title)}</b></td>
                        <td>${esc(sc.location)}</td>
                        <td>
                          <span class="badge ${sc.risk_level === '高风险' ? 'danger' : sc.risk_level === '中风险' ? 'warn' : 'info'}">
                            ${esc(sc.risk_level)}
                          </span>
                        </td>
                        <td>${esc(sc.date)}</td>
                        <td style="max-width:300px;white-space:normal;font-size:12px;color:#334155">${esc(sc.handler || sc.solution)}</td>
                        <td>
                          <span class="badge ${sc.status === '已整改' ? 'success' : 'warn'}">${esc(sc.status)}</span>
                        </td>
                        <td style="text-align:right">
                          <button class="outline" style="padding:4px 8px;font-size:11px" data-toggle-safety="${sc.id}">
                            ${sc.status === '已整改' ? '标记整改中' : '验收闭环'}
                          </button>
                          <button class="icon-btn danger-text" data-del-safety="${sc.id}" title="删除记录" style="padding:4px">${Icons.Trash({ size: 14, color: '#dc2626' })}</button>
                        </td>
                      </tr>
                    `)
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function bindSafetyEvents(onUpdate: () => void): void {
  const state = AppState.get();

  // 添加排查记录
  document.querySelector('#btn-add-safety-check')?.addEventListener('click', () => {
    showModal(
      '新增安全隐患排查记录',
      `
        <div class="form-grid">
          <label style="grid-column:span 2">
            排查项目与隐患描述 <span style="color:#ef4444">*</span>
            <input name="title" required placeholder="例如：教室后排空调插座外壳开裂松动" />
          </label>
          <label>
            排查地点
            <input name="location" required value="启明楼 302 教室" />
          </label>
          <label>
            风险等级
            <select name="risk_level">
              <option value="低风险">低风险（常规整改）</option>
              <option value="中风险" selected>中风险（需专人维修）</option>
              <option value="高风险">高风险（立即停用排除）</option>
            </select>
          </label>
          <label>
            整改状态
            <select name="status">
              <option value="已整改" selected>已整改（维修闭环）</option>
              <option value="整改中">整改中（已报修待施工）</option>
            </select>
          </label>
          <label>
            排查日期
            <input name="date" type="date" value="${today()}" />
          </label>
          <label style="grid-column:span 2">
            整改措施与落实结果说明 <span style="color:#ef4444">*</span>
            <input name="handler" required placeholder="例如：总务处电工已上门更换全新防触电阻燃插座面板，验收完毕。" />
          </label>
        </div>
      `,
      async data => {
        const title = String(data.get('title') || '').trim();
        const location = String(data.get('location') || '教室');
        const risk_level = String(data.get('risk_level') || '低风险');
        const status = String(data.get('status') || '已整改');
        const date = String(data.get('date') || today());
        const handler = String(data.get('handler') || '').trim();

        await state.db.execute(
          'INSERT INTO safety_checks(id,title,location,risk_level,status,date,handler,solution) VALUES(?,?,?,?,?,?,?,?)',
          [uid('sf'), title, location, risk_level, status, date, handler, handler]
        );

        await state.refresh();
        state.showToast('排查记录已录入');
        onUpdate();
      }
    );
  });

  // 切换整改状态
  document.querySelectorAll<HTMLElement>('[data-toggle-safety]').forEach(btn => {
    btn.onclick = async () => {
      const sfId = btn.dataset.toggleSafety!;
      const sc = (state.cache.safety_checks || []).find(s => s.id === sfId);
      if (!sc) return;
      const newStatus = sc.status === '已整改' ? '整改中' : '已整改';
      await state.db.execute('UPDATE safety_checks SET status = ? WHERE id = ?', [newStatus, sfId]);
      await state.refresh();
      state.showToast(`状态已更新为：${newStatus}`);
      onUpdate();
    };
  });

  // 删除
  document.querySelectorAll<HTMLElement>('[data-del-safety]').forEach(btn => {
    btn.onclick = async () => {
      if (confirm('确认删除该排查记录吗？')) {
        await state.db.execute('DELETE FROM safety_checks WHERE id = ?', [btn.dataset.delSafety!]);
        await state.refresh();
        state.showToast('记录已删除');
        onUpdate();
      }
    };
  });
}

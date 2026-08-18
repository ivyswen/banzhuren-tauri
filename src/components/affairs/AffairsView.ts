/**
 * 班级事务控制台 (Class Affairs Console)
 * 包含：教室座位表编排 (移植自 Wails-Magic-Classroom-Assistant)、班干部团队、值日生安排、班费账本
 */
import { AppState, esc, uid, today } from '../../services/state';
import { renderSeatingView, bindSeatingEvents } from '../seating/SeatingView';
import { showModal } from '../common/Modal';
import { Icons } from '../../icons';

let currentTab = 'seating';

function fmt(n: number): string {
  return (n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function renderAffairsView(): string {
  const state = AppState.get();
  const students = state.activeClassStudents();
  const funds = (state.cache.class_funds || []).filter(
    f => state.currentClass === 'all' || f.class_id === state.currentClass
  );

  // 班费汇总
  const income = funds.filter(f => f.type === '收入').reduce((acc, cur) => acc + Number(cur.amount || 0), 0);
  const expense = funds.filter(f => f.type === '支出').reduce((acc, cur) => acc + Number(cur.amount || 0), 0);
  const balance = income - expense;

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">班级 / 班级事务</p>
        <h1>班级事务管理</h1>
        <p class="muted">智能教室座位表编排、班干部委任、值日生轮转与班费收支明细账本。</p>
      </div>
    </div>

    <!-- 顶部分组选项卡 -->
    <div class="subtabs" style="margin-bottom:20px">
      <button class="${currentTab === 'seating' ? 'selected' : ''}" data-affair-tab="seating" style="display:flex;align-items:center;gap:6px">${Icons.Layers({ size: 14 })} 教室座位表</button>
      <button class="${currentTab === 'cadres' ? 'selected' : ''}" data-affair-tab="cadres" style="display:flex;align-items:center;gap:6px">${Icons.Users({ size: 14 })} 班干部团队</button>
      <button class="${currentTab === 'duty' ? 'selected' : ''}" data-affair-tab="duty" style="display:flex;align-items:center;gap:6px">${Icons.Calendar({ size: 14 })} 值日生轮值表</button>
      <button class="${currentTab === 'funds' ? 'selected' : ''}" data-affair-tab="funds" style="display:flex;align-items:center;gap:6px">${Icons.Coins({ size: 14 })} 班费收支账本</button>
    </div>

    ${
      currentTab === 'seating'
        ? renderSeatingView()
        : currentTab === 'cadres'
        ? renderCadresTab(students)
        : currentTab === 'duty'
        ? renderDutyTab(students)
        : renderFundsTab(funds, income, expense, balance)
    }
  `;
}

function renderCadresTab(students: any[]): string {
  const cadres = students.filter(s => s.position && s.position.trim() !== '');

  return `
    <div class="page-title" style="margin-bottom:14px">
      <h3 style="font-size:16px;margin:0">班干部与课代表任命台账 (${cadres.length}人)</h3>
      <button class="primary" id="btn-add-cadre" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 任命班干部</button>
    </div>

    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px">
      ${
        cadres.length === 0
          ? `<div class="card empty" style="grid-column:span 3">暂未任命班干部，点击右上角快速任命</div>`
          : cadres
              .map(
                c => `
                <article class="card" style="display:flex;align-items:center;gap:14px">
                  <div style="width:46px;height:46px;border-radius:12px;background:var(--primary-soft);color:var(--primary);font-size:18px;display:grid;place-items:center;font-weight:bold;flex:none">
                    ${c.name.slice(0, 1)}
                  </div>
                  <div style="flex:1">
                    <div style="display:flex;align-items:center;gap:6px">
                      <b style="font-size:15px">${esc(c.name)}</b>
                      <span class="badge warn">${esc(c.position)}</span>
                    </div>
                    <small style="color:#64748b;display:block;margin-top:4px">
                      学号：${esc(c.student_no)} &nbsp;|&nbsp; 电话：${esc(c.phone || '未填')}
                    </small>
                  </div>
                  <button class="text-btn danger-text" data-remove-cadre="${c.id}" title="免职/移除职务">免职</button>
                </article>
              `
              )
              .join('')
      }
    </div>
  `;
}

function renderDutyTab(students: any[]): string {
  const weekDays = ['周一', '周二', '周三', '周四', '周五'];

  return `
    <div class="page-title" style="margin-bottom:14px">
      <h3 style="font-size:16px;margin:0">每周日常值日生与卫生清扫轮值表</h3>
    </div>

    <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:14px">
      ${weekDays
        .map((w, dIndex) => {
          const groupStudents = students.filter((_, idx) => idx % 5 === dIndex);
          return `
            <article class="card" style="padding:16px">
              <div style="font-weight:bold;font-size:15px;color:var(--primary);margin-bottom:10px;border-bottom:2px solid var(--primary-soft);padding-bottom:6px">
                ${w} 值日组 (${groupStudents.length}人)
              </div>
              <ul style="list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:8px;font-size:13px">
                ${groupStudents
                  .map(
                    (s, i) => `
                    <li style="display:flex;align-items:center;justify-content:space-between;padding:6px 8px;background:#f8fafc;border-radius:6px">
                      <span>${esc(s.name)}</span>
                      <small style="color:#94a3b8">${i === 0 ? '组长' : '组员'}</small>
                    </li>
                  `
                  )
                  .join('')}
              </ul>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderFundsTab(funds: any[], income: number, expense: number, balance: number): string {
  return `
    <!-- 班费汇总指标 -->
    <div class="stats-grid compact">
      <div class="stat">
        <small>当前班费结余</small>
        <strong style="color:${balance >= 0 ? '#16a34a' : '#dc2626'}">￥${fmt(balance)}</strong>
        <em>收支轧账实时汇算</em>
        <span class="dot ${balance >= 0 ? 'green' : 'red'}"></span>
      </div>
      <div class="stat">
        <small>学期累计收入</small>
        <strong>￥${fmt(income)}</strong>
        <em>班费收缴与表彰奖金</em>
        <span class="dot blue"></span>
      </div>
      <div class="stat">
        <small>学期累计支出</small>
        <strong>￥${fmt(expense)}</strong>
        <em>教辅文具与活动采买</em>
        <span class="dot orange"></span>
      </div>
      <div class="stat">
        <small>记账流水笔数</small>
        <strong>${funds.length} 笔</strong>
        <em>每笔流水留档公开透明</em>
        <span class="dot purple"></span>
      </div>
    </div>

    <!-- 班费流水表 -->
    <div class="table-wrap card" style="margin-top:20px">
      <div class="card-head" style="padding:16px 20px 0">
        <h3 style="font-size:15px">班费收支明细台账</h3>
        <button class="primary" id="btn-add-fund" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 记一笔账</button>
      </div>
      <table>
        <thead>
          <tr>
            <th>记账日期</th>
            <th>类型</th>
            <th>金额</th>
            <th>事由说明</th>
            <th>经手人</th>
            <th>备注说明</th>
            <th style="text-align:right">操作</th>
          </tr>
        </thead>
        <tbody>
          ${
            funds.length === 0
              ? `<tr><td colspan="7" class="empty">暂无班费流水记录</td></tr>`
              : funds
                  .map(
                    f => `
                    <tr>
                      <td>${esc(f.date)}</td>
                      <td><span class="badge ${f.type === '收入' ? 'success' : 'danger'}">${esc(f.type)}</span></td>
                      <td><b>￥${fmt(f.amount)}</b></td>
                      <td><b>${esc(f.title)}</b></td>
                      <td>${esc(f.handler || '生活委员')}</td>
                      <td style="color:#64748b">${esc(f.note || '-')}</td>
                      <td style="text-align:right">
                        <button class="icon-btn danger-text" data-del-fund="${f.id}" title="删除记录" style="padding:4px">${Icons.Trash({ size: 14, color: '#dc2626' })}</button>
                      </td>
                    </tr>
                  `
                  )
                  .join('')
          }
        </tbody>
      </table>
    </div>
  `;
}

export function bindAffairsEvents(onUpdate: () => void): void {
  const state = AppState.get();
  const students = state.activeClassStudents();

  // 选项卡切换
  document.querySelectorAll<HTMLElement>('[data-affair-tab]').forEach(btn => {
    btn.onclick = () => {
      currentTab = btn.dataset.affairTab!;
      onUpdate();
    };
  });

  // 若在座位表 tab，绑定座位表专属事件
  if (currentTab === 'seating') {
    bindSeatingEvents(onUpdate);
  }

  // 任免班干部
  document.querySelector('#btn-add-cadre')?.addEventListener('click', () => {
    showModal(
      '任命班干部',
      `
        <div class="form-grid">
          <label>
            选择学生 <span style="color:#ef4444">*</span>
            <select name="student_id">
              ${students.map(s => `<option value="${s.id}">${esc(s.name)} (${esc(s.position || '暂无职务')})</option>`).join('')}
            </select>
          </label>
          <label>
            任命职务 <span style="color:#ef4444">*</span>
            <select name="position">
              <option value="班长">班长</option>
              <option value="副班长">副班长</option>
              <option value="团支书">团支书</option>
              <option value="学习委员">学习委员</option>
              <option value="纪律委员">纪律委员</option>
              <option value="文娱委员">文娱委员</option>
              <option value="体育委员">体育委员</option>
              <option value="劳动委员">劳动委员</option>
              <option value="生活委员">生活委员</option>
              <option value="数学课代表">数学课代表</option>
              <option value="英语课代表">英语课代表</option>
              <option value="语文课代表">语文课代表</option>
            </select>
          </label>
        </div>
      `,
      async data => {
        const sid = String(data.get('student_id') || '');
        const pos = String(data.get('position') || '');
        await state.db.execute('UPDATE students SET position = ? WHERE id = ?', [pos, sid]);
        await state.refresh();
        state.showToast('班干部任命成功');
        onUpdate();
      }
    );
  });

  // 免职
  document.querySelectorAll<HTMLElement>('[data-remove-cadre]').forEach(btn => {
    btn.onclick = async () => {
      await state.db.execute('UPDATE students SET position = ? WHERE id = ?', ['', btn.dataset.removeCadre!]);
      await state.refresh();
      state.showToast('已取消该学生职务');
      onUpdate();
    };
  });

  // 记一笔班费
  document.querySelector('#btn-add-fund')?.addEventListener('click', () => {
    showModal(
      '录入班费收支账目',
      `
        <div class="form-grid">
          <label>
            收支类型
            <select name="type">
              <option value="支出" selected>支出（购买物资/活动支出）</option>
              <option value="收入">收入（班费收缴/班级奖励）</option>
            </select>
          </label>
          <label>
            金额 (元) <span style="color:#ef4444">*</span>
            <input name="amount" type="number" step="0.01" required placeholder="例如：120.00" />
          </label>
          <label style="grid-column:span 2">
            款项用途 / 事由 <span style="color:#ef4444">*</span>
            <input name="title" required placeholder="例如：购买月考优秀学生文具奖品" />
          </label>
          <label>
            经手人
            <input name="handler" placeholder="生活委员 / 某某老师" />
          </label>
          <label>
            记账日期
            <input name="date" type="date" value="${today()}" />
          </label>
          <label style="grid-column:span 2">
            发票 / 凭据备注说明
            <input name="note" placeholder="例如：附正规机打发票与实物收据" />
          </label>
        </div>
      `,
      async data => {
        const type = String(data.get('type') || '支出');
        const amount = Number(data.get('amount') || 0);
        const title = String(data.get('title') || '').trim();
        const handler = String(data.get('handler') || '生活委员');
        const date = String(data.get('date') || today());
        const note = String(data.get('note') || '');
        const class_id = state.currentClass === 'all' ? 'c1' : state.currentClass;

        await state.db.execute(
          'INSERT INTO class_funds(id,class_id,date,type,amount,title,handler,note) VALUES(?,?,?,?,?,?,?,?)',
          [uid('fd'), class_id, date, type, amount, title, handler, note]
        );

        await state.refresh();
        state.showToast('班费账目已记录');
        onUpdate();
      }
    );
  });

  // 删除账目
  document.querySelectorAll<HTMLElement>('[data-del-fund]').forEach(btn => {
    btn.onclick = async () => {
      if (confirm('确认删除该笔流水记录吗？')) {
        await state.db.execute('DELETE FROM class_funds WHERE id = ?', [btn.dataset.delFund!]);
        await state.refresh();
        state.showToast('流水已删除');
        onUpdate();
      }
    };
  });
}

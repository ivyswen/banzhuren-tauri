/**
 * 网页书签与教学资源导航 (Resources & Education Bookmarks)
 */
import { AppState, esc, uid } from '../../services/state';
import { openExternal } from '../../platform';
import { showModal } from '../common/Modal';
import { Icons } from '../../icons';

export function renderResourcesView(): string {
  const state = AppState.get();
  const resources = state.cache.resources || [];

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">智能 / 网页书签</p>
        <h1>教学教研资源导航</h1>
        <p class="muted">精选国家教育平台、备课资源库、成绩诊断与班主任实用工作站点一键直达。</p>
      </div>
      <div class="title-actions">
        <button class="primary" id="btn-add-resource" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 添加自定义书签</button>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-top:20px">
      ${
        resources.length === 0
          ? `<div class="card empty" style="grid-column:span 3">暂无书签，点击右上角添加</div>`
          : resources
              .map(r => `
                <article class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;cursor:pointer;transition:transform 0.15s, box-shadow 0.15s" data-open-url="${esc(r.link)}">
                  <div>
                    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
                      <span class="avatar mini" style="background:#eff6ff;color:#2563eb;width:34px;height:34px;display:grid;place-items:center;border-radius:8px">${Icons.Globe({ size: 18 })}</span>
                      <span class="badge info">${esc(r.type || '常用工具')}</span>
                    </div>

                    <h3 style="font-size:16px;margin:0 0 6px;color:#1e293b">${esc(r.title)}</h3>
                    <p style="font-size:12px;color:#64748b;line-height:1.5;margin:0 0 10px">
                      ${esc(r.note || '点击快速在默认浏览器中打开')}
                    </p>
                  </div>

                  <div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid #f1f5f9;padding-top:10px;font-size:12px">
                    <span style="color:var(--primary);font-weight:600">点击访问 ↗</span>
                    <button class="icon-btn danger-text" data-del-resource="${r.id}" title="删除书签" onclick="event.stopPropagation()" style="padding:4px">${Icons.Trash({ size: 14, color: '#dc2626' })}</button>
                  </div>
                </article>
              `)
              .join('')
      }
    </div>
  `;
}

export function bindResourcesEvents(onUpdate: () => void): void {
  const state = AppState.get();

  // 打开外部链接
  document.querySelectorAll<HTMLElement>('[data-open-url]').forEach(card => {
    card.onclick = async () => {
      const url = card.dataset.openUrl;
      if (url) {
        await openExternal(url);
      }
    };
  });

  // 添加自定义书签
  document.querySelector('#btn-add-resource')?.addEventListener('click', () => {
    showModal(
      '添加教育网址书签',
      `
        <div class="form-grid">
          <label style="grid-column:span 2">
            网站名称 <span style="color:#ef4444">*</span>
            <input name="title" required placeholder="例如：高考资源网 / 希沃课件库" />
          </label>
          <label style="grid-column:span 2">
            网站网址 (URL) <span style="color:#ef4444">*</span>
            <input name="link" type="url" required placeholder="例如：https://www.example.com" />
          </label>
          <label style="grid-column:span 2">
            分类标签
            <select name="type">
              <option value="官方平台" selected>官方平台</option>
              <option value="备课题库">备课题库</option>
              <option value="多媒体教学">多媒体教学</option>
              <option value="成绩诊断">成绩诊断</option>
              <option value="班级管理">班级管理</option>
              <option value="常用工具">常用工具</option>
            </select>
          </label>
          <label style="grid-column:span 2">
            站点用途与备注说明
            <input name="note" placeholder="例如：全国名校试题与课件下载" />
          </label>
        </div>
      `,
      async data => {
        const title = String(data.get('title') || '').trim();
        const link = String(data.get('link') || '').trim();
        const type = String(data.get('type') || '常用工具');
        const icon = 'globe';
        const note = String(data.get('note') || '');

        await state.db.execute(
          'INSERT INTO resources(id,title,type,link,note,icon) VALUES(?,?,?,?,?,?)',
          [uid('res'), title, type, link, note, icon]
        );

        await state.refresh();
        state.showToast('书签已添加');
        onUpdate();
      }
    );
  });

  // 删除书签
  document.querySelectorAll<HTMLElement>('[data-del-resource]').forEach(btn => {
    btn.onclick = async e => {
      e.stopPropagation();
      if (confirm('确认删除该网址书签吗？')) {
        await state.db.execute('DELETE FROM resources WHERE id = ?', [btn.dataset.delResource!]);
        await state.refresh();
        state.showToast('书签已删除');
        onUpdate();
      }
    };
  });
}

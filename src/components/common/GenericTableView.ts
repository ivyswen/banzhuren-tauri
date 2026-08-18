import { AppState, esc } from '../../services/state';

function card(title: string, body: string): string {
  return `
    <article class="card">
      <div class="card-head">
        <h3>${title}</h3>
      </div>
      ${body}
    </article>
  `;
}

export function renderGenericTableView(
  title: string,
  table: string,
  fields: string[],
  labels: string[]
): string {
  const state = AppState.get();
  const rows = state.cache[table] || [];

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">工作台 / ${title}</p>
        <h1>${title}</h1>
        <p class="muted">共 ${rows.length} 条记录，数据持续保存在本地存储。</p>
      </div>
      <button class="primary" data-simple-add="${table}">＋ 新增记录</button>
    </div>
    ${card(
      title,
      `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                ${labels.map(x => `<th>${x}</th>`).join('')}
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${
                rows
                  .map(
                    r => `
                  <tr>
                    ${fields.map(f => `<td>${esc(r[f] || '—')}</td>`).join('')}
                    <td><button class="text-btn">编辑</button></td>
                  </tr>
                `
                  )
                  .join('') ||
                `<tr><td colspan="${fields.length + 1}"><div class="empty">暂无数据</div></td></tr>`
              }
            </tbody>
          </table>
        </div>
      `
    )}
  `;
}

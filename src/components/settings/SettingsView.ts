import { AppState, esc } from '../../services/state';

function card(title: string, body: string, action = ''): string {
  return `
    <article class="card">
      <div class="card-head">
        <h3>${title}</h3>
        ${action}
      </div>
      ${body}
    </article>
  `;
}

export function renderSettingsView(): string {
  const state = AppState.get();

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">系统 / 系统设置</p>
        <h1>系统设置</h1>
        <p class="muted">配置教师身份信息、主题风格、学期时间及全局偏好。</p>
      </div>
    </div>

    <div class="settings-grid">
      ${card(
        '教师身份与系统偏好',
        `
          <div class="form-grid">
            <label>教师姓名 / 尊称<input id="teacher-name" value="${esc(state.settings.teacher_name)}" placeholder="如：张老师"></label>
            <label>任教学科<input id="teacher-subject" value="${esc(state.settings.subject || '')}" placeholder="如：数学、语文"></label>
            <label>所在学校 / 单位<input id="school-name" value="${esc(state.settings.school_name || '')}" placeholder="如：实验高级中学"></label>
            <label>主题风格
              <select id="theme">
                <option value="blue" ${state.settings.theme === 'blue' ? 'selected' : ''}>教育蓝</option>
                <option value="green" ${state.settings.theme === 'green' ? 'selected' : ''}>抹茶绿</option>
                <option value="orange" ${state.settings.theme === 'orange' ? 'selected' : ''}>温馨教育风</option>
                <option value="purple" ${state.settings.theme === 'purple' ? 'selected' : ''}>渐变毛玻璃</option>
              </select>
            </label>
            <label>学期开始<input id="semester-start" type="date" value="${state.settings.semester_start}"></label>
            <label>学期结束<input id="semester-end" type="date" value="${state.settings.semester_end}"></label>
          </div>
          <button class="primary" id="save-settings">保存设置</button>
        `
      )}

      ${card(
        '数据备份快捷入口',
        `
          <p class="muted">如需查看历史快照、外部文件恢复向导及数据库健康体检，请进入「备份与恢复」面板。</p>
          <div style="margin-top:14px">
            <button class="outline" id="jump-to-backup-panel">前往备份与恢复控制中心</button>
          </div>
        `
      )}

      ${card(
        '重新引导与危险操作',
        `
          <p class="muted">重新引导将唤起初次启动设定向导；清空重置将删除本地全部数据并重新生成当前教师名的演示数据。</p>
          <div style="display:flex;gap:10px;margin-top:14px">
            <button class="outline" id="reopen-onboarding-btn">唤起首次设置向导</button>
            <button class="danger-btn" id="reset-data">清空并重新生成演示数据</button>
          </div>
        `
      )}
    </div>
  `;
}

export function bindSettingsEvents(onLayoutUpdate: () => void): void {
  const state = AppState.get();

  document.querySelector('#save-settings')?.addEventListener('click', async () => {
    const tName = (document.querySelector('#teacher-name') as HTMLInputElement).value.trim();
    if (!tName) {
      alert('教师姓名不能为空！');
      return;
    }
    await state.saveSetting('teacher_name', tName);
    await state.saveSetting('subject', (document.querySelector('#teacher-subject') as HTMLInputElement).value.trim());
    await state.saveSetting('school_name', (document.querySelector('#school-name') as HTMLInputElement).value.trim());
    await state.saveSetting('theme', (document.querySelector('#theme') as HTMLSelectElement).value);
    await state.saveSetting('semester_start', (document.querySelector('#semester-start') as HTMLInputElement).value);
    await state.saveSetting('semester_end', (document.querySelector('#semester-end') as HTMLInputElement).value);
    state.showToast('系统设置已保存');
    onLayoutUpdate();
  });

  document.querySelector('#jump-to-backup-panel')?.addEventListener('click', () => {
    state.current = 'backup';
    onLayoutUpdate();
  });

  document.querySelector('#reopen-onboarding-btn')?.addEventListener('click', async () => {
    await state.saveSetting('onboarding_completed', false);
    onLayoutUpdate();
  });

  document.querySelector('#reset-data')?.addEventListener('click', async () => {
    if (confirm('确认清空并重新生成演示数据吗？')) {
      const tables = [
        'classes', 'students', 'exams', 'scores', 'attendance',
        'leaves', 'homework', 'todos', 'communications', 'notices',
        'points', 'violations', 'logs', 'activities', 'holidays', 'resources'
      ];
      for (const t of tables) await state.db.execute(`DELETE FROM ${t}`);
      await state.db.execute('DELETE FROM settings');
      await state.seed(state.settings.teacher_name || '老师');
      state.showToast('已重置为当前教师的演示数据');
      onLayoutUpdate();
    }
  });
}

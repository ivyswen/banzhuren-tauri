import { AppState, esc } from '../../services/state';
import { Icons } from '../../icons';

export function renderOnboardingModal(): string {
  const state = AppState.get();
  const defaultTheme = state.settings.theme || 'blue';

  return `
    <div class="modal-backdrop" id="onboarding-modal-backdrop" style="position:fixed;inset:0;background:rgba(15,23,42,0.65);backdrop-filter:blur(4px);display:flex;align-items:flex-start;justify-content:center;z-index:99999;padding:24px 16px;overflow-y:auto;box-sizing:border-box">
      <div class="modal" style="background:#ffffff;border-radius:16px;width:min(580px,100%);box-shadow:0 25px 60px rgba(0,0,0,0.35);padding:24px;box-sizing:border-box;margin:auto 0;display:flex;flex-direction:column;max-height:calc(100vh - 48px);position:relative">
        
        <!-- 头部欢迎区域 -->
        <div style="text-align:center;margin-bottom:14px;flex:none">
          <div style="width:44px;height:44px;border-radius:12px;background:#e8f1ff;color:#2b7fff;font-size:22px;display:grid;place-items:center;margin:0 auto 8px;font-weight:bold">
            班
          </div>
          <h2 style="margin:0;font-size:19px;color:#1e293b;font-weight:700">欢迎使用班主任智能工作台</h2>
          <p style="margin:4px 0 0;font-size:12px;color:#64748b">首次启动，请完成您的基本教师身份与工作台偏好设定。</p>
        </div>

        <!-- 滚动表单区域 -->
        <form id="onboarding-form" style="display:flex;flex-direction:column;flex:1;min-height:0;margin:0">
          <div style="flex:1;overflow-y:auto;padding:2px 4px 6px 2px">
            
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
              <label style="grid-column:span 2;display:flex;flex-direction:column;font-size:12px;color:#475569;font-weight:600">
                <span>您的姓名 / 尊称 <span style="color:#ef4444">*</span></span>
                <input name="teacher_name" id="ob-teacher-name" required placeholder="例如：温老师、张老师、王老师" style="margin-top:5px;padding:9px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;outline:none;background:#fff" autofocus />
              </label>

              <label style="display:flex;flex-direction:column;font-size:12px;color:#475569;font-weight:600">
                <span>任教学科</span>
                <input name="subject" placeholder="例如：英语、语文、数学" style="margin-top:5px;padding:9px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;outline:none;background:#fff" />
              </label>

              <label style="display:flex;flex-direction:column;font-size:12px;color:#475569;font-weight:600">
                <span>当前主带年级</span>
                <select name="grade" style="margin-top:5px;padding:9px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;outline:none;background:#fff">
                  <option value="高一">高中 · 高一年级</option>
                  <option value="高二">高中 · 高二年级</option>
                  <option value="高三" selected>高中 · 高三年级</option>
                  <option value="初一">初中 · 七年级（初一）</option>
                  <option value="初二">初中 · 八年级（初二）</option>
                  <option value="初三">初中 · 九年级（初三）</option>
                  <option value="小学">小学部</option>
                </select>
              </label>

              <label style="grid-column:span 2;display:flex;flex-direction:column;font-size:12px;color:#475569;font-weight:600">
                <span>所在学校 / 单位（选填）</span>
                <input name="school_name" placeholder="例如：育才中学、实验高级中学" style="margin-top:5px;padding:9px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;outline:none;background:#fff" />
              </label>

              <label style="grid-column:span 2;display:flex;flex-direction:column;font-size:12px;color:#475569;font-weight:600">
                <span>界面视觉主题</span>
                <select name="theme" id="ob-theme-select" style="margin-top:5px;padding:9px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;outline:none;background:#fff">
                  <option value="blue" ${defaultTheme === 'blue' ? 'selected' : ''}>教育蓝（经典沉稳）</option>
                  <option value="green" ${defaultTheme === 'green' ? 'selected' : ''}>抹茶绿（护眼清新）</option>
                  <option value="orange" ${defaultTheme === 'orange' ? 'selected' : ''}>温馨教育风（暖色活力）</option>
                  <option value="purple" ${defaultTheme === 'purple' ? 'selected' : ''}>渐变毛玻璃（现代优雅）</option>
                </select>
              </label>
            </div>

            <!-- 初始数据偏好选择 -->
            <div style="margin-top:12px;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px">
              <b style="font-size:12px;color:#334155;display:block;margin-bottom:6px">初始数据偏好</b>
              <div style="display:flex;flex-direction:column;gap:8px">
                <label style="display:flex;align-items:flex-start;gap:8px;font-size:12px;color:#475569;cursor:pointer">
                  <input type="radio" name="init_type" value="demo" checked style="margin-top:2px" />
                  <div>
                    <b style="color:#1e293b">载入标准演示数据（推荐）</b>
                    <p style="margin:2px 0 0;font-size:11px;color:#64748b">包含 2 个示范班级、48 名学生档案、历次考试与考勤样本，便于立即体验全部功能。</p>
                  </div>
                </label>

                <label style="display:flex;align-items:flex-start;gap:8px;font-size:12px;color:#475569;cursor:pointer">
                  <input type="radio" name="init_type" value="blank" style="margin-top:2px" />
                  <div>
                    <b style="color:#1e293b">创建全新空白班级</b>
                    <p style="margin:2px 0 0;font-size:11px;color:#64748b">仅为您建立 1 个空白班级，从零开始录入您的真实班级与学生数据。</p>
                  </div>
                </label>
              </div>
            </div>

          </div>

          <!-- 常驻底部操作按钮栏 -->
          <div style="flex:none;padding-top:14px;margin-top:8px;border-top:1px solid #f1f5f9;background:#ffffff">
            <button
              type="submit"
              id="onboarding-submit-btn"
              style="width:100%;padding:13px 20px;background:#2b7fff;color:#ffffff;border:none;border-radius:10px;font-size:15px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 4px 14px rgba(43,127,255,0.35);transition:background 0.2s"
              onmouseover="this.style.background='#1e5fd6'"
              onmouseout="this.style.background='#2b7fff'"
            >
              ${Icons.Check({ size: 18 })}
              <span>完成设定，开启高效工作台</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  `;
}

export function bindOnboardingEvents(onCompleted: () => void): void {
  const state = AppState.get();
  const form = document.querySelector<HTMLFormElement>('#onboarding-form');

  // 主题实时预览
  document.querySelector<HTMLSelectElement>('#ob-theme-select')?.addEventListener('change', e => {
    const val = (e.target as HTMLSelectElement).value;
    const shell = document.querySelector('.shell');
    if (shell) {
      shell.className = `shell theme-${val}`;
    }
  });

  form?.addEventListener('submit', async e => {
    e.preventDefault();
    const data = new FormData(form);
    const teacherName = String(data.get('teacher_name') || '').trim();
    if (!teacherName) {
      alert('请填写您的教师姓名或尊称！');
      return;
    }

    const theme = String(data.get('theme') || 'blue');
    const subject = String(data.get('subject') || '');
    const grade = String(data.get('grade') || '高三');
    const schoolName = String(data.get('school_name') || '');
    const initType = String(data.get('init_type') || 'demo');

    // 禁用提交按钮防止重复点击
    const submitBtn = document.querySelector<HTMLButtonElement>('#onboarding-submit-btn');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.style.opacity = '0.7';
      submitBtn.textContent = '正在初始化工作空间…';
    }

    try {
      await state.completeOnboarding(teacherName, {
        theme,
        subject,
        grade,
        schoolName,
        initDemoData: initType === 'demo'
      });

      state.showToast(`欢迎您，${esc(teacherName)}！工作台已准备就绪。`);
      onCompleted();
    } catch (err) {
      alert(`初始化失败：${String(err)}`);
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.style.opacity = '1';
        submitBtn.innerHTML = `${Icons.Check({ size: 18 })}<span>完成设定，开启高效工作台</span>`;
      }
    }
  });
}

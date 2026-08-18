/**
 * 学科与课堂提效工具箱 (Subject Tools & Classroom Widgets)
 * 包含：课堂随机抽问点名、课堂限时专注倒计时、小组竞赛实时计分牌
 */
import { AppState } from '../../services/state';
import { Icons } from '../../icons';

let currentSubTool = 'picker';
let timerInterval: any = null;
let timerSeconds = 300; // 默认5分钟
let isTimerRunning = false;
let groupScores: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

export function renderSubjectsToolView(): string {
  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">智能 / 学科工具</p>
        <h1>课堂提效互动工具箱</h1>
        <p class="muted">课堂随机抽问点名器、随堂限时专注倒计时秒表与小组竞赛比分牌。</p>
      </div>
    </div>

    <!-- 顶部分类选项卡 -->
    <div class="subtabs" style="margin-bottom:20px">
      <button class="${currentSubTool === 'picker' ? 'selected' : ''}" data-tool-tab="picker" style="display:flex;align-items:center;gap:6px">${Icons.Shuffle({ size: 14 })} 课堂随机抽问点名器</button>
      <button class="${currentSubTool === 'timer' ? 'selected' : ''}" data-tool-tab="timer" style="display:flex;align-items:center;gap:6px">${Icons.Timer({ size: 14 })} 随堂限时专注倒计时</button>
      <button class="${currentSubTool === 'score' ? 'selected' : ''}" data-tool-tab="score" style="display:flex;align-items:center;gap:6px">${Icons.Trophy({ size: 14 })} 小组竞赛实时计分牌</button>
    </div>

    ${
      currentSubTool === 'picker'
        ? renderRandomPicker()
        : currentSubTool === 'timer'
        ? renderClassTimer()
        : renderGroupScores()
    }
  `;
}

function renderRandomPicker(): string {
  return `
    <article class="card" style="text-align:center;padding:40px 20px;max-width:720px;margin:0 auto">
      <h3 style="font-size:18px;color:#1e293b;margin:0 0 8px">课堂互动 · 幸运随机抽问</h3>
      <p class="muted" style="margin:0 0 24px;font-size:13px">点击开始按钮，系统将全班随机滚动并锁定回答学生。</p>

      <!-- 抽奖大字框 -->
      <div
        id="picker-display-box"
        style="width:min(460px,100%);height:140px;background:linear-gradient(135deg,var(--primary),var(--primary-dark));border-radius:20px;display:grid;place-items:center;margin:0 auto 28px;box-shadow:0 12px 30px rgba(43,127,255,0.3)"
      >
        <span id="picker-result-name" style="font-size:42px;font-weight:900;color:#ffffff;letter-spacing:2px">
          准备就绪
        </span>
      </div>

      <div style="display:flex;justify-content:center;gap:16px">
        <button class="primary" id="btn-start-pick" style="padding:14px 36px;font-size:16px;font-weight:bold;border-radius:12px;display:flex;align-items:center;gap:8px">
          ${Icons.Play({ size: 18 })} 开始随机抽取
        </button>
        <button class="outline" id="btn-stop-pick" style="padding:14px 28px;font-size:16px;display:none;align-items:center;gap:8px">
          ${Icons.Pause({ size: 18 })} 锁定学生
        </button>
      </div>
    </article>
  `;
}

function renderClassTimer(): string {
  const m = Math.floor(timerSeconds / 60);
  const s = timerSeconds % 60;
  const timeStr = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

  return `
    <article class="card" style="text-align:center;padding:36px 20px;max-width:720px;margin:0 auto">
      <h3 style="font-size:18px;color:#1e293b;margin:0 0 8px">随堂限时练习 · 倒计时秒表</h3>
      <p class="muted" style="margin:0 0 20px;font-size:13px">适用于课堂限时口算、随堂小测、小组限时讨论与背诵默写。</p>

      <!-- 预设时间快捷按钮 -->
      <div style="display:flex;justify-content:center;gap:10px;margin-bottom:24px">
        <button class="outline" data-set-time="180">3 分钟 (口算)</button>
        <button class="outline" data-set-time="300">5 分钟 (小测)</button>
        <button class="outline" data-set-time="600">10 分钟 (讨论)</button>
        <button class="outline" data-set-time="2700">45 分钟 (模考)</button>
      </div>

      <!-- 倒计时大字牌 -->
      <div
        id="timer-display"
        style="font-size:72px;font-weight:900;font-variant-numeric:tabular-nums;color:var(--primary);margin:10px 0 24px;font-family:monospace;text-shadow:0 4px 12px rgba(0,0,0,0.1)"
      >
        ${timeStr}
      </div>

      <div style="display:flex;justify-content:center;gap:14px">
        <button class="primary" id="btn-toggle-timer" style="padding:12px 32px;font-size:15px;font-weight:bold;display:flex;align-items:center;gap:6px">
          ${isTimerRunning ? `${Icons.Pause({ size: 16 })} 暂停计时` : `${Icons.Play({ size: 16 })} 开始计时`}
        </button>
        <button class="outline" id="btn-reset-timer" style="padding:12px 24px;font-size:15px;display:flex;align-items:center;gap:6px">
          ${Icons.Reset({ size: 16 })} 重置
        </button>
      </div>
    </article>
  `;
}

function renderGroupScores(): string {
  return `
    <article class="card">
      <div class="card-head">
        <div>
          <h3 style="font-size:16px">小组合作学习 · 竞赛即时比分牌</h3>
          <p class="muted" style="margin:4px 0 0;font-size:12px">课堂回答问题、小测比拼即时加减分，激发全员合作参与热情。</p>
        </div>
        <button class="outline" id="btn-reset-group-scores" style="display:flex;align-items:center;gap:5px">${Icons.Reset({ size: 14 })} 清零比分</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:16px">
        ${[1, 2, 3, 4, 5, 6]
          .map(g => {
            const sc = groupScores[g] || 0;
            return `
              <div style="background:#f8fafc;border:2px solid #e2e8f0;border-radius:14px;padding:20px;text-align:center">
                <span class="badge info" style="font-size:12px;padding:4px 10px">第 ${g} 学习小组</span>
                <div style="font-size:44px;font-weight:900;color:var(--primary);margin:12px 0">
                  ${sc} <small style="font-size:14px;color:#94a3b8">分</small>
                </div>
                <div style="display:flex;justify-content:center;gap:8px">
                  <button class="primary" style="padding:6px 14px;font-size:14px" data-mod-score="${g}:1">＋1</button>
                  <button class="primary" style="padding:6px 14px;font-size:14px" data-mod-score="${g}:2">＋2</button>
                  <button class="outline" style="padding:6px 14px;font-size:14px" data-mod-score="${g}:-1">－1</button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </article>
  `;
}

let pickInterval: any = null;

export function bindSubjectsToolEvents(onUpdate: () => void): void {
  const state = AppState.get();
  const students = state.activeClassStudents();

  // 选项卡
  document.querySelectorAll<HTMLElement>('[data-tool-tab]').forEach(btn => {
    btn.onclick = () => {
      currentSubTool = btn.dataset.toolTab!;
      onUpdate();
    };
  });

  // 随机点名逻辑
  const startPickBtn = document.querySelector('#btn-start-pick') as HTMLButtonElement;
  const stopPickBtn = document.querySelector('#btn-stop-pick') as HTMLButtonElement;
  const resultName = document.querySelector('#picker-result-name') as HTMLElement;

  startPickBtn?.addEventListener('click', () => {
    if (students.length === 0) {
      alert('当前班级暂无学生名单！');
      return;
    }
    startPickBtn.style.display = 'none';
    stopPickBtn.style.display = 'inline-block';

    pickInterval = setInterval(() => {
      const rand = students[Math.floor(Math.random() * students.length)];
      if (resultName) {
        resultName.textContent = rand.name;
      }
    }, 60);
  });

  stopPickBtn?.addEventListener('click', () => {
    clearInterval(pickInterval);
    startPickBtn.style.display = 'inline-block';
    stopPickBtn.style.display = 'none';
    state.showToast(`已选定学生：${resultName?.textContent}`);
  });

  // 倒计时逻辑
  document.querySelectorAll<HTMLElement>('[data-set-time]').forEach(btn => {
    btn.onclick = () => {
      timerSeconds = Number(btn.dataset.setTime);
      if (isTimerRunning) {
        clearInterval(timerInterval);
        isTimerRunning = false;
      }
      onUpdate();
    };
  });

  document.querySelector('#btn-toggle-timer')?.addEventListener('click', () => {
    if (isTimerRunning) {
      clearInterval(timerInterval);
      isTimerRunning = false;
    } else {
      isTimerRunning = true;
      timerInterval = setInterval(() => {
        if (timerSeconds > 0) {
          timerSeconds--;
          const disp = document.querySelector('#timer-display');
          if (disp) {
            const m = Math.floor(timerSeconds / 60);
            const s = timerSeconds % 60;
            disp.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
          }
        } else {
          clearInterval(timerInterval);
          isTimerRunning = false;
          alert('随堂限时倒计时结束！请同学们停笔。');
          onUpdate();
        }
      }, 1000);
    }
    onUpdate();
  });

  document.querySelector('#btn-reset-timer')?.addEventListener('click', () => {
    clearInterval(timerInterval);
    isTimerRunning = false;
    timerSeconds = 300;
    onUpdate();
  });

  // 比分牌逻辑
  document.querySelectorAll<HTMLElement>('[data-mod-score]').forEach(btn => {
    btn.onclick = () => {
      const [gStr, deltaStr] = btn.dataset.modScore!.split(':');
      const g = Number(gStr);
      const delta = Number(deltaStr);
      groupScores[g] = Math.max(0, (groupScores[g] || 0) + delta);
      onUpdate();
    };
  });

  document.querySelector('#btn-reset-group-scores')?.addEventListener('click', () => {
    if (confirm('确认清零所有小组比分吗？')) {
      groupScores = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
      onUpdate();
    }
  });
}

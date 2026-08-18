/**
 * 智能助手与文案生成工作台 (Smart AI Assistant)
 */
import { AppState, uid, today } from '../../services/state';
import { Icons } from '../../icons';

let currentTool = 'comment';

export function renderAssistantView(): string {
  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">智能 / 智能助手</p>
        <h1>班主任文案智能工作台</h1>
        <p class="muted">期末评语定制、家长会发言稿提纲、班级温馨通知排版与主题班会策划案。</p>
      </div>
    </div>

    <!-- 顶部分类选项卡 -->
    <div class="subtabs" style="margin-bottom:20px">
      <button class="${currentTool === 'comment' ? 'selected' : ''}" data-assist-tool="comment" style="display:flex;align-items:center;gap:6px">${Icons.FileText({ size: 14 })} 期末个性化评语生成</button>
      <button class="${currentTool === 'speech' ? 'selected' : ''}" data-assist-tool="speech" style="display:flex;align-items:center;gap:6px">${Icons.Mic({ size: 14 })} 家长会发言大纲提纲</button>
      <button class="${currentTool === 'notice' ? 'selected' : ''}" data-assist-tool="notice" style="display:flex;align-items:center;gap:6px">${Icons.Megaphone({ size: 14 })} 班级通知与温馨提醒排版</button>
      <button class="${currentTool === 'meeting' ? 'selected' : ''}" data-assist-tool="meeting" style="display:flex;align-items:center;gap:6px">${Icons.Lightbulb({ size: 14 })} 经典主题班会教案策划</button>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1.2fr;gap:20px">
      <!-- 左侧：参数输入面板 -->
      <article class="card">
        ${renderToolInputs(currentTool)}
      </article>

      <!-- 右侧：生成结果与快捷操作 -->
      <article class="card" style="display:flex;flex-direction:column;justify-content:space-between">
        <div>
          <div class="card-head">
            <h3 style="font-size:15px">智能生成结果预览</h3>
            <span class="badge success" id="status-badge">就绪</span>
          </div>

          <textarea
            id="assist-output-text"
            rows="14"
            style="width:100%;border:1px solid #cbd5e1;border-radius:10px;padding:12px;font-size:13px;color:#1e293b;line-height:1.6;box-sizing:border-box;background:#f8fafc"
            placeholder="点击左侧「立即生成」获取优质内容..."
          ></textarea>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;border-top:1px solid #f1f5f9;padding-top:12px">
          <small style="color:#94a3b8">支持一键复制到剪贴板或二次编辑</small>
          <div style="display:flex;gap:10px">
            <button class="outline" id="btn-copy-result" style="display:flex;align-items:center;gap:5px">${Icons.Copy({ size: 13 })} 复制文案</button>
            <button class="primary" id="btn-save-as-notice" style="display:${currentTool === 'notice' ? 'inline-flex' : 'none'};align-items:center;gap:5px">
              ${Icons.Plus({ size: 14 })} 一键发布为班级通知
            </button>
          </div>
        </div>
      </article>
    </div>
  `;
}

function renderToolInputs(tool: string): string {
  if (tool === 'comment') {
    return `
      <div class="card-head">
        <h3 style="font-size:15px">学生特征与评语参数</h3>
      </div>
      <div class="form-grid" style="grid-template-columns:1fr;gap:12px">
        <label>
          学生姓名
          <input id="in-name" value="陈雨桐" placeholder="输入学生姓名" />
        </label>
        <label>
          学生性格特质
          <select id="in-trait">
            <option value="沉稳自律、刻苦钻研、成绩拔尖">沉稳自律 · 成绩拔尖领跑型</option>
            <option value="思维敏捷、活跃外向、偶有浮躁">思维敏捷 · 潜力无限待发型</option>
            <option value="为人热心、文体特长、集体感强">热心开朗 · 艺体活跃骨干型</option>
            <option value="性格内向、默默努力、需要激励">内向踏实 · 勤奋需要肯定型</option>
          </select>
        </label>
        <label>
          学期突出表现 / 闪光点
          <input id="in-highlight" value="数学成绩进步显著，主动担任学习互助小组长" />
        </label>
        <label>
          期望与寄语方向
          <input id="in-wish" value="保持坚毅从容心态，冲刺高考理想名校" />
        </label>
        <button class="primary" id="btn-generate-ai" style="margin-top:8px;padding:11px;display:flex;align-items:center;justify-content:center;gap:6px">${Icons.Sparkles({ size: 15 })} 立即生成期末评语</button>
      </div>
    `;
  }

  if (tool === 'speech') {
    return `
      <div class="card-head">
        <h3 style="font-size:15px">家长会发言大纲参数</h3>
      </div>
      <div class="form-grid" style="grid-template-columns:1fr;gap:12px">
        <label>
          家长会阶段
          <select id="in-speech-stage">
            <option value="期中考试后考情分析与总结家长会">期中考试后 · 考情分析与家校协同</option>
            <option value="高三/初三新学期中高考冲刺誓师家长会">中高考百日冲刺 · 心理赋能与冲刺誓师</option>
            <option value="开学初学期规划与班级常规家长会">开学初 · 班级常规与家校共育</option>
            <option value="期末总结与假期安全指引家长会">期末 · 成果汇报与寒暑假安全指引</option>
          </select>
        </label>
        <label>
          核心强调重点
          <input id="in-speech-focus" value="关注学生考前心理健康、科学作息调整、手机与作息时间管理" />
        </label>
        <button class="primary" id="btn-generate-ai" style="margin-top:8px;padding:11px;display:flex;align-items:center;justify-content:center;gap:6px">${Icons.Sparkles({ size: 15 })} 立即生成发言大纲</button>
      </div>
    `;
  }

  if (tool === 'notice') {
    return `
      <div class="card-head">
        <h3 style="font-size:15px">通知类型与关键信息</h3>
      </div>
      <div class="form-grid" style="grid-template-columns:1fr;gap:12px">
        <label>
          通知类型
          <select id="in-notice-type">
            <option value="清明/五一假期安全提醒与放假安排">节假日放假安排与安全家校责任书</option>
            <option value="春季研学实践活动家长知情同意书">研学旅行 / 户外集体活动通知</option>
            <option value="期中/期末考试考场纪律与准备要求">重要考试安排与考风考纪提醒</option>
            <option value="季节性传染病防控与体温监测提醒">健康晨检与卫生防疫温馨提示</option>
          </select>
        </label>
        <label>
          具体时间安排
          <input id="in-notice-time" value="本周五下午 16:30 离校，下周二早 7:30 返校" />
        </label>
        <button class="primary" id="btn-generate-ai" style="margin-top:8px;padding:11px;display:flex;align-items:center;justify-content:center;gap:6px">${Icons.Sparkles({ size: 15 })} 立即生成排版通知</button>
      </div>
    `;
  }

  return `
    <div class="card-head">
      <h3 style="font-size:15px">主题班会策划参数</h3>
    </div>
    <div class="form-grid" style="grid-template-columns:1fr;gap:12px">
      <label>
        主题方向
        <select id="in-meeting-theme">
          <option value="《点燃激情 · 决胜高考》高考誓师与方法指导">高考/中考冲刺誓师班会</option>
          <option value="《守护青春 · 拒绝校园欺凌》法治安全主题">防校园欺凌与法治安全班会</option>
          <option value="《学会感恩 · 与爱同行》家国情怀主题">感恩父母与师长主题班会</option>
          <option value="《告别拖延 · 高效时间管理》学习方法主题">科学学习方法与自律班会</option>
        </select>
      </label>
      <label>
        计划时长
        <input id="in-meeting-duration" value="45 分钟（标准一节班会课）" />
      </label>
      <button class="primary" id="btn-generate-ai" style="margin-top:8px;padding:11px;display:flex;align-items:center;justify-content:center;gap:6px">${Icons.Sparkles({ size: 15 })} 立即生成策划案</button>
    </div>
  `;
}

export function bindAssistantEvents(onUpdate: () => void): void {
  const state = AppState.get();

  // 工具切换
  document.querySelectorAll<HTMLElement>('[data-assist-tool]').forEach(btn => {
    btn.onclick = () => {
      currentTool = btn.dataset.assistTool!;
      onUpdate();
    };
  });

  // 复制结果
  document.querySelector('#btn-copy-result')?.addEventListener('click', async () => {
    const txt = (document.querySelector('#assist-output-text') as HTMLTextAreaElement)?.value;
    if (!txt) {
      alert('暂无内容可复制！');
      return;
    }
    await navigator.clipboard.writeText(txt);
    state.showToast('文案已复制到剪贴板');
  });

  // 一键发布通知
  document.querySelector('#btn-save-as-notice')?.addEventListener('click', async () => {
    const txt = (document.querySelector('#assist-output-text') as HTMLTextAreaElement)?.value;
    if (!txt) return;
    await state.db.execute('INSERT INTO notices(id,title,type,content,date) VALUES(?,?,?,?,?)', [
      uid('notice'),
      '智能助手生成的班级通知',
      '工作通知',
      txt,
      today()
    ]);
    await state.refresh();
    state.showToast('已发布为班级通知');
  });

  // 生成按钮
  document.querySelector('#btn-generate-ai')?.addEventListener('click', () => {
    const out = document.querySelector('#assist-output-text') as HTMLTextAreaElement;
    const badge = document.querySelector('#status-badge') as HTMLElement;
    if (!out) return;

    badge.textContent = '生成完成';
    badge.className = 'badge success';

    if (currentTool === 'comment') {
      const name = (document.querySelector('#in-name') as HTMLInputElement)?.value || '同学';
      const trait = (document.querySelector('#in-trait') as HTMLSelectElement)?.value || '自律刻苦';
      const hl = (document.querySelector('#in-highlight') as HTMLInputElement)?.value || '表现优异';
      const wish = (document.querySelector('#in-wish') as HTMLInputElement)?.value || '再创佳绩';

      out.value = `【期末班主任寄语 · ${name}】\n\n${name}同学：\n\n在过去的这一学期里，你展现出了${trait}的优秀品质。特别是在近期，你${hl}，不仅展现了扎实的学养，更为班集体树立了积极向上的模范榜样。\n\n“追风赶月莫停留，平平仄仄是前程。”希望在接下来的学习征程中，你能${wish}。沉静笃行，勇毅争先，老师深信你定能绽放出最为璀璨的光彩！\n\n—— 班主任寄语 · ${today()}`;
    } else if (currentTool === 'speech') {
      const stage = (document.querySelector('#in-speech-stage') as HTMLSelectElement)?.value || '家长会';
      const focus = (document.querySelector('#in-speech-focus') as HTMLInputElement)?.value || '家校合作';

      out.value = `【班主任发言大纲 · ${stage}】\n\n一、开场致辞与学期班况总览（5分钟）\n  1. 感谢各位家长在百忙之中准时参会，支持班级工作。\n  2. 简要回顾本阶段班级整体学风、出勤与凝聚力建设成效。\n\n二、学情深度剖析与关键数据汇报（15分钟）\n  1. 历次考试成绩梯队分布、各学科平均分与进退步亮点。\n  2. 剖析共性薄弱环节：审题严谨度、复习时间分配。\n\n三、家校共育核心提醒（15分钟）\n  ● 重点强调：${focus}\n  1. 营造安静温馨的家庭备考环境，多倾听、少比较、少唠叨。\n  2. 严格管理手机与网络使用，保证每天充足高质量睡眠。\n  3. 密切关注情绪波动，遇到困惑及时与班主任及任课老师双向互通。\n\n四、结语与互动答疑（10分钟）\n  愿我们携手同心，做孩子最坚实有力的后盾！`;
    } else if (currentTool === 'notice') {
      const ntype = (document.querySelector('#in-notice-type') as HTMLSelectElement)?.value || '放假通知';
      const ntime = (document.querySelector('#in-notice-time') as HTMLInputElement)?.value || '按时作息';

      out.value = `【班级重要通知 · ${ntype}】\n\n尊敬的各位家长、亲爱的同学们：\n\n为了保障学生的身心健康与假期安全，现将相关事宜通知如下：\n\n一、时间安排\n  ● 具体时间：${ntime}\n\n二、假期安全重点提示\n  1. 交通安全：出行遵守交规，严禁乘坐无资质车辆，未满16周岁严禁骑电动车。\n  2. 防溺水安全：牢记“六不准”，远离野外水域与无安全设施场所。\n  3. 居家与消防安全：注意用电用火安全，预防高空坠物与电信网络诈骗。\n  4. 规律作息：合理规划假期作业，控制电子产品使用时间。\n\n感谢各位家长长期以来对班级教育教学工作的理解与鼎力支持！\n\n高三（2）班班主任 · 敬上\n${today()}`;
    } else {
      const mtheme = (document.querySelector('#in-meeting-theme') as HTMLSelectElement)?.value || '主题班会';

      out.value = `【主题班会教案策划案 · ${mtheme}】\n\n一、班会目标\n  1. 统一思想，激发全体同学的内驱力与奋斗信念。\n  2. 指导掌握科学的时间管理与高效抗挫心理调试技巧。\n\n二、班会准备\n  1. 制作多媒体 PPT，精选励志短视频（3分钟）。\n  2. 安排班长、学习委员以及进步生代表准备 2 分钟微发言。\n\n三、班会流程设计（45分钟）\n  【导入 5min】播放导入视频，抛出引思问题，激活现场氛围。\n  【榜样 10min】优秀学生经验分享：如何克服拖延与焦虑。\n  【剖析 15min】班主任专题微讲座：攻坚克难的四大科学法则。\n  【互动 10min】小组互动讨论：写下当前最大的困惑与破解对策。\n  【誓师 5min】全班起立，集体庄严宣誓，明确阶段奋斗目标。\n\n四、班会总结与延伸落实\n  课后由宣传委员在班级后黑板更新本期奋斗标语，各小组张贴目标卡。`;
    }
  });
}

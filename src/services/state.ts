import { DatabaseAdapter, initDatabase } from '../db';
import { BackupManager } from '../backup';
import { Row, AppSettings } from '../types';

export const esc = (v: any) =>
  String(v ?? '').replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]!));

export const uid = (p = 'id') => `${p}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
export const today = () => new Date().toISOString().slice(0, 10);
export const fmt = (n: number) => new Intl.NumberFormat('zh-CN').format(n);

export const ALL_TABLES = [
  'classes', 'students', 'exams', 'scores', 'attendance',
  'leaves', 'homework', 'todos', 'communications', 'notices',
  'points', 'violations', 'logs', 'activities', 'holidays', 'resources',
  'seating', 'class_funds', 'safety_checks'
];

export class AppState {
  private static instance: AppState;
  public db!: DatabaseAdapter;
  public backupManager!: BackupManager;
  public current = 'dashboard';
  public currentClass = 'all';
  public settings: AppSettings = {
    teacher_name: '',
    theme: 'blue',
    clock: true,
    phone_mask: true,
    semester_start: '2026-02-25',
    semester_end: '2026-07-05',
    retirement_date: '2035-09-01',
    onboarding_completed: false,
    school_name: '',
    subject: ''
  };
  public cache: Record<string, Row[]> = {};
  public listeners: (() => void)[] = [];

  public static get(): AppState {
    if (!AppState.instance) {
      AppState.instance = new AppState();
    }
    return AppState.instance;
  }

  async init(): Promise<void> {
    this.db = await initDatabase();
    this.backupManager = new BackupManager(this.db);
    await this.db.execute(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);`);

    const tables: Record<string, string> = {
      classes: `id TEXT PRIMARY KEY,name TEXT,grade TEXT,room TEXT,teacher TEXT,student_count INTEGER DEFAULT 0`,
      students: `id TEXT PRIMARY KEY,class_id TEXT,name TEXT,student_no TEXT,gender TEXT,phone TEXT,dormitory INTEGER DEFAULT 0,position TEXT,tags TEXT,family TEXT,parent TEXT,attendance REAL DEFAULT 1,late INTEGER DEFAULT 0,absent INTEGER DEFAULT 0,score REAL DEFAULT 0,score_full REAL DEFAULT 0,rank INTEGER DEFAULT 0,warning TEXT,points INTEGER DEFAULT 0,group_no INTEGER DEFAULT 1`,
      exams: `id TEXT PRIMARY KEY,name TEXT,date TEXT,full_score INTEGER DEFAULT 100,subjects TEXT,total INTEGER DEFAULT 0`,
      scores: `id TEXT PRIMARY KEY,exam_id TEXT,student_id TEXT,total REAL,rank INTEGER,subjects TEXT`,
      attendance: `id TEXT PRIMARY KEY,student_id TEXT,date TEXT,status TEXT`,
      leaves: `id TEXT PRIMARY KEY,student_id TEXT,type TEXT,start_date TEXT,end_date TEXT,reason TEXT,status TEXT`,
      homework: `id TEXT PRIMARY KEY,title TEXT,subject TEXT,class_id TEXT,assign_date TEXT,due_date TEXT,submitted TEXT,missing TEXT,excellent TEXT`,
      todos: `id TEXT PRIMARY KEY,content TEXT,priority TEXT,quadrant TEXT,due_date TEXT,done INTEGER DEFAULT 0`,
      communications: `id TEXT PRIMARY KEY,student_id TEXT,date TEXT,method TEXT,content TEXT,followup TEXT,status TEXT`,
      notices: `id TEXT PRIMARY KEY,title TEXT,type TEXT,content TEXT,date TEXT`,
      points: `id TEXT PRIMARY KEY,student_id TEXT,points INTEGER,reason TEXT,date TEXT,type TEXT`,
      violations: `id TEXT PRIMARY KEY,student_id TEXT,date TEXT,type TEXT,description TEXT,handling TEXT`,
      logs: `id TEXT PRIMARY KEY,date TEXT,content TEXT,hours REAL DEFAULT 0,mood TEXT,reflection TEXT`,
      activities: `id TEXT PRIMARY KEY,name TEXT,type TEXT,date TEXT,status TEXT,leader TEXT,students TEXT,summary TEXT,location TEXT`,
      holidays: `id TEXT PRIMARY KEY,name TEXT,date TEXT,icon TEXT,type TEXT`,
      resources: `id TEXT PRIMARY KEY,title TEXT,type TEXT,link TEXT,note TEXT,icon TEXT`,
      seating: `id TEXT PRIMARY KEY,class_id TEXT,rows INTEGER DEFAULT 6,cols INTEGER DEFAULT 8,layout TEXT`,
      class_funds: `id TEXT PRIMARY KEY,class_id TEXT,date TEXT,type TEXT,amount REAL,title TEXT,handler TEXT,note TEXT`,
      safety_checks: `id TEXT PRIMARY KEY,title TEXT,location TEXT,risk_level TEXT,status TEXT,date TEXT,handler TEXT,solution TEXT`
    };

    for (const [name, schema] of Object.entries(tables)) {
      await this.db.execute(`CREATE TABLE IF NOT EXISTS ${name} (${schema})`);
    }

    const setRows = await this.db.select<Row[]>('SELECT key,value FROM settings');
    if (setRows && setRows.length) {
      setRows.forEach(r => {
        try {
          this.settings[r.key] = typeof r.value === 'string' ? JSON.parse(r.value) : r.value;
        } catch {
          this.settings[r.key] = r.value;
        }
      });
    }

    await this.refresh();
  }

  async saveSetting(k: string, v: any): Promise<void> {
    this.settings[k] = v;
    await this.db.execute('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)', [k, JSON.stringify(v)]);
  }

  async all(table: string): Promise<Row[]> {
    this.cache[table] = await this.db.select<Row[]>(`SELECT * FROM ${table}`);
    return this.cache[table];
  }

  async refresh(): Promise<void> {
    for (const t of ALL_TABLES) {
      await this.all(t);
    }
    this.notify();
  }

  async seed(teacherName?: string): Promise<void> {
    const tName = teacherName?.trim() || this.settings.teacher_name || '老师';
    await this.saveSetting('teacher_name', tName);
    await this.saveSetting('theme', this.settings.theme || 'blue');
    await this.saveSetting('clock', true);
    await this.saveSetting('phone_mask', true);
    await this.saveSetting('semester_start', '2026-02-25');
    await this.saveSetting('semester_end', '2026-07-05');
    await this.saveSetting('retirement_date', '2035-09-01');
    await this.saveSetting('onboarding_completed', true);

    // 清理旧样本数据防止主键冲突
    for (const t of ALL_TABLES) {
      await this.db.execute(`DELETE FROM ${t}`);
    }

    const cls = [
      ['c1', '高三（2）班', '高三', '启明楼 302'],
      ['c2', '高一（5）班', '高一', '博学楼 205']
    ];
    for (const [id, name, grade, room] of cls) {
      await this.db.execute('INSERT OR REPLACE INTO classes(id,name,grade,room,teacher,student_count) VALUES(?,?,?,?,?,?)', [
        id, name, grade, room, tName, 24
      ]);
    }

    const surnames = ['张', '李', '王', '赵', '刘', '陈', '杨', '黄', '周', '吴', '徐', '孙'];
    const names = ['子轩', '雨桐', '浩宇', '欣怡', '博文', '思远', '语嫣', '嘉诚', '若曦', '明哲', '佳宁', '梓涵'];
    const positions = ['班长', '团支书', '学习委员', '纪律委员', '文娱委员', '体育委员', '劳动委员', '数学课代表', '英语课代表', '语文课代表'];

    const studentIds: string[] = [];
    for (let c = 0; c < 2; c++) {
      for (let i = 0; i < 24; i++) {
        const id = `s${c}_${i}`;
        studentIds.push(id);
        const score = 385 + ((i * 7) % 70);
        const position = i < positions.length ? positions[i] : '';
        const warning = i === 5 ? '体质易过敏' : i === 12 ? '特困生' : i === 18 ? '单亲家庭' : '';
        const tags = i % 2 === 0 ? '自律,品学兼优' : '活泼外向,有潜力';

        await this.db.execute(
          'INSERT OR REPLACE INTO students(id,class_id,name,student_no,gender,phone,dormitory,position,tags,family, parent,attendance,score,score_full,rank,warning,points,group_no) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
          [
            id,
            cls[c][0],
            surnames[(i + c) % surnames.length] + names[(i * 3 + c) % names.length],
            `2026${c + 1}${String(i + 1).padStart(2, '0')}`,
            i % 2 ? '女' : '男',
            `138${String(10000000 + i + c * 30)}`,
            i % 3 === 0 ? '1' : '0',
            position,
            tags,
            i % 7 === 0 ? '单亲家庭' : '',
            i % 5 === 0 ? '王女士 (母亲)' : '张先生 (父亲)',
            0.96 - (i % 5) * 0.01,
            score,
            450,
            i + 1,
            warning,
            80 - (i % 8) * 5,
            (i % 6) + 1
          ]
        );
      }
    }

    // 待办任务样本
    const todoList = [
      ['完成第一次月考成绩质量分析报告', '高', '紧急重要', today(), 0],
      ['组织周三下午主题班会《高考百日誓师》', '高', '紧急重要', today(), 0],
      ['核对高三贫困生助学金申请材料', '中', '重要不紧急', today(), 0],
      ['排查春季宿舍安全用电隐患', '中', '重要不紧急', today(), 1],
      ['批改周练数学综合试卷', '低', '紧急不重要', today(), 1],
      ['与后进生小张及家长进行电话沟通', '高', '紧急重要', today(), 0]
    ];
    for (const [content, priority, quadrant, due_date, done] of todoList) {
      await this.db.execute('INSERT OR REPLACE INTO todos VALUES(?,?,?,?,?,?)', [
        uid('todo'), content, priority, quadrant, due_date, done
      ]);
    }

    // 作业管理样本
    const hwList = [
      ['hw_1', '数学必修三导数综合练习卷 A', '数学', 'c1', '2026-03-24', '2026-03-26', JSON.stringify(studentIds.slice(0, 20)), JSON.stringify(studentIds.slice(20, 24)), JSON.stringify(studentIds.slice(0, 5))],
      ['hw_2', '高考英语阅读理解专项特训（3篇）', '英语', 'c1', '2026-03-25', '2026-03-27', JSON.stringify(studentIds.slice(0, 22)), JSON.stringify(studentIds.slice(22, 24)), JSON.stringify(studentIds.slice(2, 6))],
      ['hw_3', '语文文言文名句名篇背诵默写（卷八）', '语文', 'c1', '2026-03-26', '2026-03-28', JSON.stringify(studentIds.slice(0, 18)), JSON.stringify(studentIds.slice(18, 24)), JSON.stringify(studentIds.slice(0, 4))]
    ];
    for (const [id, title, subject, class_id, assign_date, due_date, submitted, missing, excellent] of hwList) {
      await this.db.execute('INSERT OR REPLACE INTO homework VALUES(?,?,?,?,?,?,?,?,?)', [
        id, title, subject, class_id, assign_date, due_date, submitted, missing, excellent
      ]);
    }

    // 请假管理样本
    const leaveList = [
      ['lv_1', 's0_3', '病假', '2026-03-26', '2026-03-27', '急性重感冒发烧，遵医嘱输液休息', '已批准'],
      ['lv_2', 's0_8', '事假', '2026-03-27', '2026-03-27', '参加全省高中生数学奥赛复赛', '已批准'],
      ['lv_3', 's0_15', '病假', '2026-03-28', '2026-03-29', '牙痛拔智齿就诊', '待审批']
    ];
    for (const [id, student_id, type, start_date, end_date, reason, status] of leaveList) {
      await this.db.execute('INSERT OR REPLACE INTO leaves VALUES(?,?,?,?,?,?,?)', [
        id, student_id, type, start_date, end_date, reason, status
      ]);
    }

    // 家校沟通样本
    const commList = [
      ['cm_1', 's0_0', '2026-03-25', '电话沟通', '向家长通报近期该生在数学上的显著突破，建议继续保持自律心态。', '已完成', '已反馈'],
      ['cm_2', 's0_5', '2026-03-24', '家长面谈', '就该生近期晚自习走神情况与家长深入交流，家长表示在家将加强作息监督。', '两周后回访', '需跟进'],
      ['cm_3', 's0_12', '2026-03-22', '微信沟通', '落实特困家庭助学金申请流程，已指导家长完成材料签署。', '已完成', '已反馈']
    ];
    for (const [id, student_id, date, method, content, followup, status] of commList) {
      await this.db.execute('INSERT OR REPLACE INTO communications VALUES(?,?,?,?,?,?,?)', [
        id, student_id, date, method, content, followup, status
      ]);
    }

    // 德育活动样本
    const actList = [
      ['act_1', '“决战高考 · 逐梦远航”百日誓师主题班会', '主题班会', '2026-03-20', '已完成', '班长与学习委员', '全班同学', '全班同学庄严宣誓，明确奋斗目标，班级凝聚力大幅提升。', '启明楼 302'],
      ['act_2', '高三年级春季校园拔河友谊赛', '文体活动', '2026-03-28', '筹备中', '体育委员', '代表队 15 人', '增强班级体魄与团队合作意识，目前正在抽签与排练。', '学校主操场'],
      ['act_3', '清明前夕爱国主义教育与烈士陵园研学', '社会实践', '2026-04-03', '筹备中', '团支书', '全班同学', '缅怀革命先烈，厚植家国情怀。', '市烈士陵园']
    ];
    for (const [id, name, type, date, status, leader, students, summary, location] of actList) {
      await this.db.execute('INSERT OR REPLACE INTO activities VALUES(?,?,?,?,?,?,?,?,?)', [
        id, name, type, date, status, leader, students, summary, location
      ]);
    }

    // 德育积分流水样本
    const pointList = [
      ['pt_1', 's0_0', 5, '在全校理化生实验大赛中荣获一等奖', today(), '奖励加分'],
      ['pt_2', 's0_2', 3, '主动辅导后进同学功课，团结互助', today(), '日常表彰'],
      ['pt_3', 's0_7', -2, '早自习迟到 15 分钟', today(), '纪律扣分'],
      ['pt_4', 's0_4', 5, '主动参与教室卫生死角义务大扫除', today(), '劳动加分']
    ];
    for (const [id, student_id, points, reason, date, type] of pointList) {
      await this.db.execute('INSERT OR REPLACE INTO points VALUES(?,?,?,?,?,?)', [
        id, student_id, points, reason, date, type
      ]);
    }

    // 工作日志样本
    const logList = [
      ['log_1', '2026-03-26', '今日完成了周练成绩的初步统计，高三（2）班数学平均分较上次提升 4.2 分，重点关注学生小李有明显起色。', 8.5, '充实', '明日需要重点跟进小张的作业完成质量，并在班会强调考风考纪。'],
      ['log_2', '2026-03-25', '巡查早读与课间操，整体出勤良好，高三（2）班卫生检查获得满分流旗流动。', 8.0, '愉悦', '下周要提前准备清明假期的安全责任书与家长告知书。']
    ];
    for (const [id, date, content, hours, mood, reflection] of logList) {
      await this.db.execute('INSERT OR REPLACE INTO logs VALUES(?,?,?,?,?,?)', [
        id, date, content, hours, mood, reflection
      ]);
    }

    // 安全排查样本
    const safetyList = [
      ['sf_1', '教学楼 302 教室后排插座松动排查', '启明楼 302 教室', '中风险', '已整改', '2026-03-24', '电工师傅已更换阻燃绝缘插座面板', '已通过安全验收'],
      ['sf_2', '男生宿舍 402 室违规大功率电器排查', '男生宿舍楼 402', '低风险', '已整改', '2026-03-22', '宿管老师查收并进行安全用电警示教育', '已由家长带回'],
      ['sf_3', '春季传染病防控与教室开窗通风督查', '全班教室与走廊', '低风险', '常态化', '2026-03-26', '每日早中晚专人开窗通风并登记体温', '持续落实中']
    ];
    for (const [id, title, location, risk_level, status, date, handler, solution] of safetyList) {
      await this.db.execute('INSERT OR REPLACE INTO safety_checks VALUES(?,?,?,?,?,?,?,?)', [
        id, title, location, risk_level, status, date, handler, solution
      ]);
    }

    // 班费账本样本
    const fundList = [
      ['fd_1', 'c1', '2026-03-01', '收入', 1200.0, '学期初班委统筹班费收取（50元/人）', '生活委员', '48人已全部缴齐'],
      ['fd_2', 'c1', '2026-03-08', '支出', 160.0, '购买第一阶段黑板报颜料与彩纸', '宣传委员', '附正规机打发票'],
      ['fd_3', 'c1', '2026-03-15', '支出', 320.0, '购买月考冲刺励志文具奖品（笔记本与中性笔）', '生活委员', '用于表彰进步显著学生']
    ];
    for (const [id, class_id, date, type, amount, title, handler, note] of fundList) {
      await this.db.execute('INSERT OR REPLACE INTO class_funds VALUES(?,?,?,?,?,?,?,?)', [
        id, class_id, date, type, amount, title, handler, note
      ]);
    }

    // 常用资源书签样本
    const resList = [
      ['res_1', '国家中小学智慧教育平台', '官方平台', 'https://www.zxx.edu.cn/', '教育部权威精品课资源、教材配套与教学教研资源', 'globe'],
      ['res_2', '学科网 (ZXXK.COM)', '备课题库', 'https://www.zxxk.com/', '海量全国名校高考试卷、同步练习与导学案下载', 'globe'],
      ['res_3', '希沃白板云课件库', '多媒体教学', 'https://easinote.seewo.com/', '互动白板课件与课堂游戏化教学工具', 'globe'],
      ['res_4', '问卷星（班级调查与统计）', '班级管理', 'https://www.wjx.cn/', '家校问卷收集、活动报名、健康信息快速统计', 'globe'],
      ['res_5', '智学网教师端', '成绩诊断', 'https://www.zhixue.com/', '全自动阅卷、小题得分率与历次考试进退步分析', 'globe'],
      ['res_6', '中国班主任网', '专业成长', 'http://www.chinabzr.com/', '班主任治班育人经验、德育案例、优秀主题班会教案库', 'globe']
    ];
    for (const [id, title, type, link, note, icon] of resList) {
      await this.db.execute('INSERT OR REPLACE INTO resources VALUES(?,?,?,?,?,?)', [
        id, title, type, link, note, icon
      ]);
    }

    // 日历节假日样本
    const holiList = [
      ['hl_1', '清明节放假', '2026-04-04', 'calendar', '法定节假日'],
      ['hl_2', '劳动节放假', '2026-05-01', 'calendar', '法定节假日'],
      ['hl_3', '全国高考（倒计时）', '2026-06-07', 'calendar', '核心大考'],
      ['hl_4', '期末统一考试', '2026-06-28', 'calendar', '学期大考'],
      ['hl_5', '暑假开启', '2026-07-06', 'calendar', '学期节点']
    ];
    for (const [id, name, date, icon, type] of holiList) {
      await this.db.execute('INSERT OR REPLACE INTO holidays VALUES(?,?,?,?,?)', [
        id, name, date, icon, type
      ]);
    }

    // 考试与成绩样本
    await this.db.execute('INSERT OR REPLACE INTO exams VALUES(?,?,?,?,?)', [
      'exam_1', '第一次高三综合模拟月考', '2026-03-28', 450, '语文,数学,英语,物理,化学', 450
    ]);

    for (let i = 0; i < studentIds.length; i++) {
      const sid = studentIds[i];
      const score = 385 + ((i * 7) % 70);
      await this.db.execute('INSERT OR REPLACE INTO scores VALUES(?,?,?,?,?,?)', [
        uid('score'),
        'exam_1',
        sid,
        score,
        (i % 24) + 1,
        JSON.stringify({ 语文: 95 + (i % 20), 数学: 90 + (i % 25), 英语: 88 + (i % 22), 物理: 62 + (i % 15), 化学: 58 + (i % 14) })
      ]);
    }

    await this.refresh();
  }

  async completeOnboarding(
    teacherName: string,
    options: {
      theme?: string;
      schoolName?: string;
      subject?: string;
      grade?: string;
      className?: string;
      initDemoData?: boolean;
    }
  ): Promise<void> {
    const tName = teacherName.trim() || '老师';
    await this.saveSetting('teacher_name', tName);
    await this.saveSetting('theme', options.theme || 'blue');
    await this.saveSetting('school_name', options.schoolName || '');
    await this.saveSetting('subject', options.subject || '');
    await this.saveSetting('onboarding_completed', true);

    if (options.initDemoData) {
      await this.seed(tName);
    } else {
      for (const t of ALL_TABLES) {
        await this.db.execute(`DELETE FROM ${t}`);
      }

      const classId = uid('c');
      const className = options.className || `${options.grade || '高一'}（1）班`;
      const grade = options.grade || '高一';
      await this.db.execute(
        'INSERT OR REPLACE INTO classes(id,name,grade,room,teacher,student_count) VALUES(?,?,?,?,?,?)',
        [classId, className, grade, '教学楼 101', tName, 0]
      );
      this.currentClass = classId;
      await this.db.execute('INSERT OR REPLACE INTO todos VALUES(?,?,?,?,?,?)', [
        uid('todo'),
        '完成班级基础档案与学生名单录入',
        '高',
        '紧急重要',
        today(),
        0
      ]);
      await this.db.execute('INSERT OR REPLACE INTO notices VALUES(?,?,?,?,?)', [
        uid('notice'),
        '班主任工作台已创建',
        '系统通知',
        `欢迎 ${tName} 开始使用班级管理工作台！`,
        today()
      ]);
    }

    await this.refresh();
  }

  activeClassStudents(): Row[] {
    return (this.cache.students || []).filter(s => this.currentClass === 'all' || s.class_id === this.currentClass);
  }

  subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify(): void {
    this.listeners.forEach(l => l());
  }

  showToast(message: string, isOk = true): void {
    const toast = document.createElement('div');
    toast.className = `app-toast ${isOk ? 'toast-ok' : 'toast-error'}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }
}

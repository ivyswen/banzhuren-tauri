/**
 * 数据库备份与恢复业务逻辑及快照管理
 */
import { DatabaseAdapter } from './db';
import { saveDialog, openDialog, invokeCommand } from './platform';

export interface BackupSnapshot {
  id: string;
  name: string;
  tag: 'manual' | 'auto' | 'pre-restore' | 'milestone';
  tagLabel: string;
  createdAt: string;
  recordCount: number;
  sizeBytes: number;
  tableStats: Record<string, number>;
  data: string;
}

export interface BackupInspection {
  isValid: boolean;
  format: 'json' | 'sqlite';
  fileName: string;
  sizeBytes: number;
  totalRecords: number;
  tableStats: Record<string, number>;
  classesCount: number;
  studentsCount: number;
  scoresCount: number;
  settingsSummary: string;
  rawJson?: string;
  error?: string;
}

export interface IntegrityIssue {
  type: 'error' | 'warning' | 'info';
  table: string;
  message: string;
  count: number;
}

const SNAPSHOTS_KEY = 'banzhuren_backup_snapshots_v1';

export class BackupManager {
  private db: DatabaseAdapter;

  constructor(db: DatabaseAdapter) {
    this.db = db;
  }

  /**
   * 获取所有本地备份快照（按时间倒序）
   */
  getSnapshots(): BackupSnapshot[] {
    try {
      const raw = localStorage.getItem(SNAPSHOTS_KEY);
      if (!raw) return [];
      const list: BackupSnapshot[] = JSON.parse(raw);
      return Array.isArray(list) ? list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : [];
    } catch {
      return [];
    }
  }

  /**
   * 保存快照列表
   */
  private saveSnapshots(list: BackupSnapshot[]): void {
    try {
      localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(list));
    } catch (e) {
      console.warn('保存快照列表失败（可能存储空间已满）：', e);
    }
  }

  /**
   * 计算当前数据库各表数据概况与总记录数
   */
  async getCurrentStats(): Promise<{ totalRecords: number; tableStats: Record<string, number> }> {
    const tables = [
      'classes', 'students', 'exams', 'scores', 'attendance',
      'leaves', 'homework', 'todos', 'communications', 'notices',
      'points', 'violations', 'logs', 'activities', 'holidays', 'resources'
    ];
    const tableStats: Record<string, number> = {};
    let totalRecords = 0;

    for (const t of tables) {
      try {
        const rows = await this.db.select<any[]>(`SELECT * FROM ${t}`);
        const count = rows ? rows.length : 0;
        tableStats[t] = count;
        totalRecords += count;
      } catch {
        tableStats[t] = 0;
      }
    }
    return { totalRecords, tableStats };
  }

  /**
   * 创建本地时光机快照
   */
  async createSnapshot(
    name: string,
    tag: 'manual' | 'auto' | 'pre-restore' | 'milestone' = 'manual'
  ): Promise<BackupSnapshot> {
    const data = await this.db.exportData();
    const { totalRecords, tableStats } = await this.getCurrentStats();
    const tagLabels: Record<string, string> = {
      manual: '手动备份',
      auto: '自动备份',
      'pre-restore': '恢复前安全快照',
      milestone: '重要归档'
    };

    const snapshot: BackupSnapshot = {
      id: `snap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim() || `备份快照 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`,
      tag,
      tagLabel: tagLabels[tag] || '手动备份',
      createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
      recordCount: totalRecords,
      sizeBytes: new Blob([data]).size,
      tableStats,
      data
    };

    const list = this.getSnapshots();
    // 最多保留 20 份快照，超出自动清理旧的 auto/manual 快照
    list.unshift(snapshot);
    if (list.length > 20) {
      list.pop();
    }
    this.saveSnapshots(list);
    return snapshot;
  }

  /**
   * 删除快照
   */
  deleteSnapshot(id: string): void {
    const list = this.getSnapshots().filter(s => s.id !== id);
    this.saveSnapshots(list);
  }

  /**
   * 清空所有快照
   */
  clearAllSnapshots(): void {
    localStorage.removeItem(SNAPSHOTS_KEY);
  }

  /**
   * 从快照恢复
   */
  async restoreFromSnapshot(id: string, autoSnapshotBeforeRestore = true): Promise<number> {
    const list = this.getSnapshots();
    const target = list.find(s => s.id === id);
    if (!target) {
      throw new Error('未找到该快照记录');
    }

    if (autoSnapshotBeforeRestore) {
      await this.createSnapshot(`恢复 [${target.name}] 前自动保护快照`, 'pre-restore');
    }

    return await this.db.importData(target.data);
  }

  /**
   * 导出为文件（支持 SQLite .db 模式或通用 JSON 归档）
   */
  async exportToFile(type: 'sqlite' | 'json', customFileName?: string): Promise<{ success: boolean; message: string; size?: number }> {
    const dateStr = new Date().toISOString().slice(0, 10);
    const fileName = customFileName || `班主任工作台备份-${dateStr}.${type === 'sqlite' && this.db.isDesktop ? 'db' : 'json'}`;

    if (type === 'sqlite' && this.db.isDesktop) {
      const destination = await saveDialog({
        defaultPath: fileName,
        filters: [{ name: 'SQLite 数据库', extensions: ['db', 'sqlite', 'sqlite3'] }]
      });
      if (!destination) return { success: false, message: '已取消导出。' };

      const bytes = await invokeCommand<number>('backup_database', { destination });
      // 同时记录一条快照元数据
      await this.createSnapshot(`导出文件：${fileName}`, 'manual');
      return { success: true, message: `SQLite 数据库已成功导出至：${destination}`, size: bytes };
    } else {
      // 导出 JSON 归档
      const dataStr = await this.db.exportData();
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName.endsWith('.json') ? fileName : `${fileName}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      await this.createSnapshot(`导出 JSON 备份：${fileName}`, 'manual');
      return { success: true, message: `备份文件 ${fileName} 导出成功（${(blob.size / 1024).toFixed(1)} KB）`, size: blob.size };
    }
  }

  /**
   * 导出单张表数据为 JSON
   */
  async exportSingleTable(tableName: string): Promise<void> {
    const rows = await this.db.select<any[]>(`SELECT * FROM ${tableName}`);
    const dump = { [tableName]: rows || [] };
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `班主任工作台_${tableName}_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * 解析并预检待恢复的备份文件（Pre-flight Check）
   */
  async inspectFile(file: File): Promise<BackupInspection> {
    const fileName = file.name;
    const sizeBytes = file.size;

    if (fileName.endsWith('.db') || fileName.endsWith('.sqlite') || fileName.endsWith('.sqlite3')) {
      return {
        isValid: true,
        format: 'sqlite',
        fileName,
        sizeBytes,
        totalRecords: 0,
        tableStats: {},
        classesCount: 0,
        studentsCount: 0,
        scoresCount: 0,
        settingsSummary: '原生 SQLite 数据库文件'
      };
    }

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (typeof data !== 'object' || data === null) {
        return {
          isValid: false,
          format: 'json',
          fileName,
          sizeBytes,
          totalRecords: 0,
          tableStats: {},
          classesCount: 0,
          studentsCount: 0,
          scoresCount: 0,
          settingsSummary: '',
          error: '文件内容不是合法的 JSON 数据对象。'
        };
      }

      const tableStats: Record<string, number> = {};
      let totalRecords = 0;
      for (const [table, rows] of Object.entries(data)) {
        if (Array.isArray(rows)) {
          tableStats[table] = rows.length;
          if (table !== 'settings') totalRecords += rows.length;
        }
      }

      const classesCount = tableStats['classes'] || 0;
      const studentsCount = tableStats['students'] || 0;
      const scoresCount = tableStats['scores'] || 0;

      let settingsSummary = '包含基础设置';
      if (Array.isArray(data.settings)) {
        const teacherRow = data.settings.find((r: any) => r.key === 'teacher_name');
        if (teacherRow) {
          try {
            const name = JSON.parse(teacherRow.value);
            settingsSummary = `教师：${name}`;
          } catch {
            settingsSummary = `教师：${teacherRow.value}`;
          }
        }
      }

      return {
        isValid: true,
        format: 'json',
        fileName,
        sizeBytes,
        totalRecords,
        tableStats,
        classesCount,
        studentsCount,
        scoresCount,
        settingsSummary,
        rawJson: text
      };
    } catch (err) {
      return {
        isValid: false,
        format: 'json',
        fileName,
        sizeBytes,
        totalRecords: 0,
        tableStats: {},
        classesCount: 0,
        studentsCount: 0,
        scoresCount: 0,
        settingsSummary: '',
        error: `JSON 解析失败：${String(err)}`
      };
    }
  }

  /**
   * 执行从预检后的文件恢复
   */
  async executeRestore(inspection: BackupInspection, autoSnapshotBeforeRestore = true): Promise<number> {
    if (!inspection.isValid) {
      throw new Error(inspection.error || '无效的备份文件');
    }

    if (autoSnapshotBeforeRestore) {
      await this.createSnapshot(`恢复文件 [${inspection.fileName}] 前自动安全快照`, 'pre-restore');
    }

    if (inspection.format === 'sqlite') {
      if (this.db.isDesktop) {
        // 在桌面端调用原生恢复
        const source = await openDialog({
          filters: [{ name: 'SQLite 数据库', extensions: ['db', 'sqlite', 'sqlite3'] }]
        });
        if (!source) throw new Error('未选择有效文件');
        const bytes = await invokeCommand<number>('restore_database', { sourcePath: source });
        return bytes;
      } else {
        throw new Error('Web 预览模式暂不支持直接读取 SQLite 二进制文件，请导入 .json 格式备份文件。');
      }
    } else {
      if (!inspection.rawJson) {
        throw new Error('未读取到 JSON 数据');
      }
      return await this.db.importData(inspection.rawJson);
    }
  }

  /**
   * 数据一致性健康检查 (Health & Integrity Check)
   */
  async checkDataIntegrity(): Promise<IntegrityIssue[]> {
    const issues: IntegrityIssue[] = [];
    const classes = (await this.db.select<any[]>('SELECT * FROM classes')) || [];
    const students = (await this.db.select<any[]>('SELECT * FROM students')) || [];
    const exams = (await this.db.select<any[]>('SELECT * FROM exams')) || [];
    const scores = (await this.db.select<any[]>('SELECT * FROM scores')) || [];
    const leaves = (await this.db.select<any[]>('SELECT * FROM leaves')) || [];
    const attendance = (await this.db.select<any[]>('SELECT * FROM attendance')) || [];

    const classIdSet = new Set(classes.map(c => c.id));
    const studentIdSet = new Set(students.map(s => s.id));
    const examIdSet = new Set(exams.map(e => e.id));

    // 1. 检查是否存在无班级归属的学生
    const orphanStudents = students.filter(s => s.class_id && !classIdSet.has(s.class_id));
    if (orphanStudents.length > 0) {
      issues.push({
        type: 'warning',
        table: 'students',
        message: `发现 ${orphanStudents.length} 名学生的班级编号不存在于班级列表中。`,
        count: orphanStudents.length
      });
    }

    // 2. 检查成绩中是否存在孤立的学生关联
    const orphanScores = scores.filter(sc => sc.student_id && !studentIdSet.has(sc.student_id));
    if (orphanScores.length > 0) {
      issues.push({
        type: 'warning',
        table: 'scores',
        message: `发现 ${orphanScores.length} 条成绩记录关联的学生档案已不存在。`,
        count: orphanScores.length
      });
    }

    // 3. 检查成绩中是否存在孤立的考试关联
    const orphanExamScores = scores.filter(sc => sc.exam_id && !examIdSet.has(sc.exam_id));
    if (orphanExamScores.length > 0) {
      issues.push({
        type: 'warning',
        table: 'scores',
        message: `发现 ${orphanExamScores.length} 条成绩记录关联的考试信息已不存在。`,
        count: orphanExamScores.length
      });
    }

    // 4. 检查考勤记录的孤立学生关联
    const orphanAttendance = attendance.filter(a => a.student_id && !studentIdSet.has(a.student_id));
    if (orphanAttendance.length > 0) {
      issues.push({
        type: 'info',
        table: 'attendance',
        message: `发现 ${orphanAttendance.length} 条考勤记录关联的学生已删除。`,
        count: orphanAttendance.length
      });
    }

    // 5. 检查请假记录的孤立学生关联
    const orphanLeaves = leaves.filter(l => l.student_id && !studentIdSet.has(l.student_id));
    if (orphanLeaves.length > 0) {
      issues.push({
        type: 'info',
        table: 'leaves',
        message: `发现 ${orphanLeaves.length} 条请假单关联的学生已删除。`,
        count: orphanLeaves.length
      });
    }

    return issues;
  }
}

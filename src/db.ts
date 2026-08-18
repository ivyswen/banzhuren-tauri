/**
 * 数据库抽象层
 * 支持 Tauri 桌面 SQLite 与 Web/浏览器 LocalStorage 无缝切换
 */
import { isTauri, invokeCommand } from './platform';

export interface DatabaseAdapter {
  isDesktop: boolean;
  storageName: string;
  execute(sql: string, params?: any[]): Promise<{ rowsAffected: number; lastInsertId?: number }>;
  select<T = any>(sql: string, params?: any[]): Promise<T>;
  exportData(): Promise<string>;
  importData(data: string): Promise<number>;
  getLocation(): Promise<string>;
}

class TauriSqliteAdapter implements DatabaseAdapter {
  public isDesktop = true;
  public storageName = 'SQLite 本地数据库';
  private db: any;

  constructor(db: any) {
    this.db = db;
  }

  async execute(sql: string, params: any[] = []) {
    return await this.db.execute(sql, params);
  }

  async select<T = any>(sql: string, params: any[] = []): Promise<T> {
    return (await this.db.select(sql, params)) as T;
  }

  async exportData(): Promise<string> {
    const tables = [
      'settings', 'classes', 'students', 'exams', 'scores', 'attendance',
      'leaves', 'homework', 'todos', 'communications', 'notices', 'points',
      'violations', 'logs', 'activities', 'holidays', 'resources'
    ];
    const dump: Record<string, any[]> = {};
    for (const t of tables) {
      try {
        dump[t] = await this.db.select(`SELECT * FROM ${t}`);
      } catch {
        dump[t] = [];
      }
    }
    return JSON.stringify(dump, null, 2);
  }

  async importData(jsonStr: string): Promise<number> {
    const data = JSON.parse(jsonStr);
    let count = 0;
    for (const [table, rows] of Object.entries(data)) {
      if (Array.isArray(rows)) {
        await this.db.execute(`DELETE FROM ${table}`);
        for (const row of rows) {
          const keys = Object.keys(row);
          if (keys.length > 0) {
            const placeholders = keys.map(() => '?').join(',');
            const values = Object.values(row);
            await this.db.execute(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${placeholders})`, values);
            count++;
          }
        }
      }
    }
    return count;
  }

  async getLocation(): Promise<string> {
    try {
      return await invokeCommand<string>('database_location');
    } catch {
      return 'SQLite 本地数据库 (banzhuren.db)';
    }
  }
}

class WebStorageAdapter implements DatabaseAdapter {
  public isDesktop = false;
  public storageName = '浏览器 LocalStorage (Web 模式)';
  private schemas: Record<string, string[]> = {};
  private prefix = 'banzhuren_db_';

  private getTable(name: string): any[] {
    try {
      const data = localStorage.getItem(this.prefix + name);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  private setTable(name: string, rows: any[]) {
    localStorage.setItem(this.prefix + name, JSON.stringify(rows));
  }

  async execute(sql: string, params: any[] = []): Promise<{ rowsAffected: number; lastInsertId?: number }> {
    const s = sql.trim();

    // 1. CREATE TABLE IF NOT EXISTS
    const createMatch = s.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)\s*\((.*)\)/is);
    if (createMatch) {
      const table = createMatch[1];
      const colDefs = createMatch[2].split(',').map(c => c.trim()).filter(Boolean);
      const cols = colDefs.map(c => c.split(/\s+/)[0]);
      this.schemas[table] = cols;
      if (!localStorage.getItem(this.prefix + table)) {
        this.setTable(table, []);
      }
      return { rowsAffected: 0 };
    }

    // 2. INSERT OR REPLACE INTO settings
    const insertSettingsMatch = s.match(/INSERT\s+OR\s+REPLACE\s+INTO\s+settings\s*\(([^)]+)\)\s*VALUES/i);
    if (insertSettingsMatch) {
      const table = 'settings';
      const rows = this.getTable(table);
      const key = params[0];
      const value = params[1];
      const idx = rows.findIndex(r => r.key === key);
      if (idx >= 0) {
        rows[idx] = { key, value };
      } else {
        rows.push({ key, value });
      }
      this.setTable(table, rows);
      return { rowsAffected: 1 };
    }

    // 3. INSERT INTO table(cols) VALUES(...)
    const insertColsMatch = s.match(/INSERT\s+INTO\s+(\w+)\s*\(([^)]+)\)\s*VALUES/i);
    if (insertColsMatch) {
      const table = insertColsMatch[1];
      const cols = insertColsMatch[2].split(',').map(c => c.trim());
      const row: Record<string, any> = {};
      cols.forEach((c, idx) => {
        row[c] = params[idx] !== undefined ? params[idx] : null;
      });
      const rows = this.getTable(table);
      rows.push(row);
      this.setTable(table, rows);
      return { rowsAffected: 1 };
    }

    // 4. INSERT INTO table VALUES(...)
    const insertValsMatch = s.match(/INSERT\s+INTO\s+(\w+)\s+VALUES/i);
    if (insertValsMatch) {
      const table = insertValsMatch[1];
      const cols = this.schemas[table] || [];
      const row: Record<string, any> = {};
      if (cols.length > 0) {
        cols.forEach((c, idx) => {
          row[c] = params[idx] !== undefined ? params[idx] : null;
        });
      } else {
        params.forEach((v, idx) => {
          row[`col_${idx}`] = v;
        });
      }
      const rows = this.getTable(table);
      rows.push(row);
      this.setTable(table, rows);
      return { rowsAffected: 1 };
    }

    // 5. UPDATE table SET col=val WHERE col2=?
    const updateMatch = s.match(/UPDATE\s+(\w+)\s+SET\s+([^W]+)\s+WHERE\s+(\w+)\s*=\s*\?/i);
    if (updateMatch) {
      const table = updateMatch[1];
      const setExpr = updateMatch[2].trim();
      const whereCol = updateMatch[3].trim();
      const whereVal = params[params.length - 1];
      const rows = this.getTable(table);
      let affected = 0;
      for (const row of rows) {
        if (row[whereCol] == whereVal) {
          const setParts = setExpr.split(',').map(p => p.trim());
          for (const part of setParts) {
            const [k, v] = part.split('=').map(x => x.trim());
            const num = Number(v);
            row[k] = isNaN(num) ? v.replace(/^['"]|['"]$/g, '') : num;
          }
          affected++;
        }
      }
      this.setTable(table, rows);
      return { rowsAffected: affected };
    }

    // 6. DELETE FROM table WHERE col=?
    const deleteWhereMatch = s.match(/DELETE\s+FROM\s+(\w+)\s+WHERE\s+(\w+)\s*=\s*\?/i);
    if (deleteWhereMatch) {
      const table = deleteWhereMatch[1];
      const whereCol = deleteWhereMatch[2];
      const whereVal = params[0];
      const rows = this.getTable(table);
      const remaining = rows.filter(r => r[whereCol] != whereVal);
      this.setTable(table, remaining);
      return { rowsAffected: rows.length - remaining.length };
    }

    // 7. DELETE FROM table
    const deleteMatch = s.match(/DELETE\s+FROM\s+(\w+)/i);
    if (deleteMatch) {
      const table = deleteMatch[1];
      const count = this.getTable(table).length;
      this.setTable(table, []);
      return { rowsAffected: count };
    }

    return { rowsAffected: 0 };
  }

  async select<T = any>(sql: string, _params: any[] = []): Promise<T> {
    const s = sql.trim();
    if (/SELECT\s+key\s*,\s*value\s+FROM\s+settings/i.test(s)) {
      return this.getTable('settings') as unknown as T;
    }
    const selectAllMatch = s.match(/SELECT\s+\*\s+FROM\s+(\w+)/i);
    if (selectAllMatch) {
      const table = selectAllMatch[1];
      return this.getTable(table) as unknown as T;
    }
    return [] as unknown as T;
  }

  async exportData(): Promise<string> {
    const tables = [
      'settings', 'classes', 'students', 'exams', 'scores', 'attendance',
      'leaves', 'homework', 'todos', 'communications', 'notices', 'points',
      'violations', 'logs', 'activities', 'holidays', 'resources'
    ];
    const dump: Record<string, any[]> = {};
    for (const t of tables) {
      dump[t] = this.getTable(t);
    }
    return JSON.stringify(dump, null, 2);
  }

  async importData(jsonStr: string): Promise<number> {
    const data = JSON.parse(jsonStr);
    let count = 0;
    for (const [table, rows] of Object.entries(data)) {
      if (Array.isArray(rows)) {
        this.setTable(table, rows);
        count += rows.length;
      }
    }
    return count;
  }

  async getLocation(): Promise<string> {
    return '浏览器 LocalStorage (Web 模式)';
  }
}

export async function initDatabase(): Promise<DatabaseAdapter> {
  if (isTauri()) {
    try {
      const DatabaseModule = await import('@tauri-apps/plugin-sql');
      const db = await DatabaseModule.default.load('sqlite:banzhuren.db');
      return new TauriSqliteAdapter(db);
    } catch (err) {
      console.warn('Tauri SQLite 载入失败，已降级使用 WebStorage 存储：', err);
      return new WebStorageAdapter();
    }
  } else {
    return new WebStorageAdapter();
  }
}

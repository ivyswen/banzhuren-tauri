export type Row = Record<string, any>;

export interface AppSettings {
  teacher_name: string;
  theme: string;
  clock: boolean;
  phone_mask: boolean;
  semester_start: string;
  semester_end: string;
  retirement_date: string;
  onboarding_completed: boolean;
  school_name?: string;
  subject?: string;
  [key: string]: any;
}

export interface NavItem {
  id: string;
  label: string;
  icon: string;
}

export interface NavGroup {
  group: string;
  items: [string, string, string][];
}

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

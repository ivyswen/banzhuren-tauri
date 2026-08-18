/**
 * 现代矢量图标库 (Lucide Icons for Tauri Workbench)
 * 统一替换全项目 Emoji，提供专业、高清、可调色且体积轻量的矢量 SVG 图标
 */
import * as LucideIcons from 'lucide';

export type IconNode = LucideIcons.IconNode;

export interface IconOptions {
  size?: number;
  color?: string;
  strokeWidth?: number;
  class?: string;
  style?: string;
}

/**
 * 将 Lucide 图标节点转换为标准内联 SVG 字符串
 */
export function iconSvg(node: any, options: IconOptions = {}): string {
  if (!node || !Array.isArray(node)) {
    return '';
  }
  const size = options.size ?? 16;
  const strokeWidth = options.strokeWidth ?? 2;
  const color = options.color ?? 'currentColor';
  const className = options.class ? ` class="${options.class}"` : '';
  const inlineStyle = options.style ? ` style="vertical-align:middle;display:inline-block;${options.style}"` : ' style="vertical-align:middle;display:inline-block;"';

  const children = (node as [string, Record<string, any>][])
    .map(([tag, props]) => {
      const propStr = Object.entries(props || {})
        .filter(([_, v]) => v !== undefined && v !== null)
        .map(([k, v]) => `${k}="${v}"`)
        .join(' ');
      return `<${tag} ${propStr}/>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${className}${inlineStyle}>${children}</svg>`;
}

/**
 * 根据图标名称快速渲染 SVG
 */
export function renderIcon(iconName: keyof typeof LucideIcons, options: IconOptions = {}): string {
  const iconNode = LucideIcons[iconName] as unknown as IconNode;
  if (!iconNode || !Array.isArray(iconNode)) {
    return '';
  }
  return iconSvg(iconNode, options);
}

// 常用预设快捷导出
export const Icons = {
  // 导航模块
  Dashboard: (opt?: IconOptions) => iconSvg(LucideIcons.LayoutDashboard, opt),
  Classes: (opt?: IconOptions) => iconSvg(LucideIcons.School, opt),
  Students: (opt?: IconOptions) => iconSvg(LucideIcons.Users, opt),
  Calendar: (opt?: IconOptions) => iconSvg(LucideIcons.Calendar, opt),
  Scores: (opt?: IconOptions) => iconSvg(LucideIcons.BarChart2, opt),
  Attendance: (opt?: IconOptions) => iconSvg(LucideIcons.ClipboardCheck, opt),
  Homework: (opt?: IconOptions) => iconSvg(LucideIcons.BookOpen, opt),
  Leave: (opt?: IconOptions) => iconSvg(LucideIcons.Clock, opt),
  Affairs: (opt?: IconOptions) => iconSvg(LucideIcons.ClipboardList, opt),
  Activities: (opt?: IconOptions) => iconSvg(LucideIcons.Award, opt),
  Communication: (opt?: IconOptions) => iconSvg(LucideIcons.MessageSquare, opt),
  Evaluation: (opt?: IconOptions) => iconSvg(LucideIcons.Star, opt),
  Work: (opt?: IconOptions) => iconSvg(LucideIcons.Briefcase, opt),
  Safety: (opt?: IconOptions) => iconSvg(LucideIcons.ShieldAlert, opt),
  Assistant: (opt?: IconOptions) => iconSvg(LucideIcons.Bot, opt),
  Tools: (opt?: IconOptions) => iconSvg(LucideIcons.Dices, opt),
  Resources: (opt?: IconOptions) => iconSvg(LucideIcons.Bookmark, opt),
  Data: (opt?: IconOptions) => iconSvg(LucideIcons.Settings, opt),
  Backup: (opt?: IconOptions) => iconSvg(LucideIcons.HardDrive, opt),

  // 操作与通用
  Plus: (opt?: IconOptions) => iconSvg(LucideIcons.Plus, opt),
  Pencil: (opt?: IconOptions) => iconSvg(LucideIcons.Pencil, opt),
  Trash: (opt?: IconOptions) => iconSvg(LucideIcons.Trash2, opt),
  Download: (opt?: IconOptions) => iconSvg(LucideIcons.Download, opt),
  Upload: (opt?: IconOptions) => iconSvg(LucideIcons.Upload, opt),
  Printer: (opt?: IconOptions) => iconSvg(LucideIcons.Printer, opt),
  Camera: (opt?: IconOptions) => iconSvg(LucideIcons.Camera, opt),
  Shuffle: (opt?: IconOptions) => iconSvg(LucideIcons.Shuffle, opt),
  Reset: (opt?: IconOptions) => iconSvg(LucideIcons.RotateCcw, opt),
  Save: (opt?: IconOptions) => iconSvg(LucideIcons.Save, opt),
  Search: (opt?: IconOptions) => iconSvg(LucideIcons.Search, opt),
  Check: (opt?: IconOptions) => iconSvg(LucideIcons.Check, opt),
  Close: (opt?: IconOptions) => iconSvg(LucideIcons.X, opt),
  User: (opt?: IconOptions) => iconSvg(LucideIcons.User, opt),
  Alert: (opt?: IconOptions) => iconSvg(LucideIcons.AlertTriangle, opt),
  Info: (opt?: IconOptions) => iconSvg(LucideIcons.Info, opt),
  Shield: (opt?: IconOptions) => iconSvg(LucideIcons.Shield, opt),
  Trophy: (opt?: IconOptions) => iconSvg(LucideIcons.Trophy, opt),
  Award: (opt?: IconOptions) => iconSvg(LucideIcons.Award, opt),
  Heart: (opt?: IconOptions) => iconSvg(LucideIcons.Heart, opt),
  Timer: (opt?: IconOptions) => iconSvg(LucideIcons.Timer, opt),
  Play: (opt?: IconOptions) => iconSvg(LucideIcons.Play, opt),
  Pause: (opt?: IconOptions) => iconSvg(LucideIcons.Pause, opt),
  Globe: (opt?: IconOptions) => iconSvg(LucideIcons.Globe, opt),
  FileText: (opt?: IconOptions) => iconSvg(LucideIcons.FileText, opt),
  Sparkles: (opt?: IconOptions) => iconSvg(LucideIcons.Sparkles, opt),
  Layers: (opt?: IconOptions) => iconSvg(LucideIcons.Layers, opt),
  Menu: (opt?: IconOptions) => iconSvg(LucideIcons.Menu, opt),
  BookOpen: (opt?: IconOptions) => iconSvg(LucideIcons.BookOpen, opt),
  Coins: (opt?: IconOptions) => iconSvg(LucideIcons.Coins, opt),
  Users: (opt?: IconOptions) => iconSvg(LucideIcons.Users, opt),
  Zap: (opt?: IconOptions) => iconSvg(LucideIcons.Zap, opt),
  FolderOpen: (opt?: IconOptions) => iconSvg(LucideIcons.FolderOpen, opt),
  Activity: (opt?: IconOptions) => iconSvg(LucideIcons.Activity, opt),
  Stethoscope: (opt?: IconOptions) => iconSvg(LucideIcons.Stethoscope, opt),
  CheckCircle: (opt?: IconOptions) => iconSvg(LucideIcons.CheckCircle2, opt),
  XCircle: (opt?: IconOptions) => iconSvg(LucideIcons.XCircle, opt),
  AlertCircle: (opt?: IconOptions) => iconSvg(LucideIcons.AlertCircle, opt),
  Mic: (opt?: IconOptions) => iconSvg(LucideIcons.Mic, opt),
  Megaphone: (opt?: IconOptions) => iconSvg(LucideIcons.Megaphone, opt),
  Lightbulb: (opt?: IconOptions) => iconSvg(LucideIcons.Lightbulb, opt),
  Copy: (opt?: IconOptions) => iconSvg(LucideIcons.Copy, opt),
  ChevronLeft: (opt?: IconOptions) => iconSvg(LucideIcons.ChevronLeft, opt),
  ChevronRight: (opt?: IconOptions) => iconSvg(LucideIcons.ChevronRight, opt),
  ChevronUp: (opt?: IconOptions) => iconSvg(LucideIcons.ChevronUp, opt),
  ChevronDown: (opt?: IconOptions) => iconSvg(LucideIcons.ChevronDown, opt)
};

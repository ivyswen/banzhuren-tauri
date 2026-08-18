/**
 * 平台环境检测与跨环境桥接工具
 */

export function isTauri(): boolean {
  return typeof window !== 'undefined' && Boolean((window as any).__TAURI_INTERNALS__ || (window as any).__TAURI__);
}

export async function saveDialog(options: {
  defaultPath?: string;
  filters?: { name: string; extensions: string[] }[];
}): Promise<string | null> {
  if (isTauri()) {
    try {
      const { save } = await import('@tauri-apps/plugin-dialog');
      return await save(options);
    } catch (e) {
      console.warn('Tauri save dialog error, fallback to web:', e);
    }
  }
  return options.defaultPath || `班主任工作台备份-${new Date().toISOString().slice(0, 10)}.json`;
}

export async function openDialog(options: {
  filters?: { name: string; extensions: string[] }[];
}): Promise<string | null> {
  if (isTauri()) {
    try {
      const { open } = await import('@tauri-apps/plugin-dialog');
      const res = await open({ ...options, multiple: false, directory: false });
      return typeof res === 'string' ? res : null;
    } catch (e) {
      console.warn('Tauri open dialog error:', e);
    }
  }
  return null;
}

export async function invokeCommand<T = any>(cmd: string, args?: Record<string, any>): Promise<T> {
  if (isTauri()) {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<T>(cmd, args);
  }
  throw new Error(`Command "${cmd}" 仅在桌面端可用`);
}

export async function openExternal(url: string): Promise<void> {
  if (isTauri()) {
    try {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(url);
      return;
    } catch (e) {
      console.warn('Tauri opener error:', e);
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}


/**
 * 座位表管理系统核心模块 (Seating Management System)
 * 移植自 F:\AI\Wails-Magic-Classroom-Assistant
 * 包含：可视化座位网格、高精度丝滑 Pointer 拖拽排座、行列平移轮换、过道设置、未分配池、视角切换、Excel 导出、截图与打印排版
 */
import { AppState, esc } from '../../services/state';
import { showModal } from '../common/Modal';
import { Icons } from '../../icons';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';

export interface SeatingStudent {
  id: string;
  name: string;
  student_no?: string;
  gender: '男' | '女' | 'male' | 'female';
  class_id?: string;
}

export interface SeatItem {
  student: SeatingStudent | null;
  position: { row: number; col: number };
}

export interface SeatingConfig {
  rows: number;
  cols: number;
  podiumPosition: 'top' | 'bottom';
  aisles: number;
  aislePlacements: number[];
  viewMode: 'student' | 'teacher';
}

// 内存态管理
let activeClassId = '';
let config: SeatingConfig = {
  rows: 6,
  cols: 8,
  podiumPosition: 'top',
  aisles: 1,
  aislePlacements: [4],
  viewMode: 'student'
};
let seatMap: SeatItem[][] = [];
let unassignedStudents: SeatingStudent[] = [];
let isInitialized = false;

// 防点击穿透标志
let justFinishedDragging = false;

function createEmptySeat(row: number, col: number): SeatItem {
  return {
    student: null,
    position: { row, col }
  };
}

export function initSeatingData(classId?: string): void {
  const state = AppState.get();
  const currentCls = classId || state.currentClass || 'c1';
  activeClassId = currentCls;

  const classStudents: SeatingStudent[] = (state.cache.students || [])
    .filter(s => currentCls === 'all' || s.class_id === currentCls)
    .map(s => ({
      id: s.id,
      name: s.name,
      student_no: s.student_no,
      gender: s.gender === '女' || s.gender === 'female' ? '女' : '男',
      class_id: s.class_id
    }));

  // 尝试从 seating 缓存读取已保存布局
  const saved = (state.cache.seating || []).find(x => x.class_id === currentCls);
  if (saved && saved.layout) {
    try {
      const parsed = JSON.parse(saved.layout);
      config = {
        rows: parsed.rows || config.rows,
        cols: parsed.cols || config.cols,
        podiumPosition: parsed.podiumPosition || 'top',
        aisles: parsed.aisles !== undefined ? parsed.aisles : 1,
        aislePlacements: parsed.aislePlacements || [4],
        viewMode: parsed.viewMode || 'student'
      };

      seatMap = Array(config.rows)
        .fill(null)
        .map((_, r) =>
          Array(config.cols)
            .fill(null)
            .map((_, c) => {
              const seatData = parsed.seatMap?.[r]?.[c];
              if (seatData && seatData.student) {
                return {
                  student: seatData.student,
                  position: { row: r, col: c }
                };
              }
              return createEmptySeat(r, c);
            })
        );

      // 计算未分配学生
      const seatedIds = new Set<string>();
      seatMap.forEach(row => {
        row.forEach(seat => {
          if (seat.student) seatedIds.add(seat.student.id);
        });
      });
      unassignedStudents = classStudents.filter(s => !seatedIds.has(s.id));
      isInitialized = true;
      return;
    } catch (e) {
      console.warn('解析已保存座位表失败，重新生成默认布局', e);
    }
  }

  // 默认初始生成
  config.rows = Math.max(4, Math.ceil(classStudents.length / 8));
  config.cols = 8;
  config.aisles = 1;
  config.aislePlacements = [4];

  let studentIdx = 0;
  seatMap = Array(config.rows)
    .fill(null)
    .map((_, r) =>
      Array(config.cols)
        .fill(null)
        .map((_, c) => {
          if (studentIdx < classStudents.length) {
            const st = classStudents[studentIdx++];
            return {
              student: st,
              position: { row: r, col: c }
            };
          }
          return createEmptySeat(r, c);
        })
    );

  unassignedStudents = classStudents.slice(studentIdx);
  isInitialized = true;
}

export function renderSeatingView(): string {
  const state = AppState.get();
  const currentCls = state.currentClass || 'c1';
  if (!isInitialized || activeClassId !== currentCls) {
    initSeatingData(currentCls);
  }

  // 计算列与过道索引
  const aisleSet = new Set(config.aislePlacements);
  const columnIndices: { type: 'seat' | 'aisle'; index: number; actualIndex: number; displayNumber: number | null }[] = [];
  let currentCol = 0;
  let seatNumber = 1;

  for (let i = 0; i <= config.cols; i++) {
    if (aisleSet.has(i)) {
      columnIndices.push({
        type: 'aisle',
        index: currentCol++,
        actualIndex: i,
        displayNumber: null
      });
    }
    if (i < config.cols) {
      columnIndices.push({
        type: 'seat',
        index: currentCol++,
        actualIndex: i,
        displayNumber: seatNumber++
      });
    }
  }

  // 视角处理
  const isTeacherView = config.viewMode === 'teacher';

  const gridTemplateCols = columnIndices
    .map(c => (c.type === 'seat' ? 'minmax(0, 1fr)' : '24px'))
    .join(' ');

  return `
    <div class="seating-container" style="display:flex;flex-direction:column;gap:16px;user-select:none">
      <!-- 控制面板 -->
      <div class="card" style="padding:14px 18px;background:#fff;border:1px solid #e2e8f0;border-radius:14px">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px">
          <!-- 行列与过道配置 -->
          <div style="display:flex;align-items:center;gap:12px">
            <div style="display:flex;align-items:center;gap:6px">
              <label style="font-size:12px;font-weight:600;color:#475569">行数:</label>
              <input type="number" min="1" max="15" value="${config.rows}" id="seat-in-rows" style="width:48px;padding:4px 6px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px" />
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              <label style="font-size:12px;font-weight:600;color:#475569">列数:</label>
              <input type="number" min="1" max="15" value="${config.cols}" id="seat-in-cols" style="width:48px;padding:4px 6px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px" />
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              <label style="font-size:12px;font-weight:600;color:#475569">过道:</label>
              <input type="number" min="0" max="${Math.max(0, config.cols - 1)}" value="${config.aisles}" id="seat-in-aisles" style="width:48px;padding:4px 6px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px" />
            </div>
          </div>

          <!-- 整体平移轮换按钮组 -->
          <div style="display:flex;align-items:center;gap:6px;background:#f8fafc;padding:4px 8px;border-radius:8px;border:1px solid #e2e8f0">
            <button class="outline" style="padding:4px 8px;font-size:11px" id="btn-seat-move-backward" title="前排后移（第一排轮换到末排）">↓ 前排后移</button>
            <button class="outline" style="padding:4px 8px;font-size:11px" id="btn-seat-move-forward" title="后排前移（最后一排轮换到首排）">↑ 后排前移</button>
            <button class="outline" style="padding:4px 8px;font-size:11px" id="btn-seat-move-left" title="左列右移（第一列轮换到最右列）">→ 左列右移</button>
            <button class="outline" style="padding:4px 8px;font-size:11px" id="btn-seat-move-right" title="右列左移（最右列轮换到第一列）">← 右列左移</button>
          </div>

          <!-- 操作按钮组 -->
          <div style="display:flex;align-items:center;gap:8px">
            <button class="outline" style="padding:6px 12px;font-size:12px;display:flex;align-items:center;gap:5px" id="btn-seat-randomize" title="随机自动排座">${Icons.Shuffle({ size: 14 })} 随机排座</button>
            <button class="outline" style="padding:6px 12px;font-size:12px;display:flex;align-items:center;gap:5px" id="btn-seat-reset" title="清空座位回到未分配池">${Icons.Reset({ size: 14 })} 重置</button>
            <button class="outline" style="padding:6px 12px;font-size:12px;display:flex;align-items:center;gap:5px" id="btn-seat-export-excel" title="导出 Excel">${Icons.Download({ size: 14 })} 导出</button>
            <button class="outline" style="padding:6px 12px;font-size:12px;display:flex;align-items:center;gap:5px" id="btn-seat-capture" title="保存高清图片">${Icons.Camera({ size: 14 })} 截图</button>
            <button class="outline" style="padding:6px 12px;font-size:12px;display:flex;align-items:center;gap:5px" id="btn-seat-print" title="A4 打印排版">${Icons.Printer({ size: 14 })} 打印</button>
            <button class="primary" style="padding:6px 14px;font-size:12px;font-weight:600;display:flex;align-items:center;gap:5px" id="btn-seat-save" title="保存当前座位配置">${Icons.Save({ size: 14 })} 保存排座</button>
          </div>

          <!-- 视角切换器 -->
          <div style="display:flex;gap:4px;background:#f1f5f9;padding:3px;border-radius:8px">
            <button class="${!isTeacherView ? 'primary' : 'outline'}" style="padding:4px 10px;font-size:11px;border-radius:6px" id="btn-seat-view-student">学生视角</button>
            <button class="${isTeacherView ? 'primary' : 'outline'}" style="padding:4px 10px;font-size:11px;border-radius:6px" id="btn-seat-view-teacher">教师视角</button>
          </div>
        </div>
      </div>

      <!-- 拖拽操作指引提示 -->
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:8px 14px;font-size:12px;color:#1e40af;display:flex;align-items:center;justify-content:space-between">
        <span style="display:flex;align-items:center;gap:6px">${Icons.Info({ size: 15, color: '#2563eb' })} <b>拖拽排座操作：</b>鼠标直接按住学生卡片拖入座位；按住座位可在两座之间拖动调换；将就座学生拖回左侧区域可移出为空座。</span>
        <span style="font-weight:600">已就座: ${seatMap.flat().filter(s => s.student).length} 人 &nbsp;|&nbsp; 待分配: ${unassignedStudents.length} 人</span>
      </div>

      <!-- 主区域：未分配池 + 座位可视化网格 -->
      <div style="display:grid;grid-template-columns:230px 1fr;gap:18px;align-items:start">
        <!-- 未分配学生池 Dock -->
        <div class="card unassigned-dock" id="unassigned-drop-zone" style="padding:14px;background:#fff;border:1.5px solid #e2e8f0;border-radius:14px;min-height:520px;transition:all 0.2s ease">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;border-bottom:1px solid #f1f5f9;padding-bottom:8px">
            <b style="font-size:14px;color:#334155">未排座学生名单</b>
            <span class="badge ${unassignedStudents.length > 0 ? 'warn' : 'success'}">${unassignedStudents.length} 人</span>
          </div>

          <div id="unassigned-list" style="display:flex;flex-direction:column;gap:8px;max-height:580px;overflow-y:auto;padding-right:4px">
            ${
              unassignedStudents.length === 0
                ? `<div style="text-align:center;padding:40px 10px;color:#94a3b8;font-size:12px;border:2px dashed #e2e8f0;border-radius:10px">${Icons.Check({ size: 14, color: '#16a34a', style: 'margin-right:4px' })} 全员已安排就座<br><small style="margin-top:6px;display:block">拖拽座位学生到此处可移出</small></div>`
                : unassignedStudents
                    .map(
                      s => `
                    <div
                      class="seat-drag-handle"
                      data-drag-source="unassigned"
                      data-student-id="${s.id}"
                      data-student-name="${esc(s.name)}"
                      data-student-gender="${esc(s.gender)}"
                      data-student-no="${esc(s.student_no || '')}"
                      style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:10px;background:${s.gender === '女' ? '#fdf2f8' : '#eff6ff'};border:1.5px solid ${s.gender === '女' ? '#fbcfe8' : '#bfdbfe'};color:${s.gender === '女' ? '#9d174d' : '#1e40af'};cursor:grab;touch-action:none"
                    >
                      <div style="display:flex;align-items:center;gap:6px">
                        <span>${Icons.User({ size: 14, color: s.gender === '女' ? '#db2777' : '#2563eb' })}</span>
                        <span style="font-size:13px;font-weight:700">${esc(s.name)}</span>
                      </div>
                      <small style="font-size:11px;opacity:0.85">${esc(s.student_no || '在籍')}</small>
                    </div>
                  `
                    )
                    .join('')
            }
          </div>
        </div>

        <!-- 座位网格容器 (用于截图与打印) -->
        <div id="seat-grid-capture-area" class="card seat-grid-view" style="padding:20px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden">
          <div class="perspective-container ${isTeacherView ? 'teacher-view' : ''}" style="display:flex;flex-direction:column;gap:12px">
            <!-- 讲台 (顶部：在教师视角时随容器自然旋转至底部) -->
            <div class="podium-banner perspective-item ${isTeacherView ? 'teacher-view' : ''}" style="width:min(300px,80%);margin:0 auto;background:linear-gradient(135deg,var(--primary),var(--primary-dark));color:#fff;border-radius:10px;text-align:center;padding:10px 16px;font-weight:bold;font-size:14px;box-shadow:0 4px 12px rgba(43,127,255,0.2)">
              ═ 讲台 · 黑板方向 ═
            </div>

            <!-- 列号指示器与列平移按钮 -->
            <div style="display:grid;grid-template-columns:40px ${gridTemplateCols};gap:10px;align-items:center">
              <div class="perspective-item ${isTeacherView ? 'teacher-view' : ''}" style="font-size:11px;color:#94a3b8;text-align:center">排\\列</div>
              ${columnIndices
                .map(col => {
                  if (col.type === 'aisle') {
                    return `<div class="perspective-item ${isTeacherView ? 'teacher-view' : ''}" style="text-align:center;font-size:10px;color:#cbd5e1">走道</div>`;
                  }
                  return `
                    <div class="perspective-item ${isTeacherView ? 'teacher-view' : ''}" style="display:flex;align-items:center;justify-content:center;gap:2px;background:#f8fafc;border-radius:6px;padding:3px 0;font-size:12px;font-weight:600;color:#64748b">
                      <button class="icon-btn" style="padding:1px 4px;font-size:10px" data-col-swap="${col.actualIndex}:left" title="该列左移">◀</button>
                      <span>第 ${col.displayNumber} 列</span>
                      <button class="icon-btn" style="padding:1px 4px;font-size:10px" data-col-swap="${col.actualIndex}:right" title="该列右移">▶</button>
                    </div>
                  `;
                })
                .join('')}
            </div>

            <!-- 座位行列表 -->
            <div style="display:flex;flex-direction:column;gap:10px">
              ${Array.from({ length: config.rows }, (_, rIndex) => {
                return `
                  <div style="display:grid;grid-template-columns:40px ${gridTemplateCols};gap:10px;align-items:center">
                    <!-- 行号与行交换控制 -->
                    <div class="perspective-item ${isTeacherView ? 'teacher-view' : ''}" style="display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f8fafc;border-radius:6px;padding:6px 0;font-size:12px;font-weight:600;color:#64748b">
                      <button class="icon-btn" style="padding:0;font-size:9px" data-row-swap="${rIndex}:up" title="该排上移">▲</button>
                      <span>${rIndex + 1}排</span>
                      <button class="icon-btn" style="padding:0;font-size:9px" data-row-swap="${rIndex}:down" title="该排下移">▼</button>
                    </div>

                    <!-- 该排各列单元格 -->
                    ${columnIndices
                      .map(col => {
                        if (col.type === 'aisle') {
                          return `<div class="seating-aisle-divider" style="background:#f1f5f9;border-radius:6px;height:100%;min-height:64px"></div>`;
                        }

                        const seat = seatMap[rIndex][col.actualIndex];
                        const st = seat?.student;
                        const isGirl = st?.gender === '女';

                        return `
                          <div
                            class="seat-drop-cell perspective-item ${isTeacherView ? 'teacher-view' : ''} ${st ? 'seat-drag-handle' : ''}"
                            data-seat-row="${rIndex}"
                            data-seat-col="${col.actualIndex}"
                            data-drag-source="${st ? 'seat' : ''}"
                            data-student-id="${st ? st.id : ''}"
                            data-student-name="${st ? esc(st.name) : ''}"
                            data-student-gender="${st ? esc(st.gender) : ''}"
                            data-student-no="${st ? esc(st.student_no || '') : ''}"
                            style="min-height:64px;border-radius:12px;padding:8px 6px;display:flex;flex-direction:column;justify-content:center;align-items:center;cursor:${st ? 'grab' : 'pointer'};touch-action:none;transition:border 0.15s, background 0.15s, transform 0.5s cubic-bezier(0.4, 0, 0.2, 1);background:${
                              st ? (isGirl ? '#fdf2f8' : '#eff6ff') : '#fafafa'
                            };border:1.5px ${st ? (isGirl ? 'solid #fbcfe8' : 'solid #bfdbfe') : 'dashed #cbd5e1'};"
                          >
                            ${
                              st
                                ? `
                              <div style="width:100%;text-align:center;pointer-events:none">
                                <div style="font-size:14px;font-weight:700;color:${isGirl ? '#9d174d' : '#1e40af'};margin-bottom:2px;display:flex;align-items:center;justify-content:center;gap:3px">
                                  ${Icons.User({ size: 13, color: isGirl ? '#db2777' : '#2563eb' })}
                                  <span>${esc(st.name)}</span>
                                </div>
                                <small style="font-size:10px;color:#64748b;display:block">${esc(st.student_no || '在籍')}</small>
                              </div>
                            `
                                : `
                              <span style="font-size:12px;color:#94a3b8;pointer-events:none">＋ 空座</span>
                            `
                            }
                          </div>
                        `;
                      })
                      .join('')}
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  `;
}

export function bindSeatingEvents(onUpdate: () => void): void {
  const state = AppState.get();

  // 1. 行列与过道更改
  const rowInput = document.querySelector('#seat-in-rows') as HTMLInputElement;
  const colInput = document.querySelector('#seat-in-cols') as HTMLInputElement;
  const aisleInput = document.querySelector('#seat-in-aisles') as HTMLInputElement;

  rowInput?.addEventListener('change', () => {
    const val = Math.max(1, Math.min(15, parseInt(rowInput.value) || 6));
    updateConfigRows(val);
    onUpdate();
  });

  colInput?.addEventListener('change', () => {
    const val = Math.max(1, Math.min(15, parseInt(colInput.value) || 8));
    updateConfigCols(val);
    onUpdate();
  });

  aisleInput?.addEventListener('change', () => {
    const newAisles = Math.max(0, Math.min(config.cols - 1, parseInt(aisleInput.value) || 0));
    config.aisles = newAisles;
    config.aislePlacements = Array.from({ length: newAisles }, (_, i) => {
      const interval = Math.floor(config.cols / (newAisles + 1));
      return (i + 1) * interval;
    });
    onUpdate();
  });

  // 2. 平移与轮换处理 (带丝滑平移动画)
  let isAnimating = false;

  document.querySelector('#btn-seat-move-backward')?.addEventListener('click', () => {
    if (isAnimating) return;
    isAnimating = true;
    document.querySelectorAll<HTMLElement>('.seat-drop-cell').forEach(cell => {
      const r = Number(cell.dataset.seatRow);
      if (r < config.rows - 1) {
        cell.classList.add('anim-slide-down');
      } else {
        cell.classList.add('anim-fade-wrap');
      }
    });
    setTimeout(() => {
      const firstRow = seatMap.shift();
      if (firstRow) seatMap.push(firstRow);
      syncPositions();
      onUpdate();
      isAnimating = false;
    }, 260);
  });

  document.querySelector('#btn-seat-move-forward')?.addEventListener('click', () => {
    if (isAnimating) return;
    isAnimating = true;
    document.querySelectorAll<HTMLElement>('.seat-drop-cell').forEach(cell => {
      const r = Number(cell.dataset.seatRow);
      if (r > 0) {
        cell.classList.add('anim-slide-up');
      } else {
        cell.classList.add('anim-fade-wrap');
      }
    });
    setTimeout(() => {
      const lastRow = seatMap.pop();
      if (lastRow) seatMap.unshift(lastRow);
      syncPositions();
      onUpdate();
      isAnimating = false;
    }, 260);
  });

  document.querySelector('#btn-seat-move-left')?.addEventListener('click', () => {
    if (isAnimating) return;
    isAnimating = true;
    document.querySelectorAll<HTMLElement>('.seat-drop-cell').forEach(cell => {
      const c = Number(cell.dataset.seatCol);
      if (c < config.cols - 1) {
        cell.classList.add('anim-slide-right');
      } else {
        cell.classList.add('anim-fade-wrap');
      }
    });
    setTimeout(() => {
      seatMap.forEach(row => {
        const firstCol = row.shift();
        if (firstCol) row.push(firstCol);
      });
      syncPositions();
      onUpdate();
      isAnimating = false;
    }, 260);
  });

  document.querySelector('#btn-seat-move-right')?.addEventListener('click', () => {
    if (isAnimating) return;
    isAnimating = true;
    document.querySelectorAll<HTMLElement>('.seat-drop-cell').forEach(cell => {
      const c = Number(cell.dataset.seatCol);
      if (c > 0) {
        cell.classList.add('anim-slide-left');
      } else {
        cell.classList.add('anim-fade-wrap');
      }
    });
    setTimeout(() => {
      seatMap.forEach(row => {
        const lastCol = row.pop();
        if (lastCol) row.unshift(lastCol);
      });
      syncPositions();
      onUpdate();
      isAnimating = false;
    }, 260);
  });

  // 3. 随机排座
  document.querySelector('#btn-seat-randomize')?.addEventListener('click', () => {
    const allStudents = [...unassignedStudents];
    seatMap.forEach(row => {
      row.forEach(seat => {
        if (seat.student) allStudents.push(seat.student);
      });
    });

    if (allStudents.length === 0) {
      alert('当前班级暂无学生可排座！');
      return;
    }

    const shuffled = [...allStudents].sort(() => Math.random() - 0.5);

    seatMap = Array(config.rows)
      .fill(null)
      .map((_, r) =>
        Array(config.cols)
          .fill(null)
          .map((_, c) => {
            const st = shuffled.pop();
            return {
              student: st || null,
              position: { row: r, col: c }
            };
          })
      );

    unassignedStudents = shuffled;
    state.showToast('已完成智能随机排座');
    onUpdate();
  });

  // 4. 重置座位
  document.querySelector('#btn-seat-reset')?.addEventListener('click', () => {
    if (confirm('确认清空全部座位并将学生回收至未分配列表吗？')) {
      const allStudents: SeatingStudent[] = [...unassignedStudents];
      seatMap.forEach(row => {
        row.forEach(seat => {
          if (seat.student) allStudents.push(seat.student);
        });
      });

      seatMap = Array(config.rows)
        .fill(null)
        .map((_, r) =>
          Array(config.cols)
            .fill(null)
            .map((_, c) => createEmptySeat(r, c))
        );

      unassignedStudents = allStudents;
      state.showToast('座位表已重置');
      onUpdate();
    }
  });

  // 5. 视角切换
  document.querySelector('#btn-seat-view-student')?.addEventListener('click', () => {
    config.viewMode = 'student';
    onUpdate();
  });

  document.querySelector('#btn-seat-view-teacher')?.addEventListener('click', () => {
    config.viewMode = 'teacher';
    onUpdate();
  });

  // 6. 行列单独交换 (带位移动画)
  document.querySelectorAll<HTMLElement>('[data-row-swap]').forEach(btn => {
    btn.onclick = () => {
      if (isAnimating) return;
      const [rStr, dir] = btn.dataset.rowSwap!.split(':');
      const r = Number(rStr);
      const targetR = dir === 'up' ? r - 1 : r + 1;
      if (targetR >= 0 && targetR < config.rows) {
        isAnimating = true;
        document.querySelectorAll<HTMLElement>(`.seat-drop-cell[data-seat-row="${r}"]`).forEach(el => {
          el.classList.add(dir === 'up' ? 'anim-slide-up' : 'anim-slide-down');
        });
        document.querySelectorAll<HTMLElement>(`.seat-drop-cell[data-seat-row="${targetR}"]`).forEach(el => {
          el.classList.add(dir === 'up' ? 'anim-slide-down' : 'anim-slide-up');
        });
        setTimeout(() => {
          const temp = seatMap[r];
          seatMap[r] = seatMap[targetR];
          seatMap[targetR] = temp;
          syncPositions();
          onUpdate();
          isAnimating = false;
        }, 260);
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-col-swap]').forEach(btn => {
    btn.onclick = () => {
      if (isAnimating) return;
      const [cStr, dir] = btn.dataset.colSwap!.split(':');
      const c = Number(cStr);
      const targetC = dir === 'left' ? c - 1 : c + 1;
      if (targetC >= 0 && targetC < config.cols) {
        isAnimating = true;
        document.querySelectorAll<HTMLElement>(`.seat-drop-cell[data-seat-col="${c}"]`).forEach(el => {
          el.classList.add(dir === 'left' ? 'anim-slide-left' : 'anim-slide-right');
        });
        document.querySelectorAll<HTMLElement>(`.seat-drop-cell[data-seat-col="${targetC}"]`).forEach(el => {
          el.classList.add(dir === 'left' ? 'anim-slide-right' : 'anim-slide-left');
        });
        setTimeout(() => {
          seatMap.forEach(row => {
            const temp = row[c];
            row[c] = row[targetC];
            row[targetC] = temp;
          });
          syncPositions();
          onUpdate();
          isAnimating = false;
        }, 260);
      }
    };
  });

  // 7. 保存到数据库
  document.querySelector('#btn-seat-save')?.addEventListener('click', async () => {
    const layoutData = {
      rows: config.rows,
      cols: config.cols,
      podiumPosition: config.podiumPosition,
      aisles: config.aisles,
      aislePlacements: config.aislePlacements,
      viewMode: config.viewMode,
      seatMap
    };

    const currentCls = state.currentClass || 'c1';
    await state.db.execute('INSERT OR REPLACE INTO seating(id,class_id,rows,cols,layout) VALUES(?,?,?,?,?)', [
      `seat_${currentCls}`,
      currentCls,
      config.rows,
      config.cols,
      JSON.stringify(layoutData)
    ]);

    await state.refresh();
    state.showToast('座位表排布已成功保存到数据库！');
  });

  // 8. 导出 Excel
  document.querySelector('#btn-seat-export-excel')?.addEventListener('click', () => {
    try {
      const wb = XLSX.utils.book_new();

      // Sheet 1: 列表数据
      const listHeaders = ['排号', '列号', '学号', '姓名', '性别'];
      const listRows: any[][] = [listHeaders];
      seatMap.forEach((row, r) => {
        row.forEach((seat, c) => {
          if (seat.student) {
            listRows.push([
              r + 1,
              c + 1,
              seat.student.student_no || '',
              seat.student.name,
              seat.student.gender
            ]);
          }
        });
      });
      if (unassignedStudents.length > 0) {
        listRows.push(['未排座', '', '', '', '']);
        unassignedStudents.forEach(s => {
          listRows.push(['未排座', '', s.student_no || '', s.name, s.gender]);
        });
      }
      const wsList = XLSX.utils.aoa_to_sheet(listRows);
      XLSX.utils.book_append_sheet(wb, wsList, '座位名单明细');

      // Sheet 2: 可视化网格
      const visualRows: any[][] = [];
      const podiumRow = Array(config.cols + 1).fill('');
      podiumRow[Math.floor((config.cols + 1) / 2)] = '═ 讲台方向 ═';
      visualRows.push(podiumRow);

      const colHeader = [''];
      for (let c = 1; c <= config.cols; c++) colHeader.push(`第${c}列`);
      visualRows.push(colHeader);

      seatMap.forEach((row, r) => {
        const rData: any[] = [`第${r + 1}排`];
        row.forEach(seat => {
          if (seat.student) {
            rData.push(`${seat.student.name} (${seat.student.gender})`);
          } else {
            rData.push('空座');
          }
        });
        visualRows.push(rData);
      });
      const wsVisual = XLSX.utils.aoa_to_sheet(visualRows);
      XLSX.utils.book_append_sheet(wb, wsVisual, '教室座位可视化');

      XLSX.writeFile(wb, `班级座位表_${new Date().toISOString().slice(0, 10)}.xlsx`);
      state.showToast('Excel 座位表已成功导出');
    } catch (e) {
      alert('导出 Excel 失败: ' + String(e));
    }
  });

  // 9. 截图保存为 PNG
  document.querySelector('#btn-seat-capture')?.addEventListener('click', async () => {
    const area = document.querySelector('#seat-grid-capture-area') as HTMLElement;
    if (!area) return;

    state.showToast('正在生成座位表高清截图...');
    try {
      const canvas = await html2canvas(area, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true
      });
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `座位表截图_${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
      state.showToast('座位表截图已成功下载');
    } catch (e) {
      alert('截图保存失败: ' + String(e));
    }
  });

  // 10. 打印排版 (独立高清 A4 横版排版引擎)
  document.querySelector('#btn-seat-print')?.addEventListener('click', () => {
    printSeatingDocument();
  });

  // 11. 点击空座位手动选派或调整
  document.querySelectorAll<HTMLElement>('.seat-drop-cell').forEach(cell => {
    cell.onclick = () => {
      // 若刚刚发生拖拽则不触发点击
      if (justFinishedDragging) return;

      const r = Number(cell.dataset.seatRow);
      const c = Number(cell.dataset.seatCol);
      const currentSeat = seatMap[r][c];

      if (currentSeat.student) {
        // 已有学生，弹出操作弹窗
        showModal(
          `座位调整 · 第 ${r + 1} 排 ${c + 1} 座`,
          `
            <div style="font-size:14px;line-height:1.8">
              当前就座学生：<b>${esc(currentSeat.student.name)}</b> (${esc(currentSeat.student.gender)})<br>
              学号：${esc(currentSeat.student.student_no || '无')}
            </div>
            <div style="margin-top:16px;display:flex;gap:10px">
              <button type="button" class="danger-btn" id="btn-modal-unassign">将该学生移入未分配池</button>
            </div>
          `,
          async () => {}
        );
        document.querySelector('#btn-modal-unassign')?.addEventListener('click', () => {
          unassignedStudents.push(currentSeat.student!);
          currentSeat.student = null;
          document.querySelector('.modal-backdrop')?.remove();
          state.showToast('学生已移入未分配池');
          onUpdate();
        });
      } else {
        // 空座，从未分配学生池选择
        if (unassignedStudents.length === 0) {
          alert('暂无未分配学生！');
          return;
        }
        showModal(
          `分配学生至第 ${r + 1} 排 ${c + 1} 座`,
          `
            <label style="display:block;margin-bottom:8px;font-size:13px;font-weight:bold">选择学生：</label>
            <select name="selected_student_id" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px">
              ${unassignedStudents.map(s => `<option value="${s.id}">${esc(s.name)} (${esc(s.gender)} - 学号: ${esc(s.student_no || '')})</option>`).join('')}
            </select>
          `,
          async data => {
            const sid = String(data.get('selected_student_id') || '');
            const targetStIdx = unassignedStudents.findIndex(s => s.id === sid);
            if (targetStIdx !== -1) {
              const [st] = unassignedStudents.splice(targetStIdx, 1);
              currentSeat.student = st;
              state.showToast(`已将 ${st.name} 安排至第 ${r + 1} 排 ${c + 1} 座`);
              onUpdate();
            }
          }
        );
      }
    };
  });

  // 12. 极速、丝滑的 Pointer/Mouse 物理拖拽系统 (100% 免疫 WebView2 / OLE 拦截)
  bindPointerDragSystem(onUpdate);
}

/**
 * 基于 PointerEvents 的零依赖高精度拖拽系统
 */
function bindPointerDragSystem(onUpdate: () => void): void {
  const state = AppState.get();
  let dragOriginEl: HTMLElement | null = null;
  let ghostEl: HTMLElement | null = null;
  let startX = 0;
  let startY = 0;
  let isDragging = false;
  let dragPayload: {
    source: 'unassigned' | 'seat';
    studentId: string;
    name: string;
    gender: string;
    studentNo: string;
    row?: number;
    col?: number;
  } | null = null;

  const handlePointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return; // 仅限左键
    const target = (e.target as HTMLElement).closest('.seat-drag-handle') as HTMLElement;
    if (!target) return;

    const studentId = target.dataset.studentId;
    if (!studentId) return; // 空座不可拖拽

    const source = target.dataset.dragSource as 'unassigned' | 'seat';
    const name = target.dataset.studentName || '';
    const gender = target.dataset.studentGender || '男';
    const studentNo = target.dataset.studentNo || '';
    const row = target.dataset.seatRow !== undefined ? Number(target.dataset.seatRow) : undefined;
    const col = target.dataset.seatCol !== undefined ? Number(target.dataset.seatCol) : undefined;

    dragOriginEl = target;
    startX = e.clientX;
    startY = e.clientY;
    isDragging = false;

    dragPayload = { source, studentId, name, gender, studentNo, row, col };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  const handlePointerMove = (e: PointerEvent) => {
    if (!dragPayload || !dragOriginEl) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    // 移动超过 4px 判定为拖拽
    if (!isDragging && Math.hypot(dx, dy) > 4) {
      isDragging = true;
      justFinishedDragging = true;

      // 创建半透明悬浮镜像 (Ghost Avatar)
      ghostEl = document.createElement('div');
      ghostEl.id = 'seating-floating-ghost';
      ghostEl.style.cssText = `
        position: fixed;
        left: ${e.clientX}px;
        top: ${e.clientY}px;
        transform: translate(-50%, -50%) rotate(3deg) scale(1.06);
        z-index: 999999;
        pointer-events: none;
        padding: 8px 14px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: bold;
        background: ${dragPayload.gender === '女' ? '#fdf2f8' : '#eff6ff'};
        border: 2px solid ${dragPayload.gender === '女' ? '#db2777' : '#2563eb'};
        color: ${dragPayload.gender === '女' ? '#9d174d' : '#1e40af'};
        box-shadow: 0 12px 28px rgba(0,0,0,0.22);
        display: flex;
        align-items: center;
        gap: 6px;
      `;
      ghostEl.innerHTML = `
        <span>${Icons.User({ size: 14, color: dragPayload.gender === '女' ? '#db2777' : '#2563eb' })}</span>
        <span>${esc(dragPayload.name)}</span>
        <small style="opacity:0.8;font-size:10px">${esc(dragPayload.studentNo)}</small>
      `;
      document.body.appendChild(ghostEl);

      dragOriginEl.style.opacity = '0.35';
    }

    if (isDragging && ghostEl) {
      ghostEl.style.left = `${e.clientX}px`;
      ghostEl.style.top = `${e.clientY}px`;

      // 探测鼠标下方的目标
      const elemBelow = document.elementFromPoint(e.clientX, e.clientY);
      const hoveredCell = elemBelow?.closest('.seat-drop-cell') as HTMLElement;
      const hoveredDock = elemBelow?.closest('#unassigned-drop-zone') as HTMLElement;

      // 清除所有悬浮高亮
      document.querySelectorAll('.drop-target-active').forEach(el => el.classList.remove('drop-target-active'));

      if (hoveredCell) {
        hoveredCell.classList.add('drop-target-active');
      } else if (hoveredDock && dragPayload.source === 'seat') {
        hoveredDock.classList.add('drop-target-active');
      }
    }
  };

  const handlePointerUp = (e: PointerEvent) => {
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
    window.removeEventListener('pointercancel', handlePointerUp);

    if (ghostEl) {
      ghostEl.remove();
      ghostEl = null;
    }

    if (dragOriginEl) {
      dragOriginEl.style.opacity = '1';
    }

    document.querySelectorAll('.drop-target-active').forEach(el => el.classList.remove('drop-target-active'));

    if (isDragging && dragPayload) {
      const elemBelow = document.elementFromPoint(e.clientX, e.clientY);
      const targetCell = elemBelow?.closest('.seat-drop-cell') as HTMLElement;
      const targetDock = elemBelow?.closest('#unassigned-drop-zone') as HTMLElement;

      if (targetCell) {
        const targetRow = Number(targetCell.dataset.seatRow);
        const targetCol = Number(targetCell.dataset.seatCol);
        const targetSeat = seatMap[targetRow][targetCol];

        if (dragPayload.source === 'unassigned') {
          // 未分配池 -> 座位
          const stIdx = unassignedStudents.findIndex(s => s.id === dragPayload!.studentId);
          if (stIdx !== -1) {
            const [st] = unassignedStudents.splice(stIdx, 1);
            if (targetSeat.student) {
              unassignedStudents.push(targetSeat.student);
            }
            targetSeat.student = st;
            state.showToast(`已安排 ${st.name} 到第 ${targetRow + 1} 排 ${targetCol + 1} 座`);
            onUpdate();
          }
        } else if (dragPayload.source === 'seat') {
          // 座位 -> 座位 (对调或移动)
          const srcRow = dragPayload.row!;
          const srcCol = dragPayload.col!;
          if (srcRow !== targetRow || srcCol !== targetCol) {
            const srcSeat = seatMap[srcRow][srcCol];
            const temp = targetSeat.student;
            targetSeat.student = srcSeat.student;
            srcSeat.student = temp;
            state.showToast('已完成座位对调');
            onUpdate();
          }
        }
      } else if (targetDock && dragPayload.source === 'seat') {
        // 座位 -> 未分配池 (移出座位)
        const srcRow = dragPayload.row!;
        const srcCol = dragPayload.col!;
        const srcSeat = seatMap[srcRow][srcCol];
        if (srcSeat.student) {
          unassignedStudents.push(srcSeat.student);
          srcSeat.student = null;
          state.showToast('已将学生移回未分配池');
          onUpdate();
        }
      }

      setTimeout(() => {
        justFinishedDragging = false;
      }, 200);
    }

    dragOriginEl = null;
    dragPayload = null;
    isDragging = false;
  };

  document.querySelectorAll<HTMLElement>('.seat-drag-handle').forEach(handle => {
    handle.addEventListener('pointerdown', handlePointerDown);
  });
}

function syncPositions(): void {
  seatMap.forEach((row, r) => {
    row.forEach((seat, c) => {
      seat.position = { row: r, col: c };
    });
  });
}

function updateConfigRows(newRows: number): void {
  const oldRows = config.rows;
  config.rows = newRows;
  if (newRows > oldRows) {
    for (let r = oldRows; r < newRows; r++) {
      seatMap.push(
        Array(config.cols)
          .fill(null)
          .map((_, c) => createEmptySeat(r, c))
      );
    }
  } else if (newRows < oldRows) {
    for (let r = newRows; r < oldRows; r++) {
      seatMap[r].forEach(seat => {
        if (seat.student) unassignedStudents.push(seat.student);
      });
    }
    seatMap = seatMap.slice(0, newRows);
  }
  syncPositions();
}

function updateConfigCols(newCols: number): void {
  const oldCols = config.cols;
  config.cols = newCols;
  if (newCols > oldCols) {
    seatMap.forEach((row, r) => {
      for (let c = oldCols; c < newCols; c++) {
        row.push(createEmptySeat(r, c));
      }
    });
  } else if (newCols < oldCols) {
    seatMap.forEach(row => {
      for (let c = newCols; c < oldCols; c++) {
        if (row[c]?.student) unassignedStudents.push(row[c].student!);
      }
    });
    seatMap = seatMap.map(row => row.slice(0, newCols));
  }
  syncPositions();
}

/**
 * 独立的 A4 横版高清打印排版渲染引擎
 */
function printSeatingDocument(): void {
  const state = AppState.get();
  const cls = (state.cache.classes || []).find(c => c.id === state.currentClass);
  const className = cls ? cls.name : '高三（2）班';

  let iframe = document.querySelector('#seating-print-iframe') as HTMLIFrameElement;
  if (iframe) iframe.remove();

  iframe = document.createElement('iframe');
  iframe.id = 'seating-print-iframe';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const isTeacherView = config.viewMode === 'teacher';
  const rowOrder = isTeacherView
    ? [...Array(config.rows).keys()].reverse()
    : [...Array(config.rows).keys()];

  // 计算列与过道
  const aisleSet = new Set(config.aislePlacements);
  const columnIndices: { type: 'seat' | 'aisle'; actualIndex: number; displayNumber: number | null }[] = [];
  let seatNumber = 1;

  for (let i = 0; i <= config.cols; i++) {
    if (aisleSet.has(i)) {
      columnIndices.push({ type: 'aisle', actualIndex: i, displayNumber: null });
    }
    if (i < config.cols) {
      columnIndices.push({ type: 'seat', actualIndex: i, displayNumber: seatNumber++ });
    }
  }

  const finalColumns = isTeacherView ? [...columnIndices].reverse() : columnIndices;
  const gridColsCss = finalColumns.map(c => (c.type === 'seat' ? '1fr' : '20px')).join(' ');

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${className} 教室座位表</title>
      <style>
        @page {
          size: A4 landscape;
          margin: 0; /* 设置为 0 可彻底消除浏览器默认打印的网址、日期和页码页眉页脚 */
        }
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif;
          margin: 0;
          padding: 10mm 12mm;
          color: #1e293b;
          background: #fff;
        }
        .header {
          text-align: center;
          margin-bottom: 12px;
        }
        .header h1 {
          margin: 0 0 6px;
          font-size: 22px;
          font-weight: 800;
          letter-spacing: 2px;
          color: #0f172a;
        }
        .podium {
          background: #334155;
          color: #fff;
          width: 320px;
          margin: 0 auto 10px;
          text-align: center;
          padding: 6px 16px;
          font-size: 13px;
          font-weight: bold;
          border-radius: 6px;
          letter-spacing: 2px;
        }
        .grid-container {
          width: 100%;
          border: 1.5px solid #94a3b8;
          border-radius: 8px;
          padding: 10px;
          background: #fff;
        }
        .col-header {
          display: grid;
          grid-template-columns: 50px ${gridColsCss};
          gap: 6px;
          align-items: center;
          margin-bottom: 6px;
          font-size: 12px;
          font-weight: bold;
          color: #475569;
          text-align: center;
        }
        .row-item {
          display: grid;
          grid-template-columns: 50px ${gridColsCss};
          gap: 6px;
          align-items: center;
          margin-bottom: 6px;
        }
        .row-label {
          font-size: 12px;
          font-weight: bold;
          color: #475569;
          text-align: center;
          background: #f1f5f9;
          padding: 6px 0;
          border-radius: 6px;
          border: 1px solid #cbd5e1;
        }
        .seat-cell {
          border-radius: 6px;
          border: 1.5px solid #94a3b8;
          min-height: 48px;
          padding: 3px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          background: #fafafa;
        }
        .seat-cell.boy {
          background: #eff6ff !important;
          border-color: #60a5fa !important;
        }
        .seat-cell.girl {
          background: #fdf2f8 !important;
          border-color: #f472b6 !important;
        }
        .seat-cell .name {
          font-size: 13px;
          font-weight: 800;
          color: #0f172a;
          margin-bottom: 1px;
        }
        .seat-cell.boy .name { color: #1d4ed8; }
        .seat-cell.girl .name { color: #be185d; }
        .seat-cell .no {
          font-size: 10px;
          color: #475569;
        }
        .seat-cell.empty {
          color: #94a3b8;
          font-size: 11px;
          border-style: dashed;
        }
        .aisle-cell {
          background: #f1f5f9;
          border-radius: 4px;
          height: 100%;
          min-height: 48px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>${className} 教室座位表 ${isTeacherView ? '（教师视角）' : ''}</h1>
      </div>

      ${!isTeacherView ? '<div class="podium">═ 讲台 · 黑板方向 ═</div>' : ''}

      <div class="grid-container">
        <div class="col-header">
          <div>排\\列</div>
          ${finalColumns.map(c => (c.type === 'aisle' ? '<div>走道</div>' : `<div>第 ${c.displayNumber} 列</div>`)).join('')}
        </div>

        ${rowOrder
          .map(
            rIndex => `
          <div class="row-item">
            <div class="row-label">${rIndex + 1}排</div>
            ${finalColumns
              .map(c => {
                if (c.type === 'aisle') {
                  return '<div class="aisle-cell"></div>';
                }
                const seat = seatMap[rIndex][c.actualIndex];
                const st = seat?.student;
                if (st) {
                  const isGirl = st.gender === '女';
                  return `
                    <div class="seat-cell ${isGirl ? 'girl' : 'boy'}">
                      <div class="name">${esc(st.name)}</div>
                      <div class="no">${esc(st.student_no || '在籍')}</div>
                    </div>
                  `;
                }
                return '<div class="seat-cell empty">空座</div>';
              })
              .join('')}
          </div>
        `
          )
          .join('')}
      </div>

      ${isTeacherView ? '<div class="podium" style="margin-top:10px">═ 讲台 · 黑板方向 (教师视角) ═</div>' : ''}
    </body>
    </html>
  `;

  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    }, 250);
  }
}


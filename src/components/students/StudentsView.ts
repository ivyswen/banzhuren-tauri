/**
 * 学生管理模块 (Students Management Module)
 * 包含：学生档案管理、Excel 批量导入、标准模板下载、档案编辑与删除、快速检索
 */
import { AppState, esc, uid } from '../../services/state';
import { Row } from '../../types';
import { showModal } from '../common/Modal';
import { Icons } from '../../icons';
import * as XLSX from 'xlsx';

function studentRows(ss: Row[]): string {
  return (
    ss
      .map(
        s => `
      <tr>
        <td>
          <div class="person">
            <span class="avatar mini" style="background:${s.gender === '女' ? '#fdf2f8' : '#eff6ff'};color:${s.gender === '女' ? '#db2777' : '#2563eb'};border:1px solid ${s.gender === '女' ? '#fbcfe8' : '#bfdbfe'}">
              ${esc(s.name).slice(0, 1)}
            </span>
            <div>
              <b style="font-size:14px">${esc(s.name)}</b>
              <small style="color:#64748b;display:block">学号: ${esc(s.student_no)}</small>
            </div>
          </div>
        </td>
        <td><span class="badge ${s.gender === '女' ? 'warn' : 'primary'}">${esc(s.gender || '男')}</span></td>
        <td>${s.dormitory && (s.dormitory === '1' || s.dormitory === 1 || s.dormitory === '住校') ? '<span class="badge success">住校</span>' : '<span class="badge">走读</span>'}</td>
        <td><b>${esc(s.position || '—')}</b></td>
        <td>
          <div class="progress" style="width:60px;display:inline-block;vertical-align:middle;margin-right:6px"><i style="width:${Math.round(Number(s.attendance || 1) * 100)}%"></i></div>
          <small>${Math.round(Number(s.attendance || 1) * 100)}%</small>
        </td>
        <td><b>${s.score || 0}</b> / ${s.score_full || 450}</td>
        <td><span class="points" style="font-weight:bold;color:var(--primary)">${s.points || 100}</span></td>
        <td>${s.warning ? `<span class="badge danger">${esc(s.warning)}</span>` : '<span style="color:#94a3b8">—</span>'}</td>
        <td>
          <button class="text-btn" data-edit-student="${s.id}">编辑</button>
          <button class="text-btn danger-text" data-del-student="${s.id}">删除</button>
        </td>
      </tr>
    `
      )
      .join('') ||
    `<tr><td colspan="9"><div class="empty" style="padding:40px 0;text-align:center;color:#94a3b8">当前班级暂无学生数据，请点击右上角「批量导入 Excel」或「新增学生」</div></td></tr>`
  );
}

export function renderStudentsView(): string {
  const state = AppState.get();
  const ss = state.activeClassStudents();
  const currentCls = (state.cache.classes || []).find(c => c.id === state.currentClass);
  const className = currentCls ? currentCls.name : '全校班级';

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">总览 / 学生管理</p>
        <h1>学生档案管理</h1>
        <p class="muted">当前所在：<b>${esc(className)}</b>，共 ${ss.length} 名学生，支持 Excel 批量导入、模板下载与档案维护。</p>
      </div>
      <div class="title-actions" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <input class="search" id="student-search" placeholder="搜索姓名、学号或职务…" style="width:200px" />
        <button class="outline" id="btn-download-student-template" title="下载标准导入 Excel 模板" style="display:flex;align-items:center;gap:5px">${Icons.Download({ size: 14 })} 下载导入模板</button>
        <button class="outline" id="btn-import-student-excel" title="从 Excel 批量导入学生名单" style="display:flex;align-items:center;gap:5px">${Icons.Upload({ size: 14 })} 批量导入 Excel</button>
        <input type="file" id="student-excel-file-input" accept=".xlsx, .xls, .csv" style="display:none" />
        <button class="primary" id="add-student" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 新增学生</button>
      </div>
    </div>

    <div class="card table-wrap" style="background:#fff;border-radius:14px;border:1px solid #e2e8f0;overflow:hidden">
      <table>
        <thead>
          <tr>
            <th>学生姓名 / 学号</th>
            <th>性别</th>
            <th>住校状态</th>
            <th>班级职务</th>
            <th>考勤率</th>
            <th>综合成绩</th>
            <th>德育积分</th>
            <th>关怀预警</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody id="student-body">
          ${studentRows(ss)}
        </tbody>
      </table>
    </div>
  `;
}

export function bindStudentsEvents(onLayoutUpdate: () => void): void {
  const state = AppState.get();

  // 1. 下载导入模板
  document.querySelector('#btn-download-student-template')?.addEventListener('click', () => {
    downloadStudentTemplate();
    state.showToast('学生名单导入模板已开始下载');
  });

  // 2. 触发 Excel 文件选择
  const fileInput = document.querySelector('#student-excel-file-input') as HTMLInputElement;
  document.querySelector('#btn-import-student-excel')?.addEventListener('click', () => {
    if (fileInput) {
      fileInput.value = '';
      fileInput.click();
    }
  });

  // 3. 文件上传并解析
  fileInput?.addEventListener('change', async e => {
    const files = (e.target as HTMLInputElement).files;
    if (!files || files.length === 0) return;
    const file = files[0];

    try {
      state.showToast('正在解析 Excel 数据...');
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const rawRows = XLSX.utils.sheet_to_json<any>(sheet, { defval: '' });

      if (!rawRows || rawRows.length === 0) {
        alert('导入失败：Excel 工作表内容为空！');
        return;
      }

      // 规范化字段解析
      const parsedStudents: any[] = [];
      for (const row of rawRows) {
        // 查找姓名
        const name = String(row['姓名*'] || row['姓名'] || row['学生姓名'] || row['名字'] || '').trim();
        if (!name) continue;

        // 查找学号
        const student_no = String(row['学号*'] || row['学号'] || row['考号'] || row['学生学号'] || '').trim() || `S${Date.now().toString().slice(-4)}${parsedStudents.length + 1}`;

        // 查找性别
        const genderStr = String(row['性别*'] || row['性别'] || '').trim();
        const gender = genderStr.includes('女') || genderStr.toLowerCase().includes('female') ? '女' : '男';

        // 手机号
        const phone = String(row['手机号'] || row['手机'] || row['联系电话'] || row['电话'] || '').trim();

        // 住校
        const dormStr = String(row['住校状态(住校/走读)'] || row['住校状态'] || row['住校'] || row['是否住校'] || '').trim();
        const dormitory = dormStr.includes('住') || dormStr === '1' || dormStr === '是' ? '1' : '0';

        // 职务
        const position = String(row['班干部职务'] || row['职务'] || row['班干部'] || '').trim();

        // 家长信息
        const parent = String(row['家长姓名与电话'] || row['家长信息'] || row['家长姓名'] || row['家长'] || '').trim();

        // 预警
        const warning = String(row['预警或特殊关注'] || row['预警'] || row['特殊关注'] || '').trim();

        // 标签
        const tags = String(row['个性标签与特长'] || row['个性标签'] || row['标签'] || row['特长'] || row['备注'] || '').trim();

        parsedStudents.push({
          name,
          student_no,
          gender,
          phone,
          dormitory,
          position,
          parent,
          warning,
          tags
        });
      }

      if (parsedStudents.length === 0) {
        alert('未能从 Excel 中识别到有效的学生姓名，请检查表头是否包含「姓名」列！');
        return;
      }

      const targetClassId = state.currentClass === 'all' ? (state.cache.classes[0]?.id || 'c1') : state.currentClass;
      const targetClassName = (state.cache.classes || []).find(c => c.id === targetClassId)?.name || '当前班级';

      showModal(
        '确认批量导入学生名单',
        `
          <div style="font-size:14px;line-height:1.8">
            <p>已成功从 Excel 文件中解析出 <b>${parsedStudents.length}</b> 名学生档案：</p>
            <ul style="max-height:180px;overflow-y:auto;background:#f8fafc;padding:10px 24px;border-radius:8px;border:1px solid #e2e8f0;margin:10px 0">
              ${parsedStudents.slice(0, 10).map(s => `<li><b>${esc(s.name)}</b> (${s.gender} · 学号: ${esc(s.student_no)} · ${s.dormitory === '1' ? '住校' : '走读'})</li>`).join('')}
              ${parsedStudents.length > 10 ? `<li style="color:#64748b">... 以及其他 ${parsedStudents.length - 10} 名学生</li>` : ''}
            </ul>
            <p style="color:#475569">目标导入班级：<b style="color:var(--primary)">${esc(targetClassName)}</b></p>
          </div>
        `,
        async () => {
          for (const s of parsedStudents) {
            await state.db.execute(
              'INSERT INTO students(id,class_id,name,student_no,gender,phone,dormitory,position,tags,parent,attendance,score,score_full,rank,warning,points) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
              [
                uid('st'),
                targetClassId,
                s.name,
                s.student_no,
                s.gender,
                s.phone,
                s.dormitory,
                s.position,
                s.tags,
                s.parent,
                1.0,
                0,
                450,
                0,
                s.warning,
                100
              ]
            );
          }

          // 更新班级学生总人数
          await state.db.execute(
            'UPDATE classes SET student_count = (SELECT COUNT(*) FROM students WHERE class_id = ?) WHERE id = ?',
            [targetClassId, targetClassId]
          );

          await state.refresh();
          state.showToast(`成功导入 ${parsedStudents.length} 名学生档案！`);
          onLayoutUpdate();
        }
      );
    } catch (err) {
      alert('解析 Excel 文件出错: ' + String(err));
    }
  });

  // 4. 单个新增学生
  document.querySelector('#add-student')?.addEventListener('click', () =>
    showModal(
      '新增学生档案',
      `
        <div class="form-grid">
          <label>姓名 <span style="color:#ef4444">*</span><input name="name" required placeholder="如：李华"></label>
          <label>学号 <span style="color:#ef4444">*</span><input name="student_no" required placeholder="如：20260101"></label>
          <label>性别 <span style="color:#ef4444">*</span><select name="gender"><option value="男">男</option><option value="女">女</option></select></label>
          <label>手机号<input name="phone" placeholder="如：13800000000"></label>
          <label>住校状态<select name="dormitory"><option value="0">走读</option><option value="1">住校</option></select></label>
          <label>班干部职务<input name="position" placeholder="如：学习委员 / 无"></label>
          <label>家长姓名与电话<input name="parent" placeholder="如：李先生 (父亲) 13900000000"></label>
          <label>关怀预警<input name="warning" placeholder="如：体质易过敏 / 特困生 / 无"></label>
          <label style="grid-column:span 2">个性标签与特长<input name="tags" placeholder="如：理科优异,长跑健将"></label>
        </div>
      `,
      async f => {
        const targetClassId = state.currentClass === 'all' ? (state.cache.classes[0]?.id || 'c1') : state.currentClass;
        await state.db.execute(
          'INSERT INTO students(id,class_id,name,student_no,gender,phone,dormitory,position,tags,parent,attendance,score,score_full,rank,warning,points) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
          [
            uid('st'),
            targetClassId,
            String(f.get('name') || '').trim(),
            String(f.get('student_no') || '').trim(),
            String(f.get('gender') || '男'),
            String(f.get('phone') || ''),
            String(f.get('dormitory') || '0'),
            String(f.get('position') || ''),
            String(f.get('tags') || ''),
            String(f.get('parent') || ''),
            1.0,
            0,
            450,
            0,
            String(f.get('warning') || ''),
            100
          ]
        );

        await state.db.execute(
          'UPDATE classes SET student_count = (SELECT COUNT(*) FROM students WHERE class_id = ?) WHERE id = ?',
          [targetClassId, targetClassId]
        );

        await state.refresh();
        state.showToast('学生档案已添加');
        onLayoutUpdate();
      }
    )
  );

  // 5. 编辑学生档案
  document.querySelectorAll<HTMLElement>('[data-edit-student]').forEach(btn => {
    btn.onclick = () => {
      const studentId = btn.dataset.editStudent!;
      const student = (state.cache.students || []).find(s => s.id === studentId);
      if (!student) return;

      showModal(
        `编辑学生档案 · ${student.name}`,
        `
          <div class="form-grid">
            <label>姓名 <span style="color:#ef4444">*</span><input name="name" value="${esc(student.name)}" required></label>
            <label>学号 <span style="color:#ef4444">*</span><input name="student_no" value="${esc(student.student_no || '')}" required></label>
            <label>性别 <span style="color:#ef4444">*</span>
              <select name="gender">
                <option value="男" ${student.gender === '男' ? 'selected' : ''}>男</option>
                <option value="女" ${student.gender === '女' ? 'selected' : ''}>女</option>
              </select>
            </label>
            <label>手机号<input name="phone" value="${esc(student.phone || '')}"></label>
            <label>住校状态
              <select name="dormitory">
                <option value="0" ${student.dormitory === '0' || !student.dormitory ? 'selected' : ''}>走读</option>
                <option value="1" ${student.dormitory === '1' || student.dormitory === 1 ? 'selected' : ''}>住校</option>
              </select>
            </label>
            <label>班干部职务<input name="position" value="${esc(student.position || '')}"></label>
            <label>家长姓名与电话<input name="parent" value="${esc(student.parent || '')}"></label>
            <label>关怀预警<input name="warning" value="${esc(student.warning || '')}"></label>
            <label style="grid-column:span 2">个性标签与特长<input name="tags" value="${esc(student.tags || '')}"></label>
          </div>
        `,
        async f => {
          await state.db.execute(
            'UPDATE students SET name=?, student_no=?, gender=?, phone=?, dormitory=?, position=?, parent=?, warning=?, tags=? WHERE id=?',
            [
              String(f.get('name') || '').trim(),
              String(f.get('student_no') || '').trim(),
              String(f.get('gender') || '男'),
              String(f.get('phone') || ''),
              String(f.get('dormitory') || '0'),
              String(f.get('position') || ''),
              String(f.get('parent') || ''),
              String(f.get('warning') || ''),
              String(f.get('tags') || ''),
              studentId
            ]
          );

          await state.refresh();
          state.showToast('学生档案已更新');
          onLayoutUpdate();
        }
      );
    };
  });

  // 6. 删除学生
  document.querySelectorAll<HTMLElement>('[data-del-student]').forEach(x => {
    x.onclick = async () => {
      if (confirm('确认删除该学生及其档案吗？此操作不可撤销。')) {
        const studentId = x.dataset.delStudent!;
        const student = (state.cache.students || []).find(s => s.id === studentId);
        const classId = student?.class_id || state.currentClass;

        await state.db.execute('DELETE FROM students WHERE id=?', [studentId]);
        if (classId && classId !== 'all') {
          await state.db.execute(
            'UPDATE classes SET student_count = (SELECT COUNT(*) FROM students WHERE class_id = ?) WHERE id = ?',
            [classId, classId]
          );
        }

        await state.refresh();
        state.showToast('学生档案已删除');
        onLayoutUpdate();
      }
    };
  });

  // 7. 搜索过滤
  document.querySelector('#student-search')?.addEventListener('input', e => {
    const q = (e.target as HTMLInputElement).value.toLowerCase();
    const list = state.activeClassStudents().filter(s => `${s.name}${s.student_no}${s.position || ''}`.toLowerCase().includes(q));
    const tbody = document.querySelector('#student-body');
    if (tbody) tbody.innerHTML = studentRows(list);
  });
}

/**
 * 生成并下载标准学生名单 Excel 导入模板
 */
function downloadStudentTemplate(): void {
  const headers = [
    '姓名*',
    '学号*',
    '性别*',
    '手机号',
    '住校状态(住校/走读)',
    '班干部职务',
    '家长姓名与电话',
    '预警或特殊关注',
    '个性标签与特长'
  ];

  const sampleRows = [
    ['李子轩', '20260101', '男', '13800138001', '住校', '班长', '李先生 (父亲) 13900000001', '无', '理科特长,自律'],
    ['张雨桐', '20260102', '女', '13800138002', '走读', '学习委员', '张女士 (母亲) 13900000002', '体质易过敏', '文娱积极,英语优异'],
    ['王浩宇', '20260103', '男', '13800138003', '住校', '体育委员', '王先生 (父亲) 13900000003', '无', '长跑健将,阳光开朗'],
    ['陈欣怡', '20260104', '女', '13800138004', '走读', '宣传委员', '陈女士 (母亲) 13900000004', '无', '书法特长,做事细心']
  ];

  const data = [headers, ...sampleRows];
  const ws = XLSX.utils.aoa_to_sheet(data);

  // 设置列宽
  ws['!cols'] = [
    { wch: 12 }, // 姓名
    { wch: 14 }, // 学号
    { wch: 8 },  // 性别
    { wch: 15 }, // 手机号
    { wch: 22 }, // 住校状态
    { wch: 14 }, // 班干部职务
    { wch: 28 }, // 家长信息
    { wch: 18 }, // 预警
    { wch: 24 }  // 标签
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '学生名单导入模板');
  XLSX.writeFile(wb, '班级学生名单导入模板.xlsx');
}

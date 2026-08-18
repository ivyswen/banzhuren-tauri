/**
 * 班级管理模块 (Classes Management View)
 * 支持：新增班级、编辑班级信息（班级名称/年级/教室/班主任）、设为当前班级、删除班级
 */
import { AppState, esc, uid } from '../../services/state';
import { showModal } from '../common/Modal';
import { Icons } from '../../icons';

export function renderClassesView(): string {
  const state = AppState.get();
  const activeClassId = state.currentClass;

  return `
    <div class="page-title">
      <div>
        <p class="eyebrow">总览 / 班级管理</p>
        <h1>班级管理</h1>
        <p class="muted">维护班级信息、教室与班主任，切换后全系统数据实时联动。</p>
      </div>
      <button class="primary" id="add-class" style="display:flex;align-items:center;gap:5px">${Icons.Plus({ size: 14 })} 新增班级</button>
    </div>

    <div class="class-grid">
      ${(state.cache.classes || [])
        .map(
          c => {
            const isCurrent = c.id === activeClassId;
            return `
            <article class="class-card" style="border:${isCurrent ? '2px solid var(--primary)' : '1px solid #e5eaf2'};position:relative;box-shadow:${isCurrent ? '0 8px 24px rgba(43,127,255,0.15)' : 'none'}">
              <div class="class-cover" style="${isCurrent ? 'background:linear-gradient(135deg,var(--primary),var(--primary-dark))' : 'background:linear-gradient(135deg,#475569,#334155)'}">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <span>${esc(c.grade)}</span>
                  ${isCurrent ? '<span style="background:#fff;color:var(--primary);padding:2px 8px;border-radius:999px;font-size:10px;font-weight:700">当前激活</span>' : ''}
                </div>
                <b>${esc(c.name)}</b>
              </div>
              <div class="class-info">
                <div>
                  <small>班主任</small>
                  <b>${esc(c.teacher || '班主任')}</b>
                </div>
                <div>
                  <small>教室</small>
                  <b>${esc(c.room || '未设置')}</b>
                </div>
                <div>
                  <small>学生数</small>
                  <b>${c.student_count || 0} 人</b>
                </div>
              </div>
              <div class="card-actions" style="display:flex;gap:8px;align-items:center">
                ${
                  isCurrent
                    ? `<button class="outline" style="flex:1;background:var(--primary-soft);color:var(--primary);border-color:var(--primary)" disabled>当前选中</button>`
                    : `<button class="outline" style="flex:1" data-use="${c.id}">设为当前班级</button>`
                }
                <button class="outline" style="padding:9px 12px;display:flex;align-items:center;gap:4px" data-edit-class="${c.id}" title="编辑班级名称与信息">${Icons.Pencil({ size: 13 })} 编辑</button>
                <button class="icon-btn danger-text" data-del-class="${c.id}" title="删除班级" style="padding:9px">${Icons.Trash({ size: 14, color: '#dc2626' })}</button>
              </div>
            </article>
          `;
          }
        )
        .join('')}
    </div>
    <div id="modal"></div>
  `;
}

export function bindClassesEvents(onLayoutUpdate: () => void): void {
  const state = AppState.get();

  // 1. 新增班级
  document.querySelector('#add-class')?.addEventListener('click', () =>
    showModal(
      '新增班级',
      `
        <div class="form-grid">
          <label>班级名称 <span style="color:#ef4444">*</span><input name="name" required placeholder="如：高二（1）班"></label>
          <label>年级 <span style="color:#ef4444">*</span><input name="grade" required placeholder="如：高二"></label>
          <label>教室<input name="room" placeholder="如：启明楼 301"></label>
          <label>班主任<input name="teacher" value="${esc(state.settings.teacher_name || '班主任')}" placeholder="班主任姓名"></label>
        </div>
      `,
      async f => {
        const name = String(f.get('name') || '').trim();
        const grade = String(f.get('grade') || '').trim();
        const room = String(f.get('room') || '').trim();
        const teacher = String(f.get('teacher') || '').trim() || (state.settings.teacher_name || '班主任');

        if (!name || !grade) {
          alert('请填写班级名称与所属年级！');
          return;
        }

        const newId = uid('class');
        await state.db.execute(
          'INSERT INTO classes(id,name,grade,room,teacher,student_count) VALUES(?,?,?,?,?,?)',
          [newId, name, grade, room, teacher, 0]
        );
        state.currentClass = newId;
        await state.refresh();
        state.showToast(`班级【${name}】已创建并设为当前班级`);
        onLayoutUpdate();
      }
    )
  );

  // 2. 编辑班级名称与信息
  document.querySelectorAll<HTMLElement>('[data-edit-class]').forEach(btn => {
    btn.onclick = () => {
      const classId = btn.dataset.editClass!;
      const cls = (state.cache.classes || []).find(c => c.id === classId);
      if (!cls) return;

      showModal(
        `编辑班级 · ${cls.name}`,
        `
          <div class="form-grid">
            <label>班级名称 <span style="color:#ef4444">*</span><input name="name" value="${esc(cls.name)}" required placeholder="如：高二（1）班"></label>
            <label>年级 <span style="color:#ef4444">*</span><input name="grade" value="${esc(cls.grade)}" required placeholder="如：高二"></label>
            <label>教室<input name="room" value="${esc(cls.room || '')}" placeholder="如：启明楼 301"></label>
            <label>班主任<input name="teacher" value="${esc(cls.teacher || '')}" placeholder="班主任姓名"></label>
          </div>
        `,
        async f => {
          const name = String(f.get('name') || '').trim();
          const grade = String(f.get('grade') || '').trim();
          const room = String(f.get('room') || '').trim();
          const teacher = String(f.get('teacher') || '').trim();

          if (!name || !grade) {
            alert('请填写班级名称与所属年级！');
            return;
          }

          await state.db.execute(
            'UPDATE classes SET name=?, grade=?, room=?, teacher=? WHERE id=?',
            [name, grade, room, teacher, classId]
          );

          await state.refresh();
          state.showToast(`班级【${name}】信息已更新`);
          onLayoutUpdate();
        }
      );
    };
  });

  // 3. 设为当前班级
  document.querySelectorAll<HTMLElement>('[data-use]').forEach(x => {
    x.onclick = () => {
      state.currentClass = x.dataset.use!;
      state.showToast('已切换当前工作班级');
      onLayoutUpdate();
    };
  });

  // 4. 删除班级
  document.querySelectorAll<HTMLElement>('[data-del-class]').forEach(x => {
    x.onclick = async () => {
      const classId = x.dataset.delClass!;
      const cls = (state.cache.classes || []).find(c => c.id === classId);
      if (!cls) return;

      if (confirm(`确认删除班级【${cls.name}】吗？此操作不可撤销。`)) {
        await state.db.execute('DELETE FROM classes WHERE id=?', [classId]);
        if (state.currentClass === classId) {
          state.currentClass = 'all';
        }
        await state.refresh();
        state.showToast(`班级【${cls.name}】已删除`);
        onLayoutUpdate();
      }
    };
  });
}

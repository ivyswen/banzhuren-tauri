export function showModal(
  title: string,
  body: string,
  onSave: (form: FormData) => Promise<void>
): void {
  const m =
    document.querySelector('#modal') ||
    document.body.appendChild(Object.assign(document.createElement('div'), { id: 'modal' }));

  m.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal">
        <div class="modal-head">
          <h3>${title}</h3>
          <button class="icon-btn" id="close-modal">×</button>
        </div>
        <form id="modal-form">
          ${body}
          <div class="modal-actions">
            <button type="button" class="outline" id="cancel-modal">取消</button>
            <button class="primary" type="submit">保存</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const close = () => {
    m.innerHTML = '';
  };

  m.querySelector('#close-modal')!.addEventListener('click', close);
  m.querySelector('#cancel-modal')!.addEventListener('click', close);
  m.querySelector('form')!.addEventListener('submit', async e => {
    e.preventDefault();
    await onSave(new FormData(e.currentTarget as HTMLFormElement));
    close();
  });
}

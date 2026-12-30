/* Native controls first. Local behavior only, no routing or storage. */
(() => {
  if (window.DSLControls) return;
  const status = (node, message, error = false) => {
    if (!node) return;
    node.toggleAttribute('data-error', error);
    node.textContent = message;
  };
  function select(button) {
    const group = button.closest('[data-ds-one]');
    const on = !!group || button.getAttribute('aria-pressed') !== 'true';
    if (group) group.querySelectorAll('[data-ds-toggle]').forEach(b => b.setAttribute('aria-pressed','false'));
    button.setAttribute('aria-pressed', String(on));
    button.dispatchEvent(new CustomEvent('ds-change',{bubbles:true,detail:{on,value:button.value}}));
  }
  document.addEventListener('click', async event => {
    const b = event.target.closest('.dsl button');
    if (!b || b.disabled || event.defaultPrevented) return;
    const d = b.dataset;
    if ('dsToggle' in d) select(b);
    if (d.dsOpen) {
      const dialog = document.getElementById(d.dsOpen);
      if (dialog?.matches('dialog') && !dialog.open) {
        dialog.addEventListener('close', () => {
          if (b.isConnected && document.activeElement === document.body) b.focus();
        }, {once:true});
        dialog.showModal();
      }
    }
    if ('dsClose' in d) b.closest('dialog')?.close();
    if (d.dsCopy) {
      const code = document.getElementById(d.dsCopy);
      const output = b.parentNode.querySelector('[role=status]');
      try {
        await navigator.clipboard.writeText(code.textContent);
        status(output,'Copied.');
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status(output,'Text selected. Use your device’s Copy command.');
      }
    }
  });
  window.DSLControls = Object.freeze({status});
})();

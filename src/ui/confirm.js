let onAccept = null;

export function closeDecision() {
  document.getElementById('decision-dialog')?.classList.add('view-hidden');
  onAccept = null;
}

export function showDecision({ title, message, acceptLabel, cancelLabel = 'Tetap di sini', onConfirm }) {
  document.getElementById('decision-title').textContent = title;
  document.getElementById('decision-message').textContent = message;
  document.getElementById('decision-accept').textContent = acceptLabel;
  document.getElementById('decision-cancel').textContent = cancelLabel;
  onAccept = onConfirm;
  document.getElementById('decision-dialog').classList.remove('view-hidden');
  document.getElementById('decision-cancel').focus();
}

export function initDecision() {
  document.getElementById('decision-cancel').addEventListener('click', closeDecision);
  document.getElementById('decision-accept').addEventListener('click', () => {
    const action = onAccept;
    closeDecision();
    action?.();
  });
}

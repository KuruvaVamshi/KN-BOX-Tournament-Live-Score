import Swal from 'sweetalert2';

const baseSwal = Swal.mixin({
  background: '#0A2B1B',
  color: '#F8FFFB',
  buttonsStyling: false,
  customClass: {
    popup: 'kn-swal-popup',
    title: 'kn-swal-title',
    htmlContainer: 'kn-swal-text',
    confirmButton: 'kn-swal-confirm',
    cancelButton: 'kn-swal-cancel',
  },
});

const toastMixin = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 2200,
  timerProgressBar: true,
  background: '#0B3320',
  color: '#F8FFFB',
  customClass: {
    popup: 'kn-swal-toast',
    title: 'kn-swal-toast-title',
  },
});

export function toastSuccess(title: string) {
  return toastMixin.fire({
    icon: 'success',
    iconColor: '#34D399',
    title,
  });
}

export function toastInfo(title: string) {
  return toastMixin.fire({
    icon: 'info',
    iconColor: '#38BDF8',
    title,
  });
}

export function alertSuccess(title: string, text?: string) {
  return baseSwal.fire({
    icon: 'success',
    iconColor: '#34D399',
    title,
    text,
    confirmButtonText: 'Awesome!',
  });
}

export function alertWarning(title: string, text?: string) {
  return baseSwal.fire({
    icon: 'warning',
    iconColor: '#FBBF24',
    title,
    text,
    confirmButtonText: 'Got it',
  });
}

export function alertError(title: string, text?: string) {
  return baseSwal.fire({
    icon: 'error',
    iconColor: '#FB7185',
    title,
    text,
    confirmButtonText: 'OK',
  });
}

export function alertTrophy(title: string, resultText: string) {
  return baseSwal.fire({
    icon: 'success',
    iconColor: '#FACC15',
    title,
    html: `<div style="font-size:15px;font-weight:700;color:#FDE047;margin-top:4px;">🏆 ${escapeHtml(resultText)}</div>`,
    confirmButtonText: 'View Scorecard',
  });
}

export function alertCoinFlip(winnerName: string, side: 'HEADS' | 'TAILS') {
  return baseSwal.fire({
    icon: 'info',
    iconColor: '#FACC15',
    title: `🪙 ${side}!`,
    html: `<div style="font-size:14px;color:#E2E8F0;">Coin landed on <strong style="color:#FDE047;">${side}</strong>.<br/><strong style="color:#34D399;font-size:16px;">${escapeHtml(winnerName)}</strong> wins the toss!</div>`,
    confirmButtonText: 'Pick Bat / Bowl',
  });
}

export async function confirmAction(params: {
  title: string;
  text?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}): Promise<boolean> {
  const res = await baseSwal.fire({
    icon: 'question',
    iconColor: params.danger ? '#FB7185' : '#FACC15',
    title: params.title,
    text: params.text,
    showCancelButton: true,
    confirmButtonText: params.confirmText ?? 'Yes, proceed',
    cancelButtonText: params.cancelText ?? 'Cancel',
    reverseButtons: true,
    customClass: {
      popup: 'kn-swal-popup',
      title: 'kn-swal-title',
      htmlContainer: 'kn-swal-text',
      confirmButton: params.danger ? 'kn-swal-danger' : 'kn-swal-confirm',
      cancelButton: 'kn-swal-cancel',
    },
  });
  return res.isConfirmed;
}

function escapeHtml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

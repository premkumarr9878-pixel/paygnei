/* Helpers: format, toast, confetti, color picker */
import confetti from 'canvas-confetti';
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const fmt = (n) => '₹' + (Number(n) || 0).toLocaleString('en-IN');
export const fmtMonth = (d = new Date()) =>
  d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

let toastId = 0;
const toastListeners = new Set();
export function showToast(message, type = 'success') {
  const t = { id: ++toastId, message, type };
  toastListeners.forEach(fn => fn(t));
}
export function subscribeToasts(fn) {
  toastListeners.add(fn);
  return () => toastListeners.delete(fn);
}

export function launchConfetti() {
  confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 }, colors: ['#2563EB','#10B981','#F59E0B','#8B5CF6'] });
}

export const colorMap = {
  blue:   'linear-gradient(135deg, #2563EB, #4F46E5)',
  green:  'linear-gradient(135deg, #10B981, #059669)',
  orange: 'linear-gradient(135deg, #F59E0B, #d97706)',
  purple: 'linear-gradient(135deg, #8B5CF6, #6d28d9)',
  red:    'linear-gradient(135deg, #EF4444, #dc2626)',
};
export const pickColor = (i) => Object.keys(colorMap)[i % 5];

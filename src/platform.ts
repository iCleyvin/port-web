export type Device = 'windows' | 'linux' | 'mac' | 'phone';

export const isPhone = () => /Android|iPhone|iPad/i.test(navigator.userAgent);

export function currentDevice(): Device {
  if (isPhone()) return 'phone';
  if (/Mac/i.test(navigator.userAgent)) return 'mac';
  return /Linux|X11/i.test(navigator.userAgent) ? 'linux' : 'windows';
}

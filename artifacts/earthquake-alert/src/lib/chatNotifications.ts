const lastNotifMs: Record<string, number> = {};

function getAudioCtx(): AudioContext {
  return new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
}

export function playReceiveSound(): void {
  try {
    const ctx = getAudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(523, now);
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(659, now + 0.1);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.02);
    gain.gain.setValueAtTime(0.25, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    osc1.start(now);
    osc1.stop(now + 0.13);
    osc2.start(now + 0.1);
    osc2.stop(now + 0.55);

    setTimeout(() => ctx.close(), 1000);
  } catch {
  }
}

export function playSendSound(): void {
  try {
    const ctx = getAudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = "sine";
    osc.frequency.setValueAtTime(900, now);
    osc.frequency.exponentialRampToValueAtTime(700, now + 0.12);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.start(now);
    osc.stop(now + 0.18);

    setTimeout(() => ctx.close(), 500);
  } catch {
  }
}

export function showChatNotification(
  senderName: string,
  messagePreview: string,
  senderId: string,
  chatBasePath: string
): void {
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  const now = Date.now();
  const last = lastNotifMs[senderId] ?? 0;
  if (now - last < 3000) return;
  lastNotifMs[senderId] = now;

  const body =
    messagePreview.length > 60
      ? messagePreview.slice(0, 57) + "..."
      : messagePreview;

  const notif = new Notification(senderName, {
    body,
    tag: `chat-msg-${senderId}`,
    renotify: true,
    silent: false,
  });

  notif.onclick = () => {
    window.focus();
    window.location.href = `${chatBasePath}/${senderId}`;
    notif.close();
  };
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!("Notification" in window)) return "denied";
  return Notification.requestPermission();
}

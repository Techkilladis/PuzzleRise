import RNAlarmModule from "react-native-alarmageddon";

export async function scheduleAlarm(alarm: {
  id: string;
  name: string;
  hour: number;
  minute: number;
  ampm: "AM" | "PM";
  repeatDays?: number[];
}) {
  const { id, name, hour, minute, ampm } = alarm;
  const list: string[] = [];
  const text = `${hour}:${minute.toString().padStart(2, "0")} ${ampm}`;

  const next = getNextAlarmDate(alarm, new Date());
  
  const pad = (n: number) => n.toString().padStart(2, "0");
  const localISO = `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}T${pad(next.getHours())}:${pad(next.getMinutes())}:${pad(next.getSeconds())}`;
  
  await RNAlarmModule.scheduleAlarm({
    id,
    datetimeISO: localISO,
    title: name || "Alarm",
    body: `Time to wake up! (${text})`,
    snoozeEnabled: true,
    snoozeInterval: 10,
  });

  list.push(id);
  return list;
}

export async function cancelAlarm(alarm: { id?: string; notificationIds?: string[] }) {
  if (alarm.id) {
    await RNAlarmModule.cancelAlarm(alarm.id);
  }
  if (alarm.notificationIds) {
    for (const note of alarm.notificationIds) {
      await RNAlarmModule.cancelAlarm(note);
    }
  }
}

export async function scheduleSnooze(alarm: { id: string; name: string }, minutes: number) {
  // react-native-alarmageddon has built-in snooze, but if triggered manually:
  await RNAlarmModule.snoozeCurrentAlarm(alarm.id, minutes);
  return alarm.id;
}

export async function cancelSnooze(alarm: { id?: string; note?: string }) {
  // If the alarm is snoozed via RNAlarmModule, we can cancel it by cancelling the original ID.
  if (alarm.id) {
    await RNAlarmModule.cancelAlarm(alarm.id);
  }
}

export function getNextAlarmDate(
  alarm: {
    hour: number;
    minute: number;
    ampm: "AM" | "PM";
    repeatDays?: number[];
  },
  now: Date
): Date {
  const { hour, minute, ampm, repeatDays } = alarm;

  let val = hour;
  if (ampm === "PM" && hour < 12) val += 12;
  if (ampm === "AM" && hour === 12) val = 0;

  const target = new Date(now);
  target.setHours(val);
  target.setMinutes(minute);
  target.setSeconds(0);
  target.setMilliseconds(0);

  if (repeatDays && repeatDays.length > 0) {
    const w = now.getDay() + 1;
    let min = Infinity;
    let best = new Date(target);

    for (const day of repeatDays) {
      let diff = day - w;
      if (diff < 0) {
        diff += 7;
      }

      const potential = new Date(target);
      potential.setDate(target.getDate() + diff);

      if (diff === 0 && potential.getTime() <= now.getTime()) {
        potential.setDate(potential.getDate() + 7);
      }

      const offset = potential.getTime() - now.getTime();
      if (offset < min) {
        min = offset;
        best = potential;
      }
    }
    return best;
  } else {
    if (target.getTime() <= now.getTime()) {
      target.setDate(target.getDate() + 1);
    }
    return target;
  }
}

export function getRemainingTimeText(
  hour: number,
  minute: number,
  ampm: "AM" | "PM",
  repeatDays: number[]
): string {
  const now = new Date();
  const next = getNextAlarmDate({ hour, minute, ampm, repeatDays }, now);
  const diff = next.getTime() - now.getTime();
  return formatRemainingMs(diff);
}

function formatRemainingMs(ms: number): string {
  const total = Math.floor(ms / (1000 * 60));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;

  if (hours === 0) {
    return `Rings in ${minutes}m`;
  }
  return `Rings in ${hours}h ${minutes}m`;
}

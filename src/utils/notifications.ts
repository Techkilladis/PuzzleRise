import * as N from "expo-notifications";

export async function scheduleAlarm(alarm: {
  id: string;
  name: string;
  hour: number;
  minute: number;
  ampm: "AM" | "PM";
  repeatDays: number[];
  soundUri?: string;
  soundName?: string;
}) {
  const { id, name, hour, minute, ampm, repeatDays } = alarm;

  // Convert 12-hour to 24-hour
  let hour24 = hour;
  if (ampm === "PM" && hour < 12) hour24 += 12;
  if (ampm === "AM" && hour === 12) hour24 = 0;

  const timeString = `${hour}:${minute.toString().padStart(2, "0")} ${ampm}`;
  const notificationIds: string[] = [];

  if (!repeatDays || repeatDays.length === 0) {
    // One-time alarm
    const now = new Date();
    const triggerDate = new Date();
    triggerDate.setHours(hour24);
    triggerDate.setMinutes(minute);
    triggerDate.setSeconds(0);
    triggerDate.setMilliseconds(0);

    if (triggerDate.getTime() <= now.getTime()) {
      // If the time has already passed today, schedule for tomorrow
      triggerDate.setDate(triggerDate.getDate() + 1);
    }

    try {
      const noteId = await N.scheduleNotificationAsync({
        content: {
          title: name || "Alarm",
          body: `Time to wake up! (${timeString})`,
          data: { alarmId: id },
          sound: true,
        },
        trigger: {
          type: N.SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
          channelId: "alarm-channel-v2",
        } as any,
      });
      notificationIds.push(noteId);
    } catch (e) {
      console.warn("Failed to schedule one-time notification", e);
    }
  } else {
    // Repeating alarm - schedule weekly notifications for each day
    for (const day of repeatDays) {
      try {
        const noteId = await N.scheduleNotificationAsync({
          content: {
            title: name || "Alarm",
            body: `Time to wake up! (${timeString})`,
            data: { alarmId: id },
            sound: true,
          },
          trigger: {
            type: N.SchedulableTriggerInputTypes.WEEKLY,
            weekday: day, // 1 = Sunday, 2 = Monday, ..., 7 = Saturday
            hour: hour24,
            minute: minute,
            repeats: true,
            channelId: "alarm-channel-v2",
          } as any,
        });
        notificationIds.push(noteId);
      } catch (e) {
        console.warn(`Failed to schedule repeating notification for day ${day}`, e);
      }
    }
  }

  return notificationIds;
}

export async function cancelAlarm(alarm: { notificationIds?: string[] }) {
  if (alarm.notificationIds && alarm.notificationIds.length > 0) {
    for (const noteId of alarm.notificationIds) {
      try {
        await N.cancelScheduledNotificationAsync(noteId);
      } catch (e) {
        console.warn(`Failed to cancel notification ${noteId}`, e);
      }
    }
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

  // Convert 12-hour to 24-hour
  let hour24 = hour;
  if (ampm === "PM" && hour < 12) hour24 += 12;
  if (ampm === "AM" && hour === 12) hour24 = 0;

  const target = new Date(now);
  target.setHours(hour24);
  target.setMinutes(minute);
  target.setSeconds(0);
  target.setMilliseconds(0);

  if (repeatDays && repeatDays.length > 0) {
    const currentDayOfWeek = now.getDay() + 1; // 1=Sun, 2=Mon, ..., 7=Sat
    let minDiffMs = Infinity;
    let finalTarget = new Date(target);

    for (const day of repeatDays) {
      let dayDiff = day - currentDayOfWeek;
      if (dayDiff < 0) {
        dayDiff += 7;
      }

      const potentialTarget = new Date(target);
      potentialTarget.setDate(target.getDate() + dayDiff);

      // If it's today but the time has passed, schedule for next week
      if (dayDiff === 0 && potentialTarget.getTime() <= now.getTime()) {
        potentialTarget.setDate(potentialTarget.getDate() + 7);
      }

      const diff = potentialTarget.getTime() - now.getTime();
      if (diff < minDiffMs) {
        minDiffMs = diff;
        finalTarget = potentialTarget;
      }
    }
    return finalTarget;
  } else {
    // One-time alarm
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
  const nextTarget = getNextAlarmDate({ hour, minute, ampm, repeatDays }, now);
  const diff = nextTarget.getTime() - now.getTime();
  return formatRemainingMs(diff);
}

function formatRemainingMs(ms: number): string {
  const totalMinutes = Math.floor(ms / (1000 * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `Rings in ${minutes}m`;
  }
  return `Rings in ${hours}h ${minutes}m`;
}

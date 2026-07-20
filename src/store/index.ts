import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { scheduleAlarm, cancelAlarm, scheduleSnooze, cancelSnooze, getNextAlarmDate } from "../utils/notifications";
import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";

export const store = create(
  persist(
    (set: any, get: any) => ({
      alarms: [],
      screen: "home",
      active: null,
      editingId: null,
      muted: false,
      mute: (val: boolean) => set({ muted: val }),
      navigate: (dst: string) => set({ screen: dst }),
      setEditingId: (id: string | null) => set({ editingId: id }),
      add: async (item: any) => {
        const notes = await scheduleAlarm(item);
        const alarm = {
          ...item,
          notificationIds: notes,
          snoozes: 0,
          note: null,
        };
        set((state: any) => ({ alarms: [...state.alarms, alarm] }));
      },
      update: async (item: any) => {
        const list = get().alarms;
        const old = list.find((a: any) => a.id === item.id);
        if (old) {
          await cancelAlarm(old);
          await cancelSnooze(old);
        }
        const notes = await scheduleAlarm(item);
        const alarm = {
          ...item,
          notificationIds: notes,
          snoozes: 0,
          note: null,
        };
        set((state: any) => ({
          alarms: state.alarms.map((a: any) => (a.id === item.id ? alarm : a)),
        }));
      },
      toggle: async (id: string) => {
        const list = get().alarms;
        const alarm = list.find((a: any) => a.id === id);
        if (!alarm) return;

        if (alarm.on) {
          await cancelAlarm(alarm);
          await cancelSnooze(alarm);
          set((state: any) => ({
            alarms: state.alarms.map((a: any) =>
              a.id === id
                ? {
                    ...a,
                    on: false,
                    notificationIds: [],
                    snoozes: 0,
                    note: null,
                  }
                : a
            ),
          }));
        } else {
          const notes = await scheduleAlarm(alarm);
          set((state: any) => ({
            alarms: state.alarms.map((a: any) =>
              a.id === id
                ? {
                    ...a,
                    on: true,
                    notificationIds: notes,
                    snoozes: 0,
                    note: null,
                  }
                : a
            ),
          }));
        }
      },
      delete: async (id: string) => {
        const list = get().alarms;
        const alarm = list.find((a: any) => a.id === id);
        if (alarm) {
          await cancelAlarm(alarm);
          await cancelSnooze(alarm);
          if (alarm.soundUri && alarm.soundUri.startsWith(FileSystem.documentDirectory)) {
            await FileSystem.deleteAsync(alarm.soundUri, { idempotent: true });
          }
          if (alarm.picture && alarm.picture.startsWith(FileSystem.documentDirectory)) {
            await FileSystem.deleteAsync(alarm.picture, { idempotent: true });
          }
        }
        set((state: any) => ({
          alarms: state.alarms.filter((a: any) => a.id !== id),
        }));
      },
      trigger: (id: string) => set({ active: id, screen: "ring", muted: false }),
      snooze: async (id: string) => {
        const list = get().alarms;
        const alarm = list.find((a: any) => a.id === id);
        if (!alarm) return;

        const minutes = alarm.snoozeTime ?? 10;
        const note = await scheduleSnooze(alarm, minutes);

        set((state: any) => ({
          active: null,
          screen: "home",
          alarms: state.alarms.map((a: any) =>
            a.id === id
              ? {
                  ...a,
                  snoozes: (a.snoozes || 0) + 1,
                  note,
                }
              : a
          ),
        }));
      },
      dismiss: async () => {
        const id = get().active;
        const list = get().alarms;
        const alarm = list.find((a: any) => a.id === id);
        if (alarm) {
          await cancelSnooze(alarm);

          if (!alarm.repeatDays || alarm.repeatDays.length === 0) {
            await cancelAlarm(alarm);
            set((state: any) => ({
              active: null,
              screen: "home",
              alarms: state.alarms.map((a: any) =>
                a.id === id
                  ? {
                      ...a,
                      on: false,
                      notificationIds: [],
                      snoozes: 0,
                      note: null,
                    }
                  : a
              ),
            }));
          } else {
            const notes = await scheduleAlarm(alarm);
            set((state: any) => ({
              active: null,
              screen: "home",
              alarms: state.alarms.map((a: any) =>
                a.id === id
                  ? {
                      ...a,
                      notificationIds: notes,
                      snoozes: 0,
                      note: null,
                    }
                  : a
              ),
            }));
          }
        } else {
          set({ active: null, screen: "home" });
        }
      },
    }),
    {
      name: "alarm-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state: any) => ({ alarms: state.alarms }),
    }
  )
);

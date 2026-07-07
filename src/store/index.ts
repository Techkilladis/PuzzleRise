import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { scheduleAlarm, cancelAlarm } from "../utils/notifications";
import * as FileSystem from "expo-file-system/legacy";

export const store = create(
  persist(
    (set: any, get: any) => ({
      alarms: [],
      screen: "home",
      active: null,
      editingId: null,
      navigate: (dst: string) => set({ screen: dst }),
      setEditingId: (id: string | null) => set({ editingId: id }),
      add: async (item: any) => {
        // Schedule notification triggers
        const notificationIds = await scheduleAlarm(item);
        const alarmWithNotes = { ...item, notificationIds };
        set((state: any) => ({ alarms: [...state.alarms, alarmWithNotes] }));
      },
      update: async (item: any) => {
        // Cancel old notification triggers for this alarm
        const alarms = get().alarms;
        const oldAlarm = alarms.find((a: any) => a.id === item.id);
        if (oldAlarm) {
          await cancelAlarm(oldAlarm);
        }
        // Schedule new notification triggers
        const notificationIds = await scheduleAlarm(item);
        const updatedAlarm = { ...item, notificationIds };
        set((state: any) => ({
          alarms: state.alarms.map((a: any) => (a.id === item.id ? updatedAlarm : a)),
        }));
      },
      toggle: async (id: string) => {
        const alarms = get().alarms;
        const alarm = alarms.find((a: any) => a.id === id);
        if (!alarm) return;

        if (alarm.on) {
          // Toggle off: cancel scheduled alarms
          await cancelAlarm(alarm);
          set((state: any) => ({
            alarms: state.alarms.map((a: any) =>
              a.id === id ? { ...a, on: false, notificationIds: [] } : a
            ),
          }));
        } else {
          // Toggle on: schedule new alarms
          const notificationIds = await scheduleAlarm(alarm);
          set((state: any) => ({
            alarms: state.alarms.map((a: any) =>
              a.id === id ? { ...a, on: true, notificationIds } : a
            ),
          }));
        }
      },
      delete: async (id: string) => {
        const alarms = get().alarms;
        const alarm = alarms.find((a: any) => a.id === id);
        if (alarm) {
          await cancelAlarm(alarm);
          if (alarm.soundUri && alarm.soundUri.startsWith(FileSystem.documentDirectory)) {
            try {
              await FileSystem.deleteAsync(alarm.soundUri, { idempotent: true });
            } catch (e) {
              console.warn("Failed to delete alarm sound file", e);
            }
          }
        }
        set((state: any) => ({
          alarms: state.alarms.filter((a: any) => a.id !== id),
        }));
      },
      trigger: (id: string) => set({ active: id, screen: "ring" }),
      dismiss: async () => {
        const activeId = get().active;
        const alarms = get().alarms;
        const alarm = alarms.find((a: any) => a.id === activeId);
        if (alarm && (!alarm.repeatDays || alarm.repeatDays.length === 0)) {
          await cancelAlarm(alarm);
          set((state: any) => ({
            active: null,
            screen: "home",
            alarms: state.alarms.map((a: any) =>
              a.id === activeId ? { ...a, on: false, notificationIds: [] } : a
            ),
          }));
        } else {
          set({ active: null, screen: "home" });
        }
      },
    }),
    {
      name: "alarm-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state: any) => ({ alarms: state.alarms }), // Only persist alarms
    }
  )
);

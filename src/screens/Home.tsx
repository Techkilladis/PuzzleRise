import React, { useMemo } from "react";
import { View, Text, ScrollView, StyleSheet, Pressable } from "react-native";
import { store } from "../store";
import { Clock } from "../components/Clock";
import { Surface } from "../components/Surface";
import { Toggle } from "../components/Toggle";
import { getNextAlarmDate } from "../utils/notifications";

export function Home() {
  const {
    navigate: nav,
    alarms,
    toggle: toggleAlarm,
    delete: deleteAlarm,
    setEditingId,
  } = store() as any;

  const sortedAlarms = useMemo(() => {
    const now = new Date();
    return [...alarms].sort((a: any, b: any) => {
      if (a.on !== b.on) {
        return a.on ? -1 : 1;
      }
      const timeA = getNextAlarmDate(a, now).getTime();
      const timeB = getNextAlarmDate(b, now).getTime();
      return timeA - timeB;
    });
  }, [alarms]);

  const handleEdit = (id: string) => {
    setEditingId(id);
    nav("add");
  };

  const getRepeatLabel = (repeatDays: number[]) => {
    if (!repeatDays || repeatDays.length === 0) return "Once";
    if (repeatDays.length === 7) return "Everyday";
    const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return repeatDays.map((d) => DAYS_SHORT[d - 1]).join(", ");
  };

  const formatAlarmTime = (hour: number, minute: number, ampm: "AM" | "PM") => {
    return `${hour}:${minute.toString().padStart(2, "0")} ${ampm}`;
  };

  const getNextAlarmText = () => {
    const activeAlarms = alarms.filter((a: any) => a.on);
    if (activeAlarms.length === 0) return "No active alarms";

    let minDiffMs = Infinity;
    let nextAlarm = null;
    const now = new Date();

    for (const alarm of activeAlarms) {
      let hour24 = alarm.hour;
      if (alarm.ampm === "PM" && alarm.hour < 12) hour24 += 12;
      if (alarm.ampm === "AM" && alarm.hour === 12) hour24 = 0;

      let target = new Date();
      target.setHours(hour24);
      target.setMinutes(alarm.minute);
      target.setSeconds(0);
      target.setMilliseconds(0);

      if (alarm.repeatDays && alarm.repeatDays.length > 0) {
        const currentDayOfWeek = now.getDay() + 1;
        for (const day of alarm.repeatDays) {
          let dayDiff = day - currentDayOfWeek;
          if (dayDiff < 0) dayDiff += 7;

          const potentialTarget = new Date(target);
          potentialTarget.setDate(target.getDate() + dayDiff);

          if (dayDiff === 0 && potentialTarget.getTime() <= now.getTime()) {
            potentialTarget.setDate(potentialTarget.getDate() + 7);
          }

          const diff = potentialTarget.getTime() - now.getTime();
          if (diff < minDiffMs) {
            minDiffMs = diff;
            nextAlarm = alarm;
          }
        }
      } else {
        if (target.getTime() <= now.getTime()) {
          target.setDate(target.getDate() + 1);
        }
        const diff = target.getTime() - now.getTime();
        if (diff < minDiffMs) {
          minDiffMs = diff;
          nextAlarm = alarm;
        }
      }
    }

    if (!nextAlarm) return "No active alarms";

    const totalMinutes = Math.floor(minDiffMs / (1000 * 60));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    const nameText = nextAlarm.name ? ` "${nextAlarm.name}"` : "";
    if (hours === 0) {
      return `Next alarm${nameText} in ${minutes}m`;
    }
    return `Next alarm${nameText} in ${hours}h ${minutes}m`;
  };

  return (
    <View style={styles.base}>
      <Text style={styles.title}>ALARM</Text>
      
      {/* Clock Visualization */}
      <View style={styles.clockContainer}>
        <Clock />
      </View>

      {/* Next Alarm Status Banner */}
      <View style={styles.statusContainer}>
        <View style={styles.statusBox}>
          <Text style={styles.statusText}>{getNextAlarmText()}</Text>
        </View>
      </View>

      {/* Alarms List */}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {sortedAlarms.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No Alarms Configured</Text>
            <Text style={styles.emptySubtext}>Tap + to create a new alarm</Text>
          </View>
        ) : (
          sortedAlarms.map((item: any) => (
            <Surface key={item.id} style={styles.card}>
              <Pressable
                onPress={() => handleEdit(item.id)}
                style={styles.alarmInfo}
              >
                <Text style={styles.time}>
                  {formatAlarmTime(item.hour, item.minute, item.ampm)}
                </Text>
                <Text style={styles.name}>{item.name}</Text>
                <View style={styles.metadataRow}>
                  <Text style={styles.repeatLabel}>
                    {getRepeatLabel(item.repeatDays)}
                  </Text>
                  <Text style={styles.divider}>•</Text>
                  <Text style={styles.challengeLabel}>
                    {item.task === "math" ? "Math" : "Puzzle"}
                  </Text>
                </View>
              </Pressable>
              
              <View style={styles.cardActions}>
                <Toggle
                  on={item.on}
                  toggle={() => toggleAlarm(item.id)}
                />
                <Pressable
                  onPress={() => deleteAlarm(item.id)}
                  style={styles.deleteBtn}
                >
                  <Surface style={styles.deleteBox}>
                    <Text style={styles.deleteText}>×</Text>
                  </Surface>
                </Pressable>
              </View>
            </Surface>
          ))
        )}
      </ScrollView>

      {/* Floating Action Button */}
      <View style={styles.fabContainer}>
        <Pressable onPress={() => nav("add")}>
          <Surface style={styles.fab}>
            <Text style={styles.fabText}>+</Text>
          </Surface>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flex: 1,
    paddingTop: 50,
    backgroundColor: "#2E3239",
  },
  title: {
    color: "#FFF",
    fontSize: 24,
    textAlign: "center",
    fontWeight: "bold",
    letterSpacing: 4,
  },
  clockContainer: {
    alignItems: "center",
    marginVertical: 15,
  },
  statusContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  statusBox: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: "#1E2125",
    borderWidth: 1,
    borderColor: "#3E434D",
  },
  statusText: {
    color: "#FF4D4D",
    fontSize: 13,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  list: {
    flex: 1,
    paddingHorizontal: 20,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
  },
  emptyText: {
    color: "#888",
    fontSize: 18,
    fontWeight: "bold",
  },
  emptySubtext: {
    color: "#555",
    fontSize: 14,
    marginTop: 5,
  },
  card: {
    padding: 18,
    marginBottom: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 20,
  },
  alarmInfo: {
    flex: 1,
  },
  time: {
    color: "#FFF",
    fontSize: 28,
    fontWeight: "bold",
  },
  name: {
    color: "#FF4D4D",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 2,
  },
  metadataRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
  },
  repeatLabel: {
    color: "#888",
    fontSize: 11,
    fontWeight: "bold",
  },
  divider: {
    color: "#555",
    fontSize: 11,
    marginHorizontal: 6,
  },
  challengeLabel: {
    color: "#aaa",
    fontSize: 11,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  deleteBtn: {
    marginLeft: 15,
  },
  deleteBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteText: {
    color: "#FF4D4D",
    fontSize: 20,
    fontWeight: "bold",
    lineHeight: 20,
    textAlign: "center",
  },
  fabContainer: {
    position: "absolute",
    bottom: 30,
    alignSelf: "center",
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  fabText: {
    color: "#FF4D4D",
    fontSize: 32,
    fontWeight: "bold",
    lineHeight: 32,
  },
});

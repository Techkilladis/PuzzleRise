import React, { useMemo, useEffect } from "react";
import { View, Text, ScrollView, StyleSheet, Pressable, Platform } from "react-native";
import { store } from "../store";
import { Clock } from "../components/Clock";
import { Surface } from "../components/Surface";
import { Toggle } from "../components/Toggle";
import { getNextAlarmDate as date } from "../utils/notifications";
import RNAlarmModule from "react-native-alarmageddon";

export function Home() {
  const {
    navigate: nav,
    alarms,
    toggle,
    delete: remove,
    setEditingId: edit,
  } = store() as any;

  useEffect(() => {
    async function check() {
      if (Platform.OS === "android") {
        await RNAlarmModule.ensurePermissions();
      }
    }
    check();
  }, []);

  const sorted = useMemo(() => {
    const now = new Date();
    return [...alarms].sort((a: any, b: any) => {
      if (a.on !== b.on) {
        return a.on ? -1 : 1;
      }
      const da = date(a, now).getTime();
      const db = date(b, now).getTime();
      return da - db;
    });
  }, [alarms]);

  const press = (id: string) => {
    edit(id);
    nav("add");
  };

  const label = (days: number[]) => {
    if (!days || days.length === 0) return "Once";
    if (days.length === 7) return "Everyday";
    const list = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return days.map((d) => list[d - 1]).join(", ");
  };

  const format = (h: number, m: number, ap: "AM" | "PM") => {
    return `${h}:${m.toString().padStart(2, "0")} ${ap}`;
  };

  const status = () => {
    const active = alarms.filter((a: any) => a.on);
    if (active.length === 0) return "No active alarms";

    let min = Infinity;
    let next = null;
    const now = new Date();

    for (const a of active) {
      let val = a.hour;
      if (a.ampm === "PM" && a.hour < 12) val += 12;
      if (a.ampm === "AM" && a.hour === 12) val = 0;

      let target = new Date();
      target.setHours(val);
      target.setMinutes(a.minute);
      target.setSeconds(0);
      target.setMilliseconds(0);

      if (a.repeatDays && a.repeatDays.length > 0) {
        const w = now.getDay() + 1;
        for (const d of a.repeatDays) {
          let diff = d - w;
          if (diff < 0) diff += 7;

          const temp = new Date(target);
          temp.setDate(target.getDate() + diff);

          if (diff === 0 && temp.getTime() <= now.getTime()) {
            temp.setDate(temp.getDate() + 7);
          }

          const offset = temp.getTime() - now.getTime();
          if (offset < min) {
            min = offset;
            next = a;
          }
        }
      } else {
        if (target.getTime() <= now.getTime()) {
          target.setDate(target.getDate() + 1);
        }
        const offset = target.getTime() - now.getTime();
        if (offset < min) {
          min = offset;
          next = a;
        }
      }
    }

    if (!next) return "No active alarms";

    const total = Math.floor(min / (1000 * 60));
    const hours = Math.floor(total / 60);
    const minutes = total % 60;

    const name = next.name ? ` "${next.name}"` : "";
    if (hours === 0) {
      return `Next alarm${name} in ${minutes}m`;
    }
    return `Next alarm${name} in ${hours}h ${minutes}m`;
  };

  return (
    <View style={styles.base}>
      <Text style={styles.title}>ALARM</Text>
      
      <View style={styles.clockContainer}>
        <Clock />
      </View>

      <View style={styles.statusContainer}>
        <Surface style={styles.statusBox}>
          <Text style={styles.statusText}>{status()}</Text>
        </Surface>
      </View>



      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {sorted.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No Alarms Configured</Text>
            <Text style={styles.emptySubtext}>Tap + to create a new alarm</Text>
          </View>
        ) : (
          sorted.map((item: any) => (
            <Surface key={item.id} style={styles.card}>
              <Pressable
                onPress={() => press(item.id)}
                style={styles.alarmInfo}
              >
                <Text style={styles.time}>
                  {format(item.hour, item.minute, item.ampm)}
                </Text>
                <Text style={styles.name}>{item.name}</Text>
                <View style={styles.metadataRow}>
                  <Text style={styles.repeatLabel}>
                    {label(item.repeatDays)}
                  </Text>
                  <Text style={styles.divider}>•</Text>
                  <Text style={styles.challengeLabel}>
                    {item.task === "math" ? "🧮 Math" : item.task === "jigsaw" ? "🧩 Jigsaw" : item.task === "barcode" ? "📷 Barcode" : "🧩 Slide Lock"}
                  </Text>
                </View>
              </Pressable>
              
              <View style={styles.cardActions}>
                <Toggle
                  on={item.on}
                  toggle={() => toggle(item.id)}
                />
                <Pressable
                  onPress={() => remove(item.id)}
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
    paddingHorizontal: 20,
  },
  statusBox: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 14,
    borderColor: "#FF4D4D",
    borderWidth: 1,
  },
  statusText: {
    color: "#FF4D4D",
    fontSize: 14,
    fontWeight: "bold",
    letterSpacing: 0.5,
    textAlign: "center",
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
    borderColor: "#FF4D4D",
    borderWidth: 1,
  },
  fabText: {
    color: "#FF4D4D",
    fontSize: 32,
    fontWeight: "bold",
    lineHeight: 32,
  },
  warningCard: {
    margin: 20,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#FF4D4D",
  },
  warningTitle: {
    color: "#FF4D4D",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 6,
  },
  warningText: {
    color: "#AAA",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  warningButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  warningBtn: {
    flex: 1,
    minWidth: 120,
  },
  warningBtnBox: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  warningBtnText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "bold",
    textAlign: "center",
  },
});

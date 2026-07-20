import React, { useEffect, useState } from "react";
import { View, StyleSheet } from "react-native";
import { Recess } from "./Recess";

export function Clock() {
  const [time, set] = useState(new Date());

  useEffect(() => {
    set(new Date());
    const timer = setInterval(() => {
      set(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const sec = time.getSeconds() * 6;
  const min = time.getMinutes() * 6 + time.getSeconds() * 0.1;
  const hour = (time.getHours() % 12) * 30 + time.getMinutes() * 0.5;

  const ticks = Array.from({ length: 12 }).map((_, idx) => {
    const rot = idx * 30;
    return (
      <View
        key={idx}
        style={[
          styles.tick,
          { transform: [{ rotate: `${rot}deg` }] },
        ]}
      >
        <View style={idx % 3 === 0 ? styles.major : styles.minor} />
      </View>
    );
  });

  return (
    <Recess style={styles.clock}>
      {ticks}
      <View
        style={[
          styles.hand,
          styles.hr,
          { transform: [{ rotate: `${hour}deg` }] },
        ]}
      >
        <View style={styles.hLine} />
      </View>

      <View
        style={[
          styles.hand,
          styles.mn,
          { transform: [{ rotate: `${min}deg` }] },
        ]}
      >
        <View style={styles.mLine} />
      </View>

      <View
        style={[
          styles.hand,
          styles.sc,
          { transform: [{ rotate: `${sec}deg` }] },
        ]}
      >
        <View style={styles.sLine} />
      </View>

      <View style={styles.dot} />
    </Recess>
  );
}

const styles = StyleSheet.create({
  clock: {
    width: 250,
    height: 250,
    borderRadius: 125,
    position: "relative",
  },
  tick: {
    position: "absolute",
    left: 125,
    top: 125,
    width: 2,
    height: 250,
    marginLeft: -1,
    marginTop: -125,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  major: {
    width: 3,
    height: 12,
    backgroundColor: "#FF4D4D",
    borderRadius: 1.5,
  },
  minor: {
    width: 1.5,
    height: 6,
    backgroundColor: "#555",
    borderRadius: 0.75,
  },
  hand: {
    position: "absolute",
    left: 125,
    top: 125,
    justifyContent: "flex-start",
  },
  hr: {
    width: 6,
    height: 120,
    marginLeft: -3,
    marginTop: -60,
  },
  mn: {
    width: 4,
    height: 180,
    marginLeft: -2,
    marginTop: -90,
  },
  sc: {
    width: 2,
    height: 200,
    marginLeft: -1,
    marginTop: -100,
  },
  hLine: {
    width: "100%",
    height: 60,
    backgroundColor: "#ccc",
    borderRadius: 3,
  },
  mLine: {
    width: "100%",
    height: 90,
    backgroundColor: "#aaa",
    borderRadius: 2,
  },
  sLine: {
    width: "100%",
    height: 100,
    backgroundColor: "#FF4D4D",
    borderRadius: 1,
  },
  dot: {
    position: "absolute",
    left: 125,
    top: 125,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#FF4D4D",
    marginLeft: -6,
    marginTop: -6,
  },
});

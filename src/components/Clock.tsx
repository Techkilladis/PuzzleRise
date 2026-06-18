import React, { useEffect, useState } from "react";
import { View, StyleSheet } from "react-native";
import { Recess } from "./Recess";

export function Clock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    // Update immediately on mount
    setTime(new Date());
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const secDeg = time.getSeconds() * 6;
  const minDeg = time.getMinutes() * 6 + time.getSeconds() * 0.1;
  const hrDeg = (time.getHours() % 12) * 30 + time.getMinutes() * 0.5;

  return (
    <Recess style={styles.clock}>
      {/* Hour hand container: centered, size 6x120, hand height 60 */}
      <View
        style={[
          styles.handContainer,
          styles.hrContainer,
          { transform: [{ rotate: `${hrDeg}deg` }] },
        ]}
      >
        <View style={styles.hrHand} />
      </View>

      {/* Minute hand container: centered, size 4x180, hand height 90 */}
      <View
        style={[
          styles.handContainer,
          styles.minContainer,
          { transform: [{ rotate: `${minDeg}deg` }] },
        ]}
      >
        <View style={styles.minHand} />
      </View>

      {/* Second hand container: centered, size 2x200, hand height 100 */}
      <View
        style={[
          styles.handContainer,
          styles.secContainer,
          { transform: [{ rotate: `${secDeg}deg` }] },
        ]}
      >
        <View style={styles.secHand} />
      </View>

      {/* Center dot */}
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
  handContainer: {
    position: "absolute",
    left: 125,
    top: 125,
    justifyContent: "flex-start",
  },
  hrContainer: {
    width: 6,
    height: 120,
    marginLeft: -3,
    marginTop: -60,
  },
  minContainer: {
    width: 4,
    height: 180,
    marginLeft: -2,
    marginTop: -90,
  },
  secContainer: {
    width: 2,
    height: 200,
    marginLeft: -1,
    marginTop: -100,
  },
  hrHand: {
    width: "100%",
    height: 60,
    backgroundColor: "#ccc",
    borderRadius: 3,
  },
  minHand: {
    width: "100%",
    height: 90,
    backgroundColor: "#aaa",
    borderRadius: 2,
  },
  secHand: {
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


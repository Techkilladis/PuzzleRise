import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { GestureDetector, Gesture } from "react-native-gesture-handler";
import { Recess } from "./Recess";
import { Surface } from "./Surface";

interface ClockPickerProps {
  hour: number;
  minute: number;
  ampm: "AM" | "PM";
  onChange: (hour: number, minute: number, ampm: "AM" | "PM") => void;
  mode: "hours" | "minutes";
  setMode: (mode: "hours" | "minutes") => void;
}

export function ClockPicker({
  hour,
  minute,
  ampm,
  onChange,
  mode,
  setMode,
}: ClockPickerProps) {
  // Dimension parameters
  const clockSize = 220;
  const center = clockSize / 2;
  const radius = 80;

  const handleTouch = (x: number, y: number) => {
    const dx = x - center;
    const dy = y - center;
    let angle = Math.atan2(dy, dx) * (180 / Math.PI);
    let degrees = angle + 90;
    if (degrees < 0) degrees += 360;

    if (mode === "hours") {
      let selectedHour = Math.round(degrees / 30);
      if (selectedHour === 0) selectedHour = 12;
      onChange(selectedHour, minute, ampm);
    } else {
      let selectedMinute = Math.round(degrees / 6) % 60;
      onChange(hour, selectedMinute, ampm);
    }
  };

  const panGesture = Gesture.Pan()
    .runOnJS(true)
    .onStart((e) => handleTouch(e.x, e.y))
    .onUpdate((e) => handleTouch(e.x, e.y))
    .onEnd(() => {
      if (mode === "hours") {
        // Automatically switch to minutes selection after setting the hour
        setTimeout(() => setMode("minutes"), 300);
      }
    });

  const tapGesture = Gesture.Tap()
    .runOnJS(true)
    .onStart((e) => handleTouch(e.x, e.y))
    .onEnd(() => {
      if (mode === "hours") {
        setTimeout(() => setMode("minutes"), 300);
      }
    });

  const gesture = Gesture.Simultaneous(panGesture, tapGesture);

  // Hand rotation angle calculations
  const handAngle = mode === "hours" ? (hour % 12) * 30 : minute * 6;

  // Render numbers on clock face
  const numbers = [];
  if (mode === "hours") {
    for (let i = 1; i <= 12; i++) {
      const angleRad = (i * 30 - 90) * (Math.PI / 180);
      const tx = center + radius * Math.cos(angleRad);
      const ty = center + radius * Math.sin(angleRad);
      const isSelected = i === hour;
      numbers.push(
        <Text
          key={i}
          style={[
            styles.number,
            { left: tx - 14, top: ty - 14 },
            isSelected && styles.selectedNumber,
          ]}
        >
          {i}
        </Text>
      );
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const value = i * 5;
      const angleRad = (i * 30 - 90) * (Math.PI / 180);
      const tx = center + radius * Math.cos(angleRad);
      const ty = center + radius * Math.sin(angleRad);
      const isSelected = Math.round(minute / 5) * 5 === value;
      numbers.push(
        <Text
          key={value}
          style={[
            styles.number,
            { left: tx - 14, top: ty - 14 },
            isSelected && styles.selectedNumber,
          ]}
        >
          {value.toString().padStart(2, "0")}
        </Text>
      );
    }
  }

  return (
    <View style={styles.container}>
      {/* Time Display Header */}
      <View style={styles.header}>
        <View style={styles.timeReadout}>
          <Pressable onPress={() => setMode("hours")}>
            <Text
              style={[
                styles.timeText,
                mode === "hours" ? styles.activeTime : styles.inactiveTime,
              ]}
            >
              {hour.toString().padStart(2, "0")}
            </Text>
          </Pressable>
          <Text style={[styles.timeText, styles.inactiveTime]}>:</Text>
          <Pressable onPress={() => setMode("minutes")}>
            <Text
              style={[
                styles.timeText,
                mode === "minutes" ? styles.activeTime : styles.inactiveTime,
              ]}
            >
              {minute.toString().padStart(2, "0")}
            </Text>
          </Pressable>
        </View>

        {/* AM/PM Neumorphic Selector */}
        <View style={styles.ampmToggle}>
          <Pressable onPress={() => onChange(hour, minute, "AM")}>
            {ampm === "AM" ? (
              <Recess style={styles.ampmBtnActive}>
                <Text style={styles.ampmTextActive}>AM</Text>
              </Recess>
            ) : (
              <Surface style={styles.ampmBtn}>
                <Text style={styles.ampmText}>AM</Text>
              </Surface>
            )}
          </Pressable>
          <View style={{ width: 10 }} />
          <Pressable onPress={() => onChange(hour, minute, "PM")}>
            {ampm === "PM" ? (
              <Recess style={styles.ampmBtnActive}>
                <Text style={styles.ampmTextActive}>PM</Text>
              </Recess>
            ) : (
              <Surface style={styles.ampmBtn}>
                <Text style={styles.ampmText}>PM</Text>
              </Surface>
            )}
          </Pressable>
        </View>
      </View>

      {/* Interactive Clock Face */}
      <GestureDetector gesture={gesture}>
        <View style={styles.clockOuter}>
          <Recess style={styles.clockInner}>
            {numbers}
            
            {/* Hand container that is centered and has a height equal to the diameter (140px) */}
            <View
              style={[
                styles.handContainer,
                { transform: [{ rotate: `${handAngle}deg` }] },
              ]}
            >
              {/* The actual hand occupies the top half of this container */}
              <View style={styles.hand} />
            </View>
            
            {/* Center Pin */}
            <View style={styles.centerPin} />
          </Recess>
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    marginVertical: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  timeReadout: {
    flexDirection: "row",
    alignItems: "center",
  },
  timeText: {
    fontSize: 42,
    fontWeight: "bold",
  },
  activeTime: {
    color: "#FF4D4D",
  },
  inactiveTime: {
    color: "#888",
  },
  ampmToggle: {
    flexDirection: "row",
  },
  ampmBtn: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 12,
  },
  ampmBtnActive: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 12,
    backgroundColor: "#2E3239",
  },
  ampmText: {
    color: "#888",
    fontSize: 14,
    fontWeight: "bold",
  },
  ampmTextActive: {
    color: "#FF4D4D",
    fontSize: 14,
    fontWeight: "bold",
  },
  clockOuter: {
    width: 220,
    height: 220,
    borderRadius: 110,
    justifyContent: "center",
    alignItems: "center",
  },
  clockInner: {
    width: 220,
    height: 220,
    borderRadius: 110,
    position: "relative",
  },
  number: {
    position: "absolute",
    color: "#888",
    fontSize: 16,
    width: 28,
    height: 28,
    textAlign: "center",
    lineHeight: 28,
  },
  selectedNumber: {
    color: "#FF4D4D",
    fontWeight: "bold",
    fontSize: 18,
  },
  handContainer: {
    position: "absolute",
    left: 110,
    top: 110,
    width: 2,
    height: 140,
    marginLeft: -1,
    marginTop: -70,
    justifyContent: "flex-start",
  },
  hand: {
    width: "100%",
    height: 70,
    backgroundColor: "#FF4D4D",
    borderRadius: 1,
  },
  centerPin: {
    position: "absolute",
    left: 110,
    top: 110,
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: -6,
    marginTop: -6,
    backgroundColor: "#FF4D4D",
  },
});

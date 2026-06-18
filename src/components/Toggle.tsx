import React, { useEffect } from "react";
import { Pressable, StyleSheet } from "react-native";
import { Recess } from "./Recess";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";

export function Toggle({ on, toggle }: any) {
  const pos = useSharedValue(on ? 25 : 0);

  useEffect(() => {
    pos.value = withTiming(on ? 25 : 0);
  }, [on]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: pos.value }],
  }));

  return (
    <Pressable onPress={toggle}>
      <Recess style={styles.track}>
        <Animated.View
          style={[styles.thumb, style, on ? styles.active : styles.idle]}
        />
      </Recess>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 60,
    height: 35,
    borderRadius: 17.5,
    justifyContent: "center",
    padding: 5,
  },
  thumb: {
    width: 25,
    height: 25,
    borderRadius: 12.5,
  },
  active: {
    backgroundColor: "#FF4D4D",
  },
  idle: {
    backgroundColor: "#555",
  },
});

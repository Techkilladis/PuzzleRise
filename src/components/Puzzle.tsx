import React from "react";
import { View, StyleSheet, Text } from "react-native";
import { store } from "../store";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from "react-native-reanimated";
import { GestureDetector, Gesture } from "react-native-gesture-handler";
import { Button } from "./Button";

interface PuzzleProps {
  onSuccess?: () => void;
  isPreview?: boolean;
  onClosePreview?: () => void;
}

export function Puzzle({ onSuccess, isPreview, onClosePreview }: PuzzleProps) {
  const dismiss = store((s: any) => s.dismiss);
  const posx = useSharedValue(0);
  const posy = useSharedValue(0);

  const handleComplete = () => {
    if (onSuccess) {
      onSuccess();
    } else {
      dismiss();
    }
  };

  const drag = Gesture.Pan()
    .onChange((evt) => {
      posx.value += evt.changeX;
      posy.value += evt.changeY;
    })
    .onEnd(() => {
      // Complete when the block is dragged up into the target region
      if (posy.value < -200) {
        runOnJS(handleComplete)();
      } else {
        posx.value = withSpring(0);
        posy.value = withSpring(0);
      }
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: posx.value }, { translateY: posy.value }],
  }));

  return (
    <View style={styles.base}>
      {isPreview && <Text style={styles.previewTag}>PREVIEW MODE</Text>}
      <Text style={styles.title}>Drag the block to the target</Text>
      
      <View style={styles.target} />
      
      <GestureDetector gesture={drag}>
        <Animated.View style={[styles.box, style]} />
      </GestureDetector>

      {isPreview && onClosePreview && (
        <View style={styles.closeBtn}>
          <Button label="Close Preview" press={onClosePreview} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 100,
    backgroundColor: "#2E3239",
  },
  previewTag: {
    position: "absolute",
    top: 60,
    color: "#FF4D4D",
    fontSize: 14,
    fontWeight: "bold",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  title: {
    color: "#FFF",
    fontSize: 20,
    position: "absolute",
    top: 100,
    fontWeight: "bold",
  },
  target: {
    width: 100,
    height: 100,
    borderWidth: 2,
    borderColor: "#FF4D4D",
    position: "absolute",
    top: 180,
    borderStyle: "dashed",
    borderRadius: 15,
  },
  box: {
    width: 80,
    height: 80,
    backgroundColor: "#FF4D4D",
    borderRadius: 15,
    marginBottom: 40,
  },
  closeBtn: {
    width: 200,
    marginTop: 20,
  },
});

import React, { useState, useEffect } from "react";
import { View, StyleSheet, Text, Pressable, Image, Modal } from "react-native";
import { store } from "../store";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from "react-native-reanimated";
import { GestureDetector, Gesture } from "react-native-gesture-handler";
import { Surface } from "./Surface";
import { Recess } from "./Recess";

interface JigsawProps {
  success?: () => void;
  preview?: boolean;
  close?: () => void;
  pieces?: number;
  uri?: string;
}

interface TileProps {
  item: { id: number; correct: number; slot: number | null; trayIdx: number };
  index: number;
  size: number;
  cell: number;
  uri: any;
  drag: number | null;
  active: (idx: number | null) => void;
  drop: (from: number, cx: number, cy: number) => void;
  reset: number;
}

const shuffle = (arr: any[]) => {
  const res = [...arr];
  for (let i = res.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [res[i], res[j]] = [res[j], res[i]];
  }
  return res;
};

const solved = (arr: any[]) => arr.every((x) => x.slot === x.correct);

function Tile({
  item,
  index,
  size,
  cell,
  uri,
  drag,
  active,
  drop,
  reset,
}: TileProps) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const sx = useSharedValue(0);
  const sy = useSharedValue(0);

  const bl = 30;
  const bt = 20;
  const tt = 280;

  const ix = bl + (item.trayIdx % size) * cell;
  const iy = tt + Math.floor(item.trayIdx / size) * cell;

  const ox = item.correct % size;
  const oy = Math.floor(item.correct / size);

  useEffect(() => {
    if (item.slot !== null) {
      const gx = bl + (item.slot % size) * cell;
      const gy = bt + Math.floor(item.slot / size) * cell;
      x.value = withSpring(gx - ix);
      y.value = withSpring(gy - iy);
    } else {
      x.value = withSpring(0);
      y.value = withSpring(0);
    }
  }, [item.slot, reset]);

  const gesture = Gesture.Pan()
    .onStart(() => {
      runOnJS(active)(index);
      sx.value = x.value;
      sy.value = y.value;
    })
    .onChange((evt) => {
      x.value = sx.value + evt.translationX;
      y.value = sy.value + evt.translationY;
    })
    .onEnd(() => {
      const cx = ix + x.value + cell / 2;
      const cy = iy + y.value + cell / 2;
      runOnJS(drop)(index, cx, cy);
      runOnJS(active)(null);
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }],
    zIndex: drag === index ? 999 : 1,
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[
          styles.tile,
          {
            left: ix,
            top: iy,
            width: cell,
            height: cell,
          },
          style,
        ]}
      >
        <Image
          source={uri}
          style={{
            position: "absolute",
            width: 240,
            height: 240,
            left: -ox * cell,
            top: -oy * cell,
          }}
        />
      </Animated.View>
    </GestureDetector>
  );
}

export function Jigsaw({
  success,
  preview,
  close,
  pieces = 9,
  uri,
}: JigsawProps) {
  const dismiss = store((s: any) => s.dismiss);
  const [board, save] = useState<any[]>([]);
  const [time, tick] = useState(60);
  const [drag, active] = useState<number | null>(null);
  const [reset, update] = useState(0);
  const [show, toggle] = useState(false);

  const size = Math.round(Math.sqrt(pieces));
  const cell = 240 / size;

  const bl = 30;
  const bt = 20;
  const tt = 280;

  const start = () => {
    const indices = Array.from({ length: pieces }, (_, i) => i);
    let shuffled = shuffle(indices);
    const list = Array.from({ length: pieces }, (_, i) => ({
      id: i,
      correct: i,
      slot: null,
      trayIdx: shuffled[i],
    }));
    save(list);
    tick(60);
    update((prev) => prev + 1);
  };

  useEffect(() => {
    start();
  }, [pieces]);

  useEffect(() => {
    const timer = setInterval(() => {
      tick((prev) => {
        if (prev <= 1) {
          start();
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [pieces]);

  const drop = (from: number, cx: number, cy: number) => {
    tick(60);
    const next = [...board];

    let target = null;
    let min = 40;
    for (let i = 0; i < pieces; i++) {
      const gx = bl + (i % size) * cell + cell / 2;
      const gy = bt + Math.floor(i / size) * cell + cell / 2;
      const dx = cx - gx;
      const dy = cy - gy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < min) {
        min = dist;
        target = i;
      }
    }

    const occupied = target !== null && next.some(p => p.slot === target && p.id !== next[from].id);

    if (target !== null && !occupied) {
      next[from] = { ...next[from], slot: target };
    } else {
      next[from] = { ...next[from], slot: null };
    }

    save(next);
    update((prev) => prev + 1);

    if (solved(next)) {
      setTimeout(() => {
        if (success) {
          success();
        } else {
          dismiss();
        }
      }, 500);
    }
  };

  const format = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  let img = require("../../assets/jigsaw_default_1.png");
  if (uri === "default_2") {
    img = require("../../assets/jigsaw_default_2.png");
  } else if (uri === "default_3") {
    img = require("../../assets/jigsaw_default_3.png");
  } else if (uri && uri !== "default_1") {
    img = { uri };
  }

  return (
    <View style={styles.base}>
      {preview && <Text style={styles.tag}>PREVIEW MODE</Text>}
      <View style={styles.bar}>
        <View style={styles.pill}>
          <Text style={styles.text}>Jigsaw Puzzle</Text>
        </View>
        <View style={[styles.timer, time < 15 && styles.urgent]}>
          <Text style={[styles.time, time < 15 && styles.red]}>
            🕒 {format(time)}
          </Text>
        </View>
      </View>
      <Text style={styles.help}>Drag and swap pieces to restore the image</Text>

      <View style={styles.container}>
        <Recess style={[styles.board, { left: bl, top: bt, width: 240, height: 240 }]}>
          {Array.from({ length: pieces }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.slot,
                {
                  left: (i % size) * cell,
                  top: Math.floor(i / size) * cell,
                  width: cell,
                  height: cell,
                },
              ]}
            />
          ))}
        </Recess>

        <Recess style={[styles.tray, { left: bl, top: tt, width: 240, height: 240 }]}>
          {Array.from({ length: pieces }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.traySlot,
                {
                  left: (i % size) * cell,
                  top: Math.floor(i / size) * cell,
                  width: cell,
                  height: cell,
                },
              ]}
            />
          ))}
        </Recess>

        {board.map((item, index) => (
          <Tile
            key={item.id}
            item={item}
            index={index}
            size={size}
            cell={cell}
            uri={img}
            drag={drag}
            active={active}
            drop={drop}
            reset={reset}
          />
        ))}
      </View>

      <Pressable onPress={() => toggle(!show)} style={styles.showBtn}>
        <Surface style={styles.showBox}>
          <Text style={styles.showText}>
            {show ? "Hide Real Image" : "Show Real Image"}
          </Text>
        </Surface>
      </Pressable>

      <Modal
        visible={show}
        transparent={true}
        animationType="fade"
        onRequestClose={() => toggle(false)}
      >
        <View style={styles.modalOverlay}>
          <Surface style={styles.modalContent}>
            <Text style={styles.modalTitle}>Reference Image</Text>
            <View style={styles.modalImageContainer}>
              <Image source={img} style={styles.modalImage} />
              <View style={styles.gridOverlay}>
                {Array.from({ length: size - 1 }).map((_, idx) => {
                  const pos = `${((idx + 1) / size) * 100}%`;
                  return (
                    <React.Fragment key={idx}>
                      <View style={[styles.gridLineV, { left: pos as any }]} />
                      <View style={[styles.gridLineH, { top: pos as any }]} />
                    </React.Fragment>
                  );
                })}
              </View>
            </View>
            <Pressable onPress={() => toggle(false)} style={styles.modalCloseBtn}>
              <Surface style={styles.modalCloseBox}>
                <Text style={styles.modalCloseText}>Close</Text>
              </Surface>
            </Pressable>
          </Surface>
        </View>
      </Modal>

      {preview && close && (
        <View style={styles.close}>
          <Pressable onPress={close}>
            <Surface style={styles.btn}>
              <Text style={styles.label}>Close Preview</Text>
            </Surface>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#2E3239",
  },
  tag: {
    color: "#FF5C5C",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 2,
    marginBottom: 10,
    textTransform: "uppercase",
  },
  bar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    width: 300,
  },
  pill: {
    backgroundColor: "#1E2125",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#3E434D",
  },
  text: {
    color: "#AAA",
    fontSize: 12,
    fontWeight: "bold",
  },
  timer: {
    backgroundColor: "#1E2125",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#3E434D",
  },
  urgent: {
    borderColor: "#FF5C5C",
    backgroundColor: "#3A2125",
  },
  time: {
    color: "#888",
    fontSize: 12,
    fontWeight: "bold",
  },
  red: {
    color: "#FF5C5C",
  },
  help: {
    color: "#DDD",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 20,
    textAlign: "center",
  },
  container: {
    width: 300,
    height: 540,
    position: "relative",
  },
  board: {
    position: "absolute",
    borderRadius: 20,
    backgroundColor: "#2E3239",
    overflow: "hidden",
  },
  tray: {
    position: "absolute",
    borderRadius: 20,
    backgroundColor: "#2E3239",
    overflow: "hidden",
  },
  slot: {
    position: "absolute",
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: "#4E5461",
    backgroundColor: "#25282F",
  },
  traySlot: {
    position: "absolute",
    borderStyle: "solid",
    borderWidth: 1,
    borderColor: "#3E434D",
    backgroundColor: "#1D2024",
  },
  tile: {
    position: "absolute",
    overflow: "hidden",
    borderRadius: 8,
  },
  close: {
    marginTop: 20,
    width: 200,
  },
  btn: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    color: "#888",
    fontSize: 14,
    fontWeight: "bold",
  },
  showBtn: {
    marginTop: 15,
    width: 200,
  },
  showBox: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  showText: {
    color: "#FF4D4D",
    fontSize: 14,
    fontWeight: "bold",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: 280,
    padding: 20,
    borderRadius: 24,
    alignItems: "center",
  },
  modalTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
  },
  modalImageContainer: {
    width: 240,
    height: 240,
    borderRadius: 16,
    overflow: "hidden",
    position: "relative",
    borderWidth: 1,
    borderColor: "#3E434D",
  },
  modalImage: {
    width: 240,
    height: 240,
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  gridLineV: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: "rgba(255, 255, 255, 0.6)",
  },
  gridLineH: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: "rgba(255, 255, 255, 0.6)",
  },
  modalCloseBtn: {
    marginTop: 20,
    width: 150,
  },
  modalCloseBox: {
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  modalCloseText: {
    color: "#FF4D4D",
    fontSize: 14,
    fontWeight: "bold",
  },
});

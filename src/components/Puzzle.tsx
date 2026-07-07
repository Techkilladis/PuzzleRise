import React, { useState, useEffect } from "react";
import { View, StyleSheet, Text, Dimensions, Pressable } from "react-native";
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

const COLORS = [
  "#FF5C5C", // Red
  "#3498DB", // Blue
  "#2ECC71", // Green
  "#F1C40F", // Yellow
  "#9B59B6", // Purple
  "#E67E22", // Orange
  "#1ABC9C", // Turquoise
  "#E84393", // Pink
  "#00CEC9", // Teal
  "#6C5CE7", // Indigo
];

interface PuzzleProps {
  onSuccess?: () => void;
  isPreview?: boolean;
  onClosePreview?: () => void;
  puzzleBoxCount?: number;
}

interface DraggableBoxProps {
  box: {
    id: number;
    color: string;
    label: number;
  };
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  isActive: boolean;
  onSolved: (id: number) => void;
  onTouch: () => void;
  resetKey: number;
  holeSize: number;
  boxSize: number;
}

// Draggable box component for modular drag gestures running on the UI thread
function DraggableBox({
  box,
  startX,
  startY,
  targetX,
  targetY,
  isActive,
  onSolved,
  onTouch,
  resetKey,
  holeSize,
  boxSize,
}: DraggableBoxProps) {
  const posx = useSharedValue(0);
  const posy = useSharedValue(0);
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    posx.value = 0;
    posy.value = 0;
    setSolved(false);
  }, [resetKey]);

  const handleSolved = () => {
    setSolved(true);
    onSolved(box.id);
  };

  const drag = Gesture.Pan()
    .enabled(isActive && !solved)
    .onStart(() => {
      runOnJS(onTouch)();
    })
    .onChange((evt) => {
      posx.value += evt.changeX;
      posy.value += evt.changeY;
    })
    .onEnd(() => {
      const currentX = startX + posx.value;
      const currentY = startY + posy.value;

      const dist = Math.sqrt(
        Math.pow(currentX - targetX, 2) + Math.pow(currentY - targetY, 2)
      );

      const targetThreshold = holeSize * 0.75;

      if (dist < targetThreshold) {
        // Correct hole match! Snap to the hole position centered perfectly
        const snapX = targetX - startX;
        const snapY = targetY - startY;
        posx.value = withSpring(snapX);
        posy.value = withSpring(snapY);
        runOnJS(handleSolved)();
      } else {
        // Return to starting position
        posx.value = withSpring(0);
        posy.value = withSpring(0);
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: posx.value }, { translateY: posy.value }],
  }));

  return (
    <GestureDetector gesture={drag}>
      <Animated.View
        style={[
          styles.box,
          {
            backgroundColor: box.color,
            left: startX - boxSize / 2, // Centered horizontally
            top: startY - boxSize / 2, // Centered vertically
            width: boxSize,
            height: boxSize,
            borderRadius: boxSize > 40 ? 12 : 8,
            opacity: solved ? 0.5 : 1,
            borderWidth: isActive && !solved ? 2.5 : 0,
            borderColor: "#FFF",
            shadowColor: box.color,
          },
          animatedStyle,
        ]}
      >
        <Text style={[styles.boxText, { fontSize: boxSize > 40 ? 20 : 16 }]}>
          {box.label}
        </Text>
      </Animated.View>
    </GestureDetector>
  );
}

function generateRandomPositions(
  count: number,
  width: number,
  height: number,
  holeSize: number,
  boxSize: number
) {
  const positions: { x: number; y: number }[] = [];
  const minDistance = Math.max(holeSize, boxSize) * 1.25; // Adjusted to allow up to 20 elements on screen
  const margin = Math.max(holeSize, boxSize) / 2 + 10; // Margin from borders

  for (let i = 0; i < count * 2; i++) {
    let x = 0;
    let y = 0;
    let valid = false;
    let attempts = 0;

    while (!valid && attempts < 300) {
      x = margin + Math.random() * (width - margin * 2);
      y = margin + Math.random() * (height - margin * 2);
      valid = true;

      // Check distance against all already generated positions
      for (const pos of positions) {
        const dist = Math.sqrt(Math.pow(x - pos.x, 2) + Math.pow(y - pos.y, 2));
        if (dist < minDistance) {
          valid = false;
          break;
        }
      }
      attempts++;
    }
    positions.push({ x, y });
  }

  return {
    holePositions: positions.slice(0, count),
    boxPositions: positions.slice(count),
  };
}

export function Puzzle({
  onSuccess,
  isPreview,
  onClosePreview,
  puzzleBoxCount = 3,
}: PuzzleProps) {
  const dismiss = store((s: any) => s.dismiss);
  const [boardDimensions, setBoardDimensions] = useState<{ width: number; height: number } | null>(null);
  const [boxes, setBoxes] = useState<any[]>([]);
  const [holes, setHoles] = useState<any[]>([]);
  const [currentActiveNumber, setCurrentActiveNumber] = useState(1);
  const [timeLeft, setTimeLeft] = useState(60); // 1-minute inactivity timer
  const [resetKey, setResetKey] = useState(Date.now());

  // Dynamically size elements based on puzzleBoxCount to avoid overlap on narrow screens
  const holeSize =
    puzzleBoxCount > 8 ? 32 :
    puzzleBoxCount > 6 ? 38 :
    puzzleBoxCount > 4 ? 44 :
    puzzleBoxCount > 3 ? 50 : 60;

  const boxSize =
    puzzleBoxCount > 8 ? 26 :
    puzzleBoxCount > 6 ? 32 :
    puzzleBoxCount > 4 ? 38 :
    puzzleBoxCount > 3 ? 42 : 50;

  const shuffle = (array: any[]) => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const initializeGame = () => {
    if (!boardDimensions) return;

    const list = Array.from({ length: puzzleBoxCount }, (_, i) => ({
      id: i + 1,
      color: COLORS[i % COLORS.length],
      label: i + 1,
    }));

    // Generate random positions for holes and boxes
    const { holePositions, boxPositions } = generateRandomPositions(
      puzzleBoxCount,
      boardDimensions.width,
      boardDimensions.height,
      holeSize,
      boxSize
    );

    const holesList = list.map((item, idx) => ({
      ...item,
      x: holePositions[idx].x,
      y: holePositions[idx].y,
    }));

    // Shuffle holes
    const shuffledHoles = shuffle(holesList);

    const boxesList = list.map((item, idx) => ({
      ...item,
      x: boxPositions[idx].x,
      y: boxPositions[idx].y,
    }));

    setBoxes(boxesList);
    setHoles(shuffledHoles);
    setCurrentActiveNumber(1);
    setResetKey(Date.now());
    setTimeLeft(60);
  };

  // Initialize game on mount or when count/dimensions change
  useEffect(() => {
    initializeGame();
  }, [puzzleBoxCount, boardDimensions]);

  // Inactivity timer effect
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Timer ran out! Reset progress to Box 1, reshuffle holes
          initializeGame();
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [puzzleBoxCount, boardDimensions]);

  const resetTimer = () => {
    setTimeLeft(60);
  };

  const handleBoxSolved = (boxId: number) => {
    resetTimer();
    const nextActive = currentActiveNumber + 1;
    if (nextActive > puzzleBoxCount) {
      // Completed all boxes successfully!
      setTimeout(() => {
        if (onSuccess) {
          onSuccess();
        } else {
          dismiss();
        }
      }, 500);
    } else {
      setCurrentActiveNumber(nextActive);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Progress calculations
  const solvedCount = currentActiveNumber - 1;
  const progressPercent = puzzleBoxCount > 0 ? (solvedCount / puzzleBoxCount) * 100 : 0;

  return (
    <View style={styles.base}>
      {isPreview && <Text style={styles.previewTag}>PREVIEW MODE</Text>}

      {/* Progress & Timer Header */}
      <View style={styles.progressContainer}>
        <View style={styles.progressHeaderRow}>
          <View style={styles.progressPill}>
            <Text style={styles.progressLabel}>
              Solved: {solvedCount} / {puzzleBoxCount}
            </Text>
          </View>
          <View style={[styles.timerPill, timeLeft < 15 && styles.timerPillUrgent]}>
            <Text style={[styles.timerLabel, timeLeft < 15 && styles.timerLabelUrgent]}>
              🕒 {formatTime(timeLeft)}
            </Text>
          </View>
        </View>
        <Recess style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
        </Recess>
      </View>

      <Text style={styles.instructionText}>
        Drag boxes to matching holes in order: 1 to {puzzleBoxCount}
      </Text>

      {/* Neumorphic Sorting Board */}
      <View
        style={styles.boardContainer}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          if (width > 0 && height > 0) {
            setBoardDimensions({ width, height });
          }
        }}
      >
        {boardDimensions && (
          <Recess style={[styles.board, { width: boardDimensions.width, height: boardDimensions.height }]}>
            {/* Render Shuffled Colored Holes */}
            {holes.map((hole) => (
              <View
                key={`hole-${hole.id}`}
                style={[
                  styles.hole,
                  {
                    left: hole.x - holeSize / 2, // Centered
                    top: hole.y - holeSize / 2,
                    width: holeSize,
                    height: holeSize,
                    borderRadius: holeSize / 2,
                    borderColor: hole.color,
                    shadowColor: hole.color,
                  },
                ]}
              >
                <View style={[styles.holeDot, { backgroundColor: hole.color }]} />
              </View>
            ))}

            {/* Render Draggable Boxes in standard numerical order */}
            {boxes.map((box) => {
              // Find matching hole positions
              const hole = holes.find((h) => h.color === box.color);
              const targetX = hole ? hole.x : 0;
              const targetY = hole ? hole.y : 0;

              const isActive = box.label === currentActiveNumber;

              return (
                <DraggableBox
                  key={`box-${box.id}`}
                  box={box}
                  startX={box.x}
                  startY={box.y}
                  targetX={targetX}
                  targetY={targetY}
                  isActive={isActive}
                  onSolved={handleBoxSolved}
                  onTouch={resetTimer}
                  resetKey={resetKey}
                  holeSize={holeSize}
                  boxSize={boxSize}
                />
              );
            })}
          </Recess>
        )}
      </View>

      {isPreview && onClosePreview && (
        <View style={styles.closeBtnContainer}>
          <Pressable onPress={onClosePreview}>
            <Surface style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>Close Preview</Text>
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
  previewTag: {
    color: "#FF5C5C",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 2,
    marginBottom: 10,
    textTransform: "uppercase",
  },
  progressContainer: {
    width: "100%",
    marginBottom: 24,
  },
  progressHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  progressPill: {
    backgroundColor: "#1E2125",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#3E434D",
  },
  progressLabel: {
    color: "#AAA",
    fontSize: 12,
    fontWeight: "bold",
  },
  timerPill: {
    backgroundColor: "#1E2125",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#3E434D",
  },
  timerPillUrgent: {
    borderColor: "#FF5C5C",
    backgroundColor: "#3A2125",
  },
  timerLabel: {
    color: "#888",
    fontSize: 12,
    fontWeight: "bold",
  },
  timerLabelUrgent: {
    color: "#FF5C5C",
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    backgroundColor: "#2E3239",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#FF5C5C",
    borderRadius: 4,
  },
  instructionText: {
    color: "#DDD",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 20,
    textAlign: "center",
  },
  boardContainer: {
    flex: 1,
    width: "100%",
    position: "relative",
    marginVertical: 10,
  },
  board: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: "#2E3239",
    position: "relative",
  },
  hole: {
    position: "absolute",
    borderWidth: 2.5,
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1E2125",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 3,
    elevation: 3,
  },
  holeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    opacity: 0.6,
  },
  box: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0.6,
    shadowRadius: 5,
    elevation: 5,
  },
  boxText: {
    color: "#FFF",
    fontWeight: "bold",
  },
  closeBtnContainer: {
    marginTop: 30,
    width: 200,
  },
  closeBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    color: "#888",
    fontSize: 14,
    fontWeight: "bold",
  },
});


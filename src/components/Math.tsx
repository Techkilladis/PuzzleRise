import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { store } from "../store";
import { Surface } from "./Surface";
import { Recess } from "./Recess";

interface MathChallengeProps {
  onSuccess?: () => void;
  isPreview?: boolean;
  onClosePreview?: () => void;
  mathDifficulty?: "very_easy" | "easy" | "normal" | "hard" | "very_hard";
  mathQuestionCount?: number;
}

export function MathChallenge({
  onSuccess,
  isPreview,
  onClosePreview,
  mathDifficulty = "normal",
  mathQuestionCount = 3,
}: MathChallengeProps) {
  const { dismiss } = store() as any;
  const [val, modify] = useState("");
  const [equation, setEquation] = useState({ text: "", sum: 0 });
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60); // 1 minute inactivity timer

  const generateQuestion = () => {
    let text = "";
    let sum = 0;
    const diff = mathDifficulty;

    if (diff === "very_easy") {
      const a = Math.floor(Math.random() * 8) + 2; // 2 to 9
      const b = Math.floor(Math.random() * 8) + 2; // 2 to 9
      text = `${a} + ${b}`;
      sum = a + b;
    } else if (diff === "easy") {
      const a = Math.floor(Math.random() * 30) + 10; // 10 to 39
      const b = Math.floor(Math.random() * 30) + 10; // 10 to 39
      text = `${a} + ${b}`;
      sum = a + b;
    } else if (diff === "normal") {
      const a = Math.floor(Math.random() * 80) + 15; // 15 to 95
      const b = Math.floor(Math.random() * 80) + 10; // 10 to 89
      text = `${a} + ${b}`;
      sum = a + b;
    } else if (diff === "hard") {
      const a = Math.floor(Math.random() * 70) + 10; // 10 to 79
      const b = Math.floor(Math.random() * 70) + 10; // 10 to 79
      const c = Math.floor(Math.random() * 70) + 10; // 10 to 79
      text = `${a} + ${b} + ${c}`;
      sum = a + b + c;
    } else if (diff === "very_hard") {
      const a = Math.floor(Math.random() * 70) + 10; // 10 to 79
      const b = Math.floor(Math.random() * 70) + 10; // 10 to 79
      const c = Math.floor(Math.random() * 40) + 10; // 10 to 49
      const d = Math.floor(Math.random() * 7) + 3;   // 3 to 9
      text = `${a} + ${b} + ${c} × ${d}`;
      sum = a + b + (c * d);
    }

    setEquation({ text, sum });
  };

  // Generate question when difficulty or index changes
  useEffect(() => {
    generateQuestion();
  }, [mathDifficulty, currentQuestionIndex]);

  // Inactivity timer effect
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Time out! Reset progress to 0 and generate a new question
          setCurrentQuestionIndex(0);
          modify("");
          generateQuestion();
          return 60; // reset back to 1 minute
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [mathDifficulty]);

  const resetTimer = () => {
    setTimeLeft(60);
  };

  const tap = (num: string) => {
    resetTimer();
    modify((prev) => prev + num);
  };

  const clear = () => {
    resetTimer();
    modify("");
  };

  const check = () => {
    resetTimer();
    if (parseInt(val) === equation.sum) {
      const nextIndex = currentQuestionIndex + 1;
      if (nextIndex >= mathQuestionCount) {
        // Solved all questions!
        if (onSuccess) {
          onSuccess();
        } else {
          dismiss();
        }
      } else {
        // Move to the next question
        setCurrentQuestionIndex(nextIndex);
        modify("");
      }
    } else {
      // Incorrect answer, clear it
      modify("");
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Progress percentage (0% to 100%)
  const progressPercent = mathQuestionCount > 0 ? (currentQuestionIndex / mathQuestionCount) * 100 : 0;

  return (
    <View style={styles.base}>
      {isPreview && <Text style={styles.previewTag}>PREVIEW MODE</Text>}

      {/* Progress & Timer Header */}
      <View style={styles.progressContainer}>
        <View style={styles.progressHeaderRow}>
          <View style={styles.progressPill}>
            <Text style={styles.progressLabel}>
              Q: {currentQuestionIndex + 1} / {mathQuestionCount}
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

      {/* Equation Display Card */}
      <Surface style={styles.eqCard}>
        <Text style={styles.eqText}>{equation.text}</Text>
        <Text style={styles.eqEquals}>=</Text>
        <Recess style={styles.inputRecess}>
          <Text style={styles.inputText}>{val || "?"}</Text>
        </Recess>
      </Surface>

      {/* Keypad */}
      <View style={styles.pad}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <Pressable key={n} onPress={() => tap(n.toString())} style={styles.keyWrapper}>
            <Surface style={styles.keyCircle}>
              <Text style={styles.keyText}>{n}</Text>
            </Surface>
          </Pressable>
        ))}
        
        {/* Clear Button */}
        <Pressable onPress={clear} style={styles.keyWrapper}>
          <Surface style={styles.keyCircle}>
            <Text style={[styles.keyText, styles.clearText]}>C</Text>
          </Surface>
        </Pressable>

        {/* Zero Button */}
        <Pressable onPress={() => tap("0")} style={styles.keyWrapper}>
          <Surface style={styles.keyCircle}>
            <Text style={styles.keyText}>0</Text>
          </Surface>
        </Pressable>

        {/* Enter Button */}
        <Pressable onPress={check} style={styles.keyWrapper}>
          <Surface style={styles.keyCircle}>
            <Text style={[styles.keyText, styles.enterText]}>✓</Text>
          </Surface>
        </Pressable>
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
    marginBottom: 20,
    textTransform: "uppercase",
  },
  progressContainer: {
    width: 270,
    marginBottom: 35,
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
  eqCard: {
    width: 270,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    marginBottom: 30,
  },
  eqText: {
    fontSize: 26,
    color: "#FFF",
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 8,
  },
  eqEquals: {
    fontSize: 22,
    color: "#888",
    fontWeight: "bold",
    marginBottom: 12,
  },
  inputRecess: {
    width: "100%",
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2E3239",
  },
  inputText: {
    fontSize: 24,
    color: "#FF5C5C",
    fontWeight: "900",
    letterSpacing: 1,
  },
  pad: {
    flexDirection: "row",
    flexWrap: "wrap",
    width: 270,
    justifyContent: "space-between",
  },
  keyWrapper: {
    width: 68,
    height: 68,
    marginBottom: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  keyCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  keyText: {
    fontSize: 20,
    color: "#AAA",
    fontWeight: "bold",
  },
  clearText: {
    color: "#FF5C5C",
  },
  enterText: {
    color: "#4CD964",
    fontSize: 24,
  },
  closeBtnContainer: {
    marginTop: 20,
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

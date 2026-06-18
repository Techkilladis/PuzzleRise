import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  ScrollView,
  Modal,
} from "react-native";
import { store } from "../store";
import { ClockPicker } from "../components/ClockPicker";
import { Recess } from "../components/Recess";
import { Surface } from "../components/Surface";
import { Button } from "../components/Button";
import { MathChallenge } from "../components/Math";
import { Puzzle as PuzzleChallenge } from "../components/Puzzle";
import { getRemainingTimeText } from "../utils/notifications";
import { GestureHandlerRootView } from "react-native-gesture-handler";

const DAYS_SHORT = ["S", "M", "T", "W", "T", "F", "S"];

export function Add() {
  const {
    navigate: nav,
    add,
    update,
    editingId,
    setEditingId,
    alarms,
  } = store() as any;

  const editingAlarm = alarms.find((a: any) => a.id === editingId);

  // Form State
  const [name, setName] = useState(editingAlarm ? editingAlarm.name : "Alarm");
  const [hour, setHour] = useState(editingAlarm ? editingAlarm.hour : 7);
  const [minute, setMinute] = useState(editingAlarm ? editingAlarm.minute : 30);
  const [ampm, setAmpm] = useState<"AM" | "PM">(
    editingAlarm ? editingAlarm.ampm : "AM"
  );
  const [pickerMode, setPickerMode] = useState<"hours" | "minutes">("hours");
  const [repeatDays, setRepeatDays] = useState<number[]>(
    editingAlarm ? editingAlarm.repeatDays : []
  );
  const [task, setTask] = useState<"math" | "puzzle">(
    editingAlarm ? editingAlarm.task : "math"
  );
  const [mathDifficulty, setMathDifficulty] = useState<
    "very_easy" | "easy" | "normal" | "hard" | "very_hard"
  >(editingAlarm ? editingAlarm.mathDifficulty || "normal" : "normal");
  const [mathQuestionCount, setMathQuestionCount] = useState<number>(
    editingAlarm ? editingAlarm.mathQuestionCount || 3 : 3
  );

  // Preview State
  const [previewType, setPreviewType] = useState<"math" | "puzzle" | null>(null);

  const toggleDay = (dayIndex: number) => {
    const dayNumber = dayIndex + 1; // 1-indexed to match expo-notifications weekday
    setRepeatDays((prev) =>
      prev.includes(dayNumber)
        ? prev.filter((d) => d !== dayNumber)
        : [...prev, dayNumber].sort()
    );
  };

  const handleSave = async () => {
    if (editingId) {
      await update({
        id: editingId,
        name: name.trim() || "Alarm",
        hour,
        minute,
        ampm,
        repeatDays,
        task,
        mathDifficulty,
        mathQuestionCount,
        on: true,
      });
      setEditingId(null);
    } else {
      const id = Date.now().toString();
      await add({
        id,
        name: name.trim() || "Alarm",
        hour,
        minute,
        ampm,
        repeatDays,
        task,
        mathDifficulty,
        mathQuestionCount,
        on: true,
      });
    }
    nav("home");
  };

  const handleCancel = () => {
    setEditingId(null);
    nav("home");
  };

  const remainingText = getRemainingTimeText(hour, minute, ampm, repeatDays);

  return (
    <View style={styles.base}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>
          {editingId ? "Edit Alarm" : "New Alarm"}
        </Text>

        {/* Alarm Name Input Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Name</Text>
          <Recess style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Alarm Name"
              placeholderTextColor="#666"
              maxLength={20}
            />
          </Recess>
        </View>

        {/* Clock Picker Section */}
        <ClockPicker
          hour={hour}
          minute={minute}
          ampm={ampm}
          mode={pickerMode}
          setMode={setPickerMode}
          onChange={(h, m, ap) => {
            setHour(h);
            setMinute(m);
            setAmpm(ap);
          }}
        />

        {/* Remaining Time Readout Banner */}
        <View style={styles.countdownContainer}>
          <Recess style={styles.countdownBox}>
            <Text style={styles.countdownText}>{remainingText}</Text>
          </Recess>
        </View>

        {/* Repeat Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Repeat On</Text>
          <View style={styles.repeatRow}>
            {DAYS_SHORT.map((dayLabel, index) => {
              const dayNumber = index + 1;
              const isSelected = repeatDays.includes(dayNumber);
              return (
                <Pressable
                  key={index}
                  onPress={() => toggleDay(index)}
                  style={styles.dayPressable}
                >
                  {isSelected ? (
                    <Recess style={styles.dayCircleActive}>
                      <Text style={styles.dayTextActive}>{dayLabel}</Text>
                    </Recess>
                  ) : (
                    <Surface style={styles.dayCircle}>
                      <Text style={styles.dayText}>{dayLabel}</Text>
                    </Surface>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Challenge Selection Cards */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Wake Up Challenge</Text>
          <View style={styles.cardsRow}>
            {/* Math Card */}
            <Pressable
              onPress={() => setTask("math")}
              style={[styles.cardWrapper, { marginRight: 15 }]}
            >
              {task === "math" ? (
                <Recess style={styles.cardActive}>
                  <Text style={styles.cardTitleActive}>Math Math</Text>
                  <Text style={styles.cardDescActive}>Solve equations</Text>
                  <Pressable
                    style={styles.previewBtn}
                    onPress={() => setPreviewType("math")}
                  >
                    <Text style={styles.previewBtnText}>Try Preview</Text>
                  </Pressable>
                </Recess>
              ) : (
                <Surface style={styles.card}>
                  <Text style={styles.cardTitle}>Math Math</Text>
                  <Text style={styles.cardDesc}>Solve equations</Text>
                  <Pressable
                    style={styles.previewBtn}
                    onPress={() => setPreviewType("math")}
                  >
                    <Text style={styles.previewBtnText}>Try Preview</Text>
                  </Pressable>
                </Surface>
              )}
            </Pressable>

            {/* Puzzle Card */}
            <Pressable
              onPress={() => setTask("puzzle")}
              style={styles.cardWrapper}
            >
              {task === "puzzle" ? (
                <Recess style={styles.cardActive}>
                  <Text style={styles.cardTitleActive}>Slide Lock</Text>
                  <Text style={styles.cardDescActive}>Drag block to target</Text>
                  <Pressable
                    style={styles.previewBtn}
                    onPress={() => setPreviewType("puzzle")}
                  >
                    <Text style={styles.previewBtnText}>Try Preview</Text>
                  </Pressable>
                </Recess>
              ) : (
                <Surface style={styles.card}>
                  <Text style={styles.cardTitle}>Slide Lock</Text>
                  <Text style={styles.cardDesc}>Drag block to target</Text>
                  <Pressable
                    style={styles.previewBtn}
                    onPress={() => setPreviewType("puzzle")}
                  >
                    <Text style={styles.previewBtnText}>Try Preview</Text>
                  </Pressable>
                </Surface>
              )}
            </Pressable>
          </View>
        </View>

        {/* Math Difficulty Section */}
        {task === "math" && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Math Difficulty</Text>
              <Recess style={styles.difficultyContainer}>
                {[
                  { key: "very_easy", label: "V. Easy" },
                  { key: "easy", label: "Easy" },
                  { key: "normal", label: "Normal" },
                  { key: "hard", label: "Hard" },
                  { key: "very_hard", label: "V. Hard" },
                ].map((lvl) => {
                  const isSel = mathDifficulty === lvl.key;
                  return (
                    <Pressable
                      key={lvl.key}
                      onPress={() => setMathDifficulty(lvl.key as any)}
                      style={styles.diffPressable}
                    >
                      {isSel ? (
                        <Surface style={styles.diffBubbleActive}>
                          <Text style={styles.diffTextActive}>{lvl.label}</Text>
                        </Surface>
                      ) : (
                        <View style={styles.diffBubble}>
                          <Text style={styles.diffText}>{lvl.label}</Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </Recess>
            </View>

            {/* Questions Count */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Questions Count</Text>
              <View style={styles.stepperContainer}>
                <Pressable
                  onPress={() => setMathQuestionCount((prev) => Math.max(1, prev - 1))}
                  style={styles.stepperBtn}
                >
                  <Surface style={styles.stepperBtnBox}>
                    <Text style={styles.stepperBtnText}>-</Text>
                  </Surface>
                </Pressable>

                <Recess style={styles.stepperValueBox}>
                  <Text style={styles.stepperValueText}>
                    {mathQuestionCount} {mathQuestionCount === 1 ? "Question" : "Questions"}
                  </Text>
                </Recess>

                <Pressable
                  onPress={() => setMathQuestionCount((prev) => Math.min(10, prev + 1))}
                  style={styles.stepperBtn}
                >
                  <Surface style={styles.stepperBtnBox}>
                    <Text style={styles.stepperBtnText}>+</Text>
                  </Surface>
                </Pressable>
              </View>
            </View>
          </>
        )}

        {/* Action Buttons */}
        <View style={styles.actionsRow}>
          <View style={styles.actionBtn}>
            <Button label="Save" press={handleSave} />
          </View>
          <View style={{ width: 20 }} />
          <View style={styles.actionBtn}>
            <Button label="Cancel" press={handleCancel} />
          </View>
        </View>
      </ScrollView>

      {/* Interactive Fullscreen Preview Modal */}
      <Modal
        visible={previewType !== null}
        animationType="slide"
        transparent={false}
      >
        <GestureHandlerRootView style={{ flex: 1 }}>
          <View style={{ flex: 1, backgroundColor: "#2E3239" }}>
            {previewType === "math" && (
              <MathChallenge
                isPreview={true}
                mathDifficulty={mathDifficulty}
                mathQuestionCount={mathQuestionCount}
                onClosePreview={() => setPreviewType(null)}
                onSuccess={() => {
                  alert("Preview Challenge Solved!");
                  setPreviewType(null);
                }}
              />
            )}
            {previewType === "puzzle" && (
              <PuzzleChallenge
                isPreview={true}
                onClosePreview={() => setPreviewType(null)}
                onSuccess={() => {
                  alert("Preview Challenge Solved!");
                  setPreviewType(null);
                }}
              />
            )}
          </View>
        </GestureHandlerRootView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flex: 1,
    backgroundColor: "#2E3239",
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 50,
    paddingBottom: 40,
  },
  title: {
    color: "#FFF",
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 25,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  inputContainer: {
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 4,
  },
  input: {
    color: "#FFF",
    fontSize: 16,
    height: 40,
  },
  countdownContainer: {
    alignItems: "center",
    marginBottom: 25,
  },
  countdownBox: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: "#2E3239",
  },
  countdownText: {
    color: "#FF4D4D",
    fontSize: 14,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  repeatRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  dayPressable: {
    width: 40,
    height: 40,
  },
  dayCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  dayCircleActive: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#2E3239",
  },
  dayText: {
    color: "#888",
    fontSize: 14,
    fontWeight: "bold",
  },
  dayTextActive: {
    color: "#FF4D4D",
    fontSize: 14,
    fontWeight: "bold",
  },
  cardsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  cardWrapper: {
    flex: 1,
    height: 120,
  },
  card: {
    flex: 1,
    borderRadius: 16,
    padding: 15,
    justifyContent: "space-between",
  },
  cardActive: {
    flex: 1,
    borderRadius: 16,
    padding: 15,
    justifyContent: "space-between",
    backgroundColor: "#2E3239",
  },
  cardTitle: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  cardTitleActive: {
    color: "#FF4D4D",
    fontSize: 16,
    fontWeight: "bold",
  },
  cardDesc: {
    color: "#888",
    fontSize: 11,
  },
  cardDescActive: {
    color: "#aaa",
    fontSize: 11,
  },
  previewBtn: {
    alignSelf: "flex-start",
    backgroundColor: "#1E2125",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginTop: 5,
  },
  previewBtnText: {
    color: "#FF4D4D",
    fontSize: 10,
    fontWeight: "bold",
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 25,
  },
  actionBtn: {
    flex: 1,
  },
  difficultyContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 12,
    padding: 4,
    height: 48,
    backgroundColor: "#2E3239",
  },
  diffPressable: {
    flex: 1,
    height: "100%",
  },
  diffBubble: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  diffBubbleActive: {
    flex: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2E3239",
  },
  diffText: {
    color: "#888",
    fontSize: 11,
    fontWeight: "bold",
  },
  diffTextActive: {
    color: "#FF4D4D",
    fontSize: 11,
    fontWeight: "bold",
  },
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 48,
  },
  stepperBtn: {
    width: 48,
    height: 48,
  },
  stepperBtnBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperBtnText: {
    color: "#FF4D4D",
    fontSize: 24,
    fontWeight: "bold",
    lineHeight: 24,
    textAlign: "center",
  },
  stepperValueBox: {
    flex: 1,
    marginHorizontal: 15,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperValueText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});

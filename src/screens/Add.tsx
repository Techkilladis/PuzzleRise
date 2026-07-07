import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  ScrollView,
  Modal,
  BackHandler,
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
import * as DocumentPicker from "expo-document-picker";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system/legacy";

const DAYS_SHORT = ["S", "M", "T", "W", "T", "F", "S"];

const DEFAULT_SOUNDS = [
  { id: "default", name: "Default Alarm", uri: "" },
  { id: "beep-1", name: "Classic Beep 1", uri: "https://raw.githubusercontent.com/rse/soundfx/master/soundfx.d/beep1.mp3" },
  { id: "beep-2", name: "Electronic Beep 2", uri: "https://raw.githubusercontent.com/rse/soundfx/master/soundfx.d/beep2.mp3" },
  { id: "beep-3", name: "Alert Tone 3", uri: "https://raw.githubusercontent.com/rse/soundfx/master/soundfx.d/beep3.mp3" },
  { id: "beep-4", name: "Chime Tone 4", uri: "https://raw.githubusercontent.com/rse/soundfx/master/soundfx.d/chime1.mp3" },
  { id: "beep-5", name: "Click Tone 5", uri: "https://raw.githubusercontent.com/rse/soundfx/master/soundfx.d/click1.mp3" },
  { id: "beep-6", name: "Buzzer Tone 6", uri: "https://raw.githubusercontent.com/rse/soundfx/master/soundfx.d/beep6.mp3" },
  { id: "beep-7", name: "Bell Tone 7", uri: "https://raw.githubusercontent.com/rse/soundfx/master/soundfx.d/chime2.mp3" },
  { id: "beep-8", name: "Retro Tone 8", uri: "https://raw.githubusercontent.com/rse/soundfx/master/soundfx.d/alarm1.mp3" },
  { id: "beep-9", name: "Pulse Tone 9", uri: "https://raw.githubusercontent.com/rse/soundfx/master/soundfx.d/alarm2.mp3" },
];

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
  const [puzzleBoxCount, setPuzzleBoxCount] = useState<number>(
    editingAlarm ? editingAlarm.puzzleBoxCount || 3 : 3
  );

  // Preview State
  const [previewType, setPreviewType] = useState<"math" | "puzzle" | null>(null);

  // Sound Selection State
  const [soundId, setSoundId] = useState(editingAlarm ? editingAlarm.soundId || "default" : "default");
  const [soundUri, setSoundUri] = useState(editingAlarm ? editingAlarm.soundUri || "" : "");
  const [soundName, setSoundName] = useState(editingAlarm ? editingAlarm.soundName || "Default Alarm" : "Default Alarm");
  const [showSoundSelector, setShowSoundSelector] = useState(false);
  const [previewSound, setPreviewSound] = useState<Audio.Sound | null>(null);
  const [playingUri, setPlayingUri] = useState<string | null>(null);

  const showSoundSelectorRef = useRef(showSoundSelector);
  const previewSoundRef = useRef(previewSound);

  useEffect(() => {
    showSoundSelectorRef.current = showSoundSelector;
  }, [showSoundSelector]);

  useEffect(() => {
    previewSoundRef.current = previewSound;
  }, [previewSound]);

  const toggleDay = (dayIndex: number) => {
    const dayNumber = dayIndex + 1; // 1-indexed to match expo-notifications weekday
    setRepeatDays((prev) =>
      prev.includes(dayNumber)
        ? prev.filter((d) => d !== dayNumber)
        : [...prev, dayNumber].sort()
    );
  };

  const handleSave = async () => {
    const id = editingId || Date.now().toString();
    let finalSoundUri = soundUri;

    if (soundId !== "default" && soundUri) {
      try {
        const fileExtension = soundUri.split(".").pop()?.split("?")[0] || "mp3";
        const permanentUri = `${FileSystem.documentDirectory}custom_sound_${id}.${fileExtension}`;

        // Clean up any old files
        try {
          const info = await FileSystem.getInfoAsync(permanentUri);
          if (info.exists) {
            await FileSystem.deleteAsync(permanentUri, { idempotent: true });
          }
        } catch (e) {}

        if (soundUri.startsWith("http")) {
          // Download default sound to local storage
          await FileSystem.downloadAsync(soundUri, permanentUri);
        } else if (soundUri !== permanentUri) {
          // Copy custom sound picker file to local storage
          await FileSystem.copyAsync({
            from: soundUri,
            to: permanentUri,
          });
        }
        finalSoundUri = permanentUri;
      } catch (err) {
        console.warn("Failed to persist sound file", err);
      }
    } else if (soundId === "default") {
      finalSoundUri = "";
      // Clean up any old sound file
      try {
        const possibleExtensions = ["mp3", "wav", "m4a", "aac"];
        for (const ext of possibleExtensions) {
          const fileUri = `${FileSystem.documentDirectory}custom_sound_${id}.${ext}`;
          const info = await FileSystem.getInfoAsync(fileUri);
          if (info.exists) {
            await FileSystem.deleteAsync(fileUri, { idempotent: true });
          }
        }
      } catch (e) {}
    }

    const alarmData = {
      id,
      name: name.trim() || "Alarm",
      hour,
      minute,
      ampm,
      repeatDays,
      task,
      mathDifficulty,
      mathQuestionCount,
      puzzleBoxCount,
      soundId,
      soundUri: finalSoundUri,
      soundName,
      on: true,
    };

    if (editingId) {
      await update(alarmData);
      setEditingId(null);
    } else {
      await add(alarmData);
    }
    nav("home");
  };

  const handleCancel = () => {
    setEditingId(null);
    nav("home");
  };

  const handleCloseSoundSelector = async () => {
    const activeSound = previewSoundRef.current;
    if (activeSound) {
      try {
        await activeSound.stopAsync();
        await activeSound.unloadAsync();
      } catch (e) {}
      setPreviewSound(null);
    }
    setPlayingUri(null);
    setShowSoundSelector(false);
  };

  const playPreview = async (uri: string) => {
    try {
      if (previewSoundRef.current) {
        await previewSoundRef.current.stopAsync();
        await previewSoundRef.current.unloadAsync();
        setPreviewSound(null);
        setPlayingUri(null);
      }

      if (playingUri === uri) {
        return;
      }

      const source = uri ? { uri } : require("../../assets/alarm.mp3");
      const { sound } = await Audio.Sound.createAsync(source, { shouldPlay: true });
      setPreviewSound(sound);
      setPlayingUri(uri);

      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setPlayingUri(null);
          setPreviewSound(null);
        }
      });
    } catch (e) {
      console.warn("Failed to play preview sound", e);
    }
  };

  const handlePickCustomSound = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "audio/*",
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setSoundId("custom");
        setSoundUri(asset.uri);
        setSoundName(asset.name || "Custom Sound");
      }
    } catch (e) {
      console.warn("Failed to pick document", e);
    }
  };

  useEffect(() => {
    const backAction = () => {
      if (showSoundSelectorRef.current) {
        handleCloseSoundSelector();
      } else {
        handleCancel();
      }
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      backAction
    );

    return () => {
      backHandler.remove();
      const activeSound = previewSoundRef.current;
      if (activeSound) {
        activeSound.stopAsync().catch(() => {});
        activeSound.unloadAsync().catch(() => {});
      }
    };
  }, []);

  if (showSoundSelector) {
    return (
      <View style={styles.base}>
        <View style={styles.soundHeaderRow}>
          <Pressable onPress={handleCloseSoundSelector} style={styles.backButton}>
            <Surface style={styles.backButtonBox}>
              <Text style={styles.backButtonText}>←</Text>
            </Surface>
          </Pressable>
          <Text style={styles.soundHeaderTitle}>Select Sound</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.soundListContent} showsVerticalScrollIndicator={false}>
          {/* Custom Sound Selection */}
          <Pressable onPress={handlePickCustomSound} style={styles.customSoundPressable}>
            <Recess style={styles.customSoundBox}>
              <Text style={styles.customSoundTitle}>+ Choose Custom Sound</Text>
              <Text style={styles.customSoundDesc}>Select an audio file from your device</Text>
            </Recess>
          </Pressable>

          <Text style={styles.listSectionTitle}>Default Sounds</Text>

          {DEFAULT_SOUNDS.map((item) => {
            const isSelected = soundId === item.id;
            const isPlaying = playingUri === item.uri;

            return (
              <Surface key={item.id} style={[styles.soundRowCard, isSelected && styles.soundRowCardActive]}>
                <Pressable
                  onPress={() => {
                    setSoundId(item.id);
                    setSoundUri(item.uri);
                    setSoundName(item.name);
                  }}
                  style={styles.soundRowInfo}
                >
                  <View style={styles.radioOutline}>
                    {isSelected && <View style={styles.radioDot} />}
                  </View>
                  <Text style={[styles.soundRowName, isSelected && styles.soundRowNameActive]}>
                    {item.name}
                  </Text>
                </Pressable>

                <Pressable onPress={() => playPreview(item.uri)} style={styles.previewPlayBtn}>
                  <Surface style={styles.previewPlayBtnBox}>
                    <Text style={styles.previewPlayBtnText}>{isPlaying ? "■" : "▶"}</Text>
                  </Surface>
                </Pressable>
              </Surface>
            );
          })}

          {/* Render selected custom sound in list if it's not one of the defaults */}
          {soundId === "custom" && soundUri !== "" && (
            <>
              <Text style={styles.listSectionTitle}>Custom Sound</Text>
              <Surface style={[styles.soundRowCard, styles.soundRowCardActive]}>
                <View style={styles.soundRowInfo}>
                  <View style={styles.radioOutline}>
                    <View style={styles.radioDot} />
                  </View>
                  <Text style={[styles.soundRowName, styles.soundRowNameActive]}>
                    {soundName}
                  </Text>
                </View>

                <Pressable onPress={() => playPreview(soundUri)} style={styles.previewPlayBtn}>
                  <Surface style={styles.previewPlayBtnBox}>
                    <Text style={styles.previewPlayBtnText}>
                      {playingUri === soundUri ? "■" : "▶"}
                    </Text>
                  </Surface>
                </Pressable>
              </Surface>
            </>
          )}
        </ScrollView>
      </View>
    );
  }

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

        {/* Alarm Sound Selection Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alarm Sound</Text>
          <Pressable onPress={() => setShowSoundSelector(true)}>
            <Surface style={styles.soundCard}>
              <View style={styles.soundCardLeft}>
                <Text style={styles.soundLabel}>Selected Sound</Text>
                <Text style={styles.soundNameText}>{soundName}</Text>
              </View>
              <Surface style={styles.soundSelectBtn}>
                <Text style={styles.soundSelectBtnText}>Change</Text>
              </Surface>
            </Surface>
          </Pressable>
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

        {/* Puzzle Box Count Section */}
        {task === "puzzle" && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Puzzle Box Count</Text>
            <View style={styles.stepperContainer}>
              <Pressable
                onPress={() => setPuzzleBoxCount((prev) => Math.max(2, prev - 1))}
                style={styles.stepperBtn}
              >
                <Surface style={styles.stepperBtnBox}>
                  <Text style={styles.stepperBtnText}>-</Text>
                </Surface>
              </Pressable>

              <Recess style={styles.stepperValueBox}>
                <Text style={styles.stepperValueText}>
                  {puzzleBoxCount} {puzzleBoxCount === 1 ? "Box" : "Boxes"}
                </Text>
              </Recess>

              <Pressable
                onPress={() => setPuzzleBoxCount((prev) => Math.min(10, prev + 1))}
                style={styles.stepperBtn}
              >
                <Surface style={styles.stepperBtnBox}>
                  <Text style={styles.stepperBtnText}>+</Text>
                </Surface>
              </Pressable>
            </View>
          </View>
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
                puzzleBoxCount={puzzleBoxCount}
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
  soundCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
  },
  soundCardLeft: {
    flex: 1,
  },
  soundLabel: {
    color: "#888",
    fontSize: 11,
    fontWeight: "bold",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  soundNameText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  soundSelectBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  soundSelectBtnText: {
    color: "#FF4D4D",
    fontSize: 13,
    fontWeight: "bold",
  },
  soundHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 50,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#1E2125",
  },
  backButton: {
    width: 40,
    height: 40,
  },
  backButtonBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonText: {
    color: "#FF4D4D",
    fontSize: 20,
    fontWeight: "bold",
    lineHeight: 20,
  },
  soundHeaderTitle: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  soundListContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
  },
  customSoundPressable: {
    marginBottom: 25,
  },
  customSoundBox: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2E3239",
    borderWidth: 1,
    borderColor: "#3E434D",
    borderStyle: "dashed",
  },
  customSoundTitle: {
    color: "#FF4D4D",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  customSoundDesc: {
    color: "#888",
    fontSize: 12,
    textAlign: "center",
  },
  listSectionTitle: {
    color: "#888",
    fontSize: 12,
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 1.5,
    marginBottom: 12,
    marginTop: 10,
  },
  soundRowCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  soundRowCardActive: {
    borderColor: "#FF4D4D",
    borderWidth: 0.5,
  },
  soundRowInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    height: "100%",
  },
  radioOutline: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#555",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 15,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#FF4D4D",
  },
  soundRowName: {
    color: "#888",
    fontSize: 15,
    fontWeight: "600",
  },
  soundRowNameActive: {
    color: "#FFF",
    fontWeight: "bold",
  },
  previewPlayBtn: {
    marginLeft: 15,
  },
  previewPlayBtnBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  previewPlayBtnText: {
    color: "#FF4D4D",
    fontSize: 14,
    fontWeight: "bold",
    textAlign: "center",
  },
});

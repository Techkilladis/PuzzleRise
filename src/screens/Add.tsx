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
  Image,
} from "react-native";
import { store } from "../store";
import { ClockPicker } from "../components/ClockPicker";
import { Recess } from "../components/Recess";
import { Surface } from "../components/Surface";
import { Button } from "../components/Button";
import { MathChallenge } from "../components/Math";
import { Puzzle as PuzzleChallenge } from "../components/Puzzle";
import { Jigsaw } from "../components/Jigsaw";
import { Barcode } from "../components/Barcode";
import { getRemainingTimeText as countdown } from "../utils/notifications";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as DocumentPicker from "expo-document-picker";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system/legacy";

const list = ["S", "M", "T", "W", "T", "F", "S"];

const preset = [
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
    setEditingId: edit,
    alarms,
  } = store() as any;

  const item = alarms.find((a: any) => a.id === editingId);

  const [name, rename] = useState(item ? item.name : "Alarm");
  const [hour, hours] = useState(item ? item.hour : 7);
  const [minute, minutes] = useState(item ? item.minute : 30);
  const [ampm, period] = useState<"AM" | "PM">(item ? item.ampm : "AM");
  const [mode, picker] = useState<"hours" | "minutes">("hours");
  const [days, loop] = useState<number[]>(item ? item.repeatDays : []);
  const [task, select] = useState<"math" | "puzzle" | "jigsaw" | "barcode">(item ? item.task : "math");
  const [code, save] = useState(item ? item.code || "" : "");
  const [type, format] = useState(item ? item.type || "" : "");
  const [difficulty, level] = useState<"very_easy" | "easy" | "normal" | "hard" | "very_hard">(item ? item.mathDifficulty || "normal" : "normal");
  const [questions, total] = useState<number>(item ? item.mathQuestionCount || 3 : 3);
  const [size, boxes] = useState<number>(item ? item.puzzleBoxCount || 3 : 3);
  const [picture, paint] = useState<string>(item ? item.picture || "default_1" : "default_1");
  const [pieces, count] = useState<number>(item ? item.pieces || 9 : 9);
  const [option, choose] = useState<"5" | "10" | "15" | "20" | "25" | "custom">(item ? item.option || "10" : "10");
  const [custom, adjust] = useState<number>(item ? item.custom || 10 : 10);
  const [max, limit] = useState<number>(item ? (item.max !== undefined ? item.max : 0) : 0);
  const [preview, show] = useState<"math" | "puzzle" | "jigsaw" | "barcode" | "register" | null>(null);
  const [open, toggle] = useState(false);

  const [sound, tone] = useState(item ? item.soundId || "default" : "default");
  const [uri, link] = useState(item ? item.soundUri || "" : "");
  const [title, note] = useState(item ? item.soundName || "Default Alarm" : "Default Alarm");
  const [menu, panel] = useState(false);
  const [player, audio] = useState<Audio.Sound | null>(null);
  const [stream, play] = useState<string | null>(null);

  const menuRef = useRef(menu);
  const playerRef = useRef(player);

  useEffect(() => {
    menuRef.current = menu;
  }, [menu]);

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  const cycle = (idx: number) => {
    const num = idx + 1;
    loop((prev) =>
      prev.includes(num)
        ? prev.filter((d) => d !== num)
        : [...prev, num].sort()
    );
  };

  const submit = async () => {
    if (task === "barcode" && !code) {
      alert("Please scan a barcode or QR code first!");
      return;
    }
    const id = editingId || Date.now().toString();
    let path = uri;
    if (sound !== "default" && uri) {
      const ext = uri.split(".").pop()?.split("?")[0] || "mp3";
      const dest = `${FileSystem.documentDirectory}custom_sound_${id}.${ext}`;
      const info = await FileSystem.getInfoAsync(dest);
      if (info.exists) {
        await FileSystem.deleteAsync(dest, { idempotent: true });
      }
      if (uri.startsWith("http")) {
        await FileSystem.downloadAsync(uri, dest);
      } else if (uri !== dest) {
        await FileSystem.copyAsync({
          from: uri,
          to: dest,
        });
      }
      path = dest;
    } else if (sound === "default") {
      path = "";
      const exts = ["mp3", "wav", "m4a", "aac"];
      for (const ext of exts) {
        const dest = `${FileSystem.documentDirectory}custom_sound_${id}.${ext}`;
        const info = await FileSystem.getInfoAsync(dest);
        if (info.exists) {
          await FileSystem.deleteAsync(dest, { idempotent: true });
        }
      }
    }

    let pic = picture;
    if (picture && !picture.startsWith("default_")) {
      const ext = picture.split(".").pop()?.split("?")[0] || "png";
      const dest = `${FileSystem.documentDirectory}jigsaw_${id}.${ext}`;
      const info = await FileSystem.getInfoAsync(dest);
      if (info.exists) {
        await FileSystem.deleteAsync(dest, { idempotent: true });
      }
      if (picture.startsWith("http")) {
        await FileSystem.downloadAsync(picture, dest);
      } else if (picture !== dest) {
        await FileSystem.copyAsync({
          from: picture,
          to: dest,
        });
      }
      pic = dest;
    } else if (picture && picture.startsWith("default_") && item && item.picture && !item.picture.startsWith("default_")) {
      await FileSystem.deleteAsync(item.picture, { idempotent: true });
    }

    const snoozeMinutes = option === "custom" ? custom : parseInt(option);
    const alarm = {
      id,
      name: name.trim() || "Alarm",
      hour,
      minute,
      ampm,
      repeatDays: days,
      task,
      mathDifficulty: difficulty,
      mathQuestionCount: questions,
      puzzleBoxCount: size,
      picture: pic,
      pieces,
      soundId: sound,
      soundUri: path,
      soundName: title,
      on: true,
      option,
      snoozeTime: snoozeMinutes,
      custom,
      max,
      code,
      type,
    };

    if (editingId) {
      await update(alarm);
      edit(null);
    } else {
      await add(alarm);
    }
    nav("home");
  };

  const cancel = () => {
    edit(null);
    nav("home");
  };

  const exit = async () => {
    const activeAudio = playerRef.current;
    if (activeAudio) {
      activeAudio.stopAsync().catch(() => {});
      activeAudio.unloadAsync().catch(() => {});
      audio(null);
    }
    play(null);
    panel(false);
  };

  const listen = async (linkUri: string) => {
    if (playerRef.current) {
      playerRef.current.stopAsync().catch(() => {});
      playerRef.current.unloadAsync().catch(() => {});
      audio(null);
      play(null);
    }

    if (stream === linkUri) {
      return;
    }

    const source = linkUri ? { uri: linkUri } : require("../../assets/alarm.mp3");
    const res = await Audio.Sound.createAsync(source, { shouldPlay: true });
    audio(res.sound);
    play(linkUri);

    res.sound.setOnPlaybackStatusUpdate((status) => {
      if (status.isLoaded && status.didJustFinish) {
        play(null);
        audio(null);
      }
    });
  };

  const pick = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: "audio/*",
      copyToCacheDirectory: true,
    });

    if (!res.canceled && res.assets && res.assets.length > 0) {
      const asset = res.assets[0];
      tone("custom");
      link(asset.uri);
      note(asset.name || "Custom Sound");
    }
  };

  const upload = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: "image/*",
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets && res.assets.length > 0) {
      const asset = res.assets[0];
      paint(asset.uri);
    }
  };

  useEffect(() => {
    const handler = () => {
      if (menuRef.current) {
        exit();
      } else {
        cancel();
      }
      return true;
    };

    const back = BackHandler.addEventListener(
      "hardwareBackPress",
      handler
    );

    return () => {
      back.remove();
      const soundNode = playerRef.current;
      if (soundNode) {
        soundNode.stopAsync().catch(() => {});
        soundNode.unloadAsync().catch(() => {});
      }
    };
  }, []);

  if (menu) {
    return (
      <View style={styles.base}>
        <View style={styles.soundHeaderRow}>
          <Pressable onPress={exit} style={styles.backButton}>
            <Surface style={styles.backButtonBox}>
              <Text style={styles.backButtonText}>←</Text>
            </Surface>
          </Pressable>
          <Text style={styles.soundHeaderTitle}>Select Sound</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.soundListContent} showsVerticalScrollIndicator={false}>
          <Pressable onPress={pick} style={styles.customSoundPressable}>
            <Recess style={styles.customSoundBox}>
              <Text style={styles.customSoundTitle}>+ Choose Custom Sound</Text>
              <Text style={styles.customSoundDesc}>Select an audio file from your device</Text>
            </Recess>
          </Pressable>

          <Text style={styles.listSectionTitle}>Default Sounds</Text>

          {preset.map((opt) => {
            const activeSel = sound === opt.id;
            const isPlaying = stream === opt.uri;

            return (
              <Surface key={opt.id} style={[styles.soundRowCard, activeSel && styles.soundRowCardActive]}>
                <Pressable
                  onPress={() => {
                    tone(opt.id);
                    link(opt.uri);
                    note(opt.name);
                  }}
                  style={styles.soundRowInfo}
                >
                  <View style={styles.radioOutline}>
                    {activeSel && <View style={styles.radioDot} />}
                  </View>
                  <Text style={[styles.soundRowName, activeSel && styles.soundRowNameActive]}>
                    {opt.name}
                  </Text>
                </Pressable>

                <Pressable onPress={() => listen(opt.uri)} style={styles.previewPlayBtn}>
                  <Surface style={styles.previewPlayBtnBox}>
                    <Text style={styles.previewPlayBtnText}>{isPlaying ? "■" : "▶"}</Text>
                  </Surface>
                </Pressable>
              </Surface>
            );
          })}

          {sound === "custom" && uri !== "" && (
            <>
              <Text style={styles.listSectionTitle}>Custom Sound</Text>
              <Surface style={[styles.soundRowCard, styles.soundRowCardActive]}>
                <View style={styles.soundRowInfo}>
                  <View style={styles.radioOutline}>
                    <View style={styles.radioDot} />
                  </View>
                  <Text style={[styles.soundRowName, styles.soundRowNameActive]}>
                    {title}
                  </Text>
                </View>

                <Pressable onPress={() => listen(uri)} style={styles.previewPlayBtn}>
                  <Surface style={styles.previewPlayBtnBox}>
                    <Text style={styles.previewPlayBtnText}>
                      {stream === uri ? "■" : "▶"}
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

  const remaining = countdown(hour, minute, ampm, days);

  return (
    <View style={styles.base}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>
          {editingId ? "Edit Alarm" : "New Alarm"}
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Name</Text>
          <Recess style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={rename}
              placeholder="Alarm Name"
              placeholderTextColor="#666"
              maxLength={20}
            />
          </Recess>
        </View>

        <ClockPicker
          hour={hour}
          minute={minute}
          ampm={ampm}
          mode={mode}
          set={picker}
          change={(h, m, ap) => {
            hours(h);
            minutes(m);
            period(ap);
          }}
        />

        <View style={styles.countdownContainer}>
          <Recess style={styles.countdownBox}>
            <Text style={styles.countdownText}>{remaining}</Text>
          </Recess>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alarm Sound</Text>
          <Pressable onPress={() => panel(true)}>
            <Surface style={styles.soundCard}>
              <View style={styles.soundCardLeft}>
                <Text style={styles.soundLabel}>Selected Sound</Text>
                <Text style={styles.soundNameText}>{title}</Text>
              </View>
              <Surface style={styles.soundSelectBtn}>
                <Text style={styles.soundSelectBtnText}>Change</Text>
              </Surface>
            </Surface>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Repeat On</Text>
          <View style={styles.repeatRow}>
            {list.map((dayLabel, index) => {
              const num = index + 1;
              const activeSel = days.includes(num);
              return (
                <Pressable
                  key={index}
                  onPress={() => cycle(index)}
                  style={styles.dayPressable}
                >
                  {activeSel ? (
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

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Wake Up Challenge</Text>
          <View style={styles.cardsRow}>
            <Pressable
              onPress={() => select("math")}
              style={[styles.cardWrapper, { marginRight: 8 }]}
            >
              {task === "math" ? (
                <Recess style={styles.cardActive}>
                  <Text style={styles.cardTitleActive}>Math Math</Text>
                  <Text style={styles.cardDescActive}>Solve equations</Text>
                  <Pressable
                    style={styles.previewBtn}
                    onPress={() => show("math")}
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
                    onPress={() => show("math")}
                  >
                    <Text style={styles.previewBtnText}>Try Preview</Text>
                  </Pressable>
                </Surface>
              )}
            </Pressable>

            <Pressable
              onPress={() => select("puzzle")}
              style={styles.cardWrapper}
            >
              {task === "puzzle" ? (
                <Recess style={styles.cardActive}>
                  <Text style={styles.cardTitleActive}>Slide Lock</Text>
                  <Text style={styles.cardDescActive}>Drag block to target</Text>
                  <Pressable
                    style={styles.previewBtn}
                    onPress={() => show("puzzle")}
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
                    onPress={() => show("puzzle")}
                  >
                    <Text style={styles.previewBtnText}>Try Preview</Text>
                  </Pressable>
                </Surface>
              )}
            </Pressable>
          </View>

          <View style={[styles.cardsRow, { marginTop: 12 }]}>
            <Pressable
              onPress={() => select("jigsaw")}
              style={[styles.cardWrapper, { marginRight: 8 }]}
            >
              {task === "jigsaw" ? (
                <Recess style={styles.cardActive}>
                  <Text style={styles.cardTitleActive}>Jigsaw</Text>
                  <Text style={styles.cardDescActive}>Solve jigsaw puzzle</Text>
                  <Pressable
                    style={styles.previewBtn}
                    onPress={() => show("jigsaw")}
                  >
                    <Text style={styles.previewBtnText}>Try Preview</Text>
                  </Pressable>
                </Recess>
              ) : (
                <Surface style={styles.card}>
                  <Text style={styles.cardTitle}>Jigsaw</Text>
                  <Text style={styles.cardDesc}>Solve jigsaw puzzle</Text>
                  <Pressable
                    style={styles.previewBtn}
                    onPress={() => show("jigsaw")}
                  >
                    <Text style={styles.previewBtnText}>Try Preview</Text>
                  </Pressable>
                </Surface>
              )}
            </Pressable>

            <Pressable
              onPress={() => select("barcode")}
              style={styles.cardWrapper}
            >
              {task === "barcode" ? (
                <Recess style={styles.cardActive}>
                  <Text style={styles.cardTitleActive}>Barcode/QR</Text>
                  <Text style={styles.cardDescActive}>Scan barcode or QR</Text>
                  <Pressable
                    style={styles.previewBtn}
                    onPress={() => {
                      if (!code) {
                        alert("Scan a barcode or QR code first!");
                      } else {
                        show("barcode");
                      }
                    }}
                  >
                    <Text style={styles.previewBtnText}>Try Preview</Text>
                  </Pressable>
                </Recess>
              ) : (
                <Surface style={styles.card}>
                  <Text style={styles.cardTitle}>Barcode/QR</Text>
                  <Text style={styles.cardDesc}>Scan barcode or QR</Text>
                  <Pressable
                    style={styles.previewBtn}
                    onPress={() => {
                      if (!code) {
                        alert("Scan a barcode or QR code first!");
                      } else {
                        show("barcode");
                      }
                    }}
                  >
                    <Text style={styles.previewBtnText}>Try Preview</Text>
                  </Pressable>
                </Surface>
              )}
            </Pressable>
          </View>
        </View>

        <Pressable onPress={() => toggle(!open)} style={styles.optionsHeaderPressable}>
          <Surface style={styles.optionsHeader}>
            <View style={styles.optionsHeaderLeft}>
              <Text style={styles.optionsHeaderTitle}>Configure Challenge</Text>
              <Text style={styles.optionsHeaderSub}>
                {task === "math" && `Math • ${difficulty.replace("_", " ")} • ${questions} Qs`}
                {task === "puzzle" && `Slide Lock • ${size} Boxes`}
                {task === "jigsaw" && `Jigsaw • ${pieces} Pcs`}
                {task === "barcode" && `Barcode • ${code ? "Linked" : "Not Scanned"}`}
              </Text>
            </View>
            <Text style={styles.optionsHeaderChevron}>{open ? "▲" : "▼"}</Text>
          </Surface>
        </Pressable>

        {open && (
          <Recess style={styles.optionsContent}>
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
                    ].map((opt) => {
                      const sel = difficulty === opt.key;
                      return (
                        <Pressable
                          key={opt.key}
                          onPress={() => level(opt.key as any)}
                          style={styles.diffPressable}
                        >
                          {sel ? (
                            <Surface style={styles.diffBubbleActive}>
                              <Text style={styles.diffTextActive}>{opt.label}</Text>
                            </Surface>
                          ) : (
                            <View style={styles.diffBubble}>
                              <Text style={styles.diffText}>{opt.label}</Text>
                            </View>
                          )}
                        </Pressable>
                      );
                    })}
                  </Recess>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Questions Count</Text>
                  <View style={styles.stepperContainer}>
                    <Pressable
                      onPress={() => total((prev) => Math.max(1, prev - 1))}
                      style={styles.stepperBtn}
                    >
                      <Surface style={styles.stepperBtnBox}>
                        <Text style={styles.stepperBtnText}>-</Text>
                      </Surface>
                    </Pressable>
                    <Recess style={styles.stepperValueBox}>
                      <Text style={styles.stepperValueText}>
                        {questions} {questions === 1 ? "Question" : "Questions"}
                      </Text>
                    </Recess>
                    <Pressable
                      onPress={() => total((prev) => Math.min(10, prev + 1))}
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

            {task === "puzzle" && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Puzzle Box Count (Difficulty)</Text>
                <View style={styles.stepperContainer}>
                  <Pressable
                    onPress={() => boxes((prev) => Math.max(2, prev - 1))}
                    style={styles.stepperBtn}
                  >
                    <Surface style={styles.stepperBtnBox}>
                      <Text style={styles.stepperBtnText}>-</Text>
                    </Surface>
                  </Pressable>
                  <Recess style={styles.stepperValueBox}>
                    <Text style={styles.stepperValueText}>
                      {size} {size === 1 ? "Box" : "Boxes"}
                    </Text>
                  </Recess>
                  <Pressable
                    onPress={() => boxes((prev) => Math.min(10, prev + 1))}
                    style={styles.stepperBtn}
                  >
                    <Surface style={styles.stepperBtnBox}>
                      <Text style={styles.stepperBtnText}>+</Text>
                    </Surface>
                  </Pressable>
                </View>
              </View>
            )}

            {task === "jigsaw" && (
              <>
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Jigsaw Pieces</Text>
                  <View style={styles.snoozeRow}>
                    {[
                      { key: 4, label: "4 Pcs (2x2)" },
                      { key: 9, label: "9 Pcs (3x3)" },
                      { key: 16, label: "16 Pcs (4x4)" },
                    ].map((opt) => {
                      const sel = pieces === opt.key;
                      return (
                        <Pressable
                          key={opt.key}
                          onPress={() => count(opt.key)}
                          style={styles.snoozeCol}
                        >
                          {sel ? (
                            <Recess style={styles.snoozePillActive}>
                              <Text style={styles.snoozeTextActive}>{opt.label}</Text>
                            </Recess>
                          ) : (
                            <Surface style={styles.snoozePill}>
                              <Text style={styles.snoozeText}>{opt.label}</Text>
                            </Surface>
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Jigsaw Image</Text>
                  <View style={styles.jigsawImageRow}>
                    <Pressable
                      onPress={() => paint("default_1")}
                      style={[styles.jigsawThumbWrapper, picture === "default_1" && styles.jigsawThumbWrapperActive]}
                    >
                      <Image source={require("../../assets/jigsaw_default_1.png")} style={styles.jigsawThumb} />
                    </Pressable>
                    <Pressable
                      onPress={() => paint("default_2")}
                      style={[styles.jigsawThumbWrapper, picture === "default_2" && styles.jigsawThumbWrapperActive]}
                    >
                      <Image source={require("../../assets/jigsaw_default_2.png")} style={styles.jigsawThumb} />
                    </Pressable>
                    <Pressable
                      onPress={() => paint("default_3")}
                      style={[styles.jigsawThumbWrapper, picture === "default_3" && styles.jigsawThumbWrapperActive]}
                    >
                      <Image source={require("../../assets/jigsaw_default_3.png")} style={styles.jigsawThumb} />
                    </Pressable>
                    {!picture.startsWith("default_") && picture !== "" && (
                      <Pressable
                        onPress={() => {}}
                        style={[styles.jigsawThumbWrapper, styles.jigsawThumbWrapperActive]}
                      >
                        <Image source={{ uri: picture }} style={styles.jigsawThumb} />
                      </Pressable>
                    )}
                  </View>
                  <Pressable onPress={upload} style={styles.jigsawUploadBtn}>
                    <Surface style={styles.jigsawUploadBtnBox}>
                      <Text style={styles.jigsawUploadBtnText}>+ Choose Custom Image</Text>
                    </Surface>
                  </Pressable>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Crop Preview</Text>
                  <View style={styles.previewGridContainer}>
                    <Image
                      source={
                        picture === "default_1"
                          ? require("../../assets/jigsaw_default_1.png")
                          : picture === "default_2"
                          ? require("../../assets/jigsaw_default_2.png")
                          : picture === "default_3"
                          ? require("../../assets/jigsaw_default_3.png")
                          : { uri: picture }
                      }
                      style={styles.previewGridImage}
                    />
                    <View style={styles.gridOverlay}>
                      {Array.from({ length: Math.round(Math.sqrt(pieces)) - 1 }).map((_, idx) => {
                        const pos = `${((idx + 1) / Math.round(Math.sqrt(pieces))) * 100}%`;
                        return (
                          <React.Fragment key={idx}>
                            <View style={[styles.gridLineV, { left: pos as any }]} />
                            <View style={[styles.gridLineH, { top: pos as any }]} />
                          </React.Fragment>
                        );
                      })}
                    </View>
                  </View>
                </View>
              </>
            )}

            {task === "barcode" && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Registered Barcode/QR</Text>
                <Surface style={styles.soundCard}>
                  <View style={styles.soundCardLeft}>
                    <Text style={styles.soundLabel}>
                      {code ? "Target Code" : "No Barcode/QR Registered"}
                    </Text>
                    <Text style={styles.soundNameText}>
                      {code ? `${code} (${type})` : "Scan a barcode or QR code to link"}
                    </Text>
                  </View>
                  <Pressable onPress={() => show("register")}>
                    <Surface style={styles.soundSelectBtn}>
                      <Text style={styles.soundSelectBtnText}>
                        {code ? "Change" : "Scan"}
                      </Text>
                    </Surface>
                  </Pressable>
                </Surface>
              </View>
            )}
          </Recess>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Snooze Duration</Text>
          <View style={styles.snoozeRow}>
            {["5", "10", "15"].map((opt) => {
              const sel = option === opt;
              const label = `${opt} Min`;
              return (
                <Pressable
                  key={opt}
                  onPress={() => choose(opt as any)}
                  style={styles.snoozeCol}
                >
                  {sel ? (
                    <Recess style={styles.snoozePillActive}>
                      <Text style={styles.snoozeTextActive}>{label}</Text>
                    </Recess>
                  ) : (
                    <Surface style={styles.snoozePill}>
                      <Text style={styles.snoozeText}>{label}</Text>
                    </Surface>
                  )}
                </Pressable>
              );
            })}
          </View>
          <View style={[styles.snoozeRow, { marginTop: 10 }]}>
            {["20", "25", "custom"].map((opt) => {
              const sel = option === opt;
              const label = opt === "custom" ? "Custom" : `${opt} Min`;
              return (
                <Pressable
                  key={opt}
                  onPress={() => choose(opt as any)}
                  style={styles.snoozeCol}
                >
                  {sel ? (
                    <Recess style={styles.snoozePillActive}>
                      <Text style={styles.snoozeTextActive}>{label}</Text>
                    </Recess>
                  ) : (
                    <Surface style={styles.snoozePill}>
                      <Text style={styles.snoozeText}>{label}</Text>
                    </Surface>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        {option === "custom" && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Custom Snooze Duration</Text>
            <View style={styles.stepperContainer}>
              <Pressable
                onPress={() => adjust((prev) => Math.max(1, prev - 1))}
                style={styles.stepperBtn}
              >
                <Surface style={styles.stepperBtnBox}>
                  <Text style={styles.stepperBtnText}>-</Text>
                </Surface>
              </Pressable>
              <Recess style={styles.stepperValueBox}>
                <Text style={styles.stepperValueText}>
                  {custom} {custom === 1 ? "Minute" : "Minutes"}
                </Text>
              </Recess>
              <Pressable
                onPress={() => adjust((prev) => Math.min(60, prev + 1))}
                style={styles.stepperBtn}
              >
                <Surface style={styles.stepperBtnBox}>
                  <Text style={styles.stepperBtnText}>+</Text>
                </Surface>
              </Pressable>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Max Snoozes Allowed</Text>
          <View style={styles.stepperContainer}>
            <Pressable
              onPress={() => limit((prev) => Math.max(0, prev - 1))}
              style={styles.stepperBtn}
            >
              <Surface style={styles.stepperBtnBox}>
                <Text style={styles.stepperBtnText}>-</Text>
              </Surface>
            </Pressable>
            <Recess style={styles.stepperValueBox}>
              <Text style={styles.stepperValueText}>
                {max === 0 ? "Unlimited Snoozes" : max === 1 ? "1 Snooze Only" : `${max} Snoozes Max`}
              </Text>
            </Recess>
            <Pressable
              onPress={() => limit((prev) => Math.min(10, prev + 1))}
              style={styles.stepperBtn}
            >
              <Surface style={styles.stepperBtnBox}>
                <Text style={styles.stepperBtnText}>+</Text>
              </Surface>
            </Pressable>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <View style={styles.actionBtn}>
            <Button label="Save" press={submit} />
          </View>
          <View style={{ width: 20 }} />
          <View style={styles.actionBtn}>
            <Button label="Cancel" press={cancel} />
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={preview !== null}
        animationType="slide"
        transparent={false}
      >
        <GestureHandlerRootView style={{ flex: 1 }}>
          <View style={{ flex: 1, backgroundColor: "#2E3239" }}>
            {preview === "math" && (
              <MathChallenge
                isPreview={true}
                mathDifficulty={difficulty}
                mathQuestionCount={questions}
                onClosePreview={() => show(null)}
                onSuccess={() => {
                  alert("Preview Challenge Solved!");
                  show(null);
                }}
              />
            )}
            {preview === "puzzle" && (
              <PuzzleChallenge
                isPreview={true}
                puzzleBoxCount={size}
                onClosePreview={() => show(null)}
                onSuccess={() => {
                  alert("Preview Challenge Solved!");
                  show(null);
                }}
              />
            )}
            {preview === "jigsaw" && (
              <Jigsaw
                preview={true}
                pieces={pieces}
                uri={picture}
                close={() => show(null)}
                success={() => {
                  alert("Preview Challenge Solved!");
                  show(null);
                }}
              />
            )}
            {preview === "barcode" && (
              <Barcode
                preview={true}
                code={code}
                type={type}
                close={() => show(null)}
                success={() => {
                  alert("Preview Challenge Solved!");
                  show(null);
                }}
              />
            )}
            {preview === "register" && (
              <Barcode
                preview={true}
                close={() => show(null)}
                onScan={(scannedCode, scannedType) => {
                  save(scannedCode);
                  format(scannedType);
                  show(null);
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
  snoozeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  snoozeCol: {
    flex: 1,
    marginHorizontal: 4,
  },
  snoozePill: {
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  snoozePillActive: {
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#2E3239",
  },
  snoozeText: {
    color: "#888",
    fontSize: 12,
    fontWeight: "bold",
  },
  snoozeTextActive: {
    color: "#FF4D4D",
    fontSize: 12,
    fontWeight: "bold",
  },
  jigsawImageRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  jigsawThumbWrapper: {
    width: 60,
    height: 60,
    borderRadius: 10,
    overflow: "hidden",
    marginRight: 12,
    borderWidth: 2,
    borderColor: "transparent",
  },
  jigsawThumbWrapperActive: {
    borderColor: "#FF4D4D",
  },
  jigsawThumb: {
    width: "100%",
    height: "100%",
  },
  jigsawUploadBtn: {
    marginBottom: 10,
  },
  jigsawUploadBtnBox: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  jigsawUploadBtnText: {
    color: "#FF4D4D",
    fontSize: 13,
    fontWeight: "bold",
  },
  previewGridContainer: {
    width: 200,
    height: 200,
    borderRadius: 16,
    overflow: "hidden",
    alignSelf: "center",
    position: "relative",
    borderWidth: 1,
    borderColor: "#3E434D",
  },
  previewGridImage: {
    width: "100%",
    height: "100%",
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
  optionsHeaderPressable: {
    marginBottom: 15,
  },
  optionsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
  },
  optionsHeaderLeft: {
    flex: 1,
  },
  optionsHeaderTitle: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  optionsHeaderSub: {
    color: "#FF4D4D",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  optionsHeaderChevron: {
    color: "#FF4D4D",
    fontSize: 16,
    fontWeight: "bold",
  },
  optionsContent: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
    backgroundColor: "#2E3239",
  },
});

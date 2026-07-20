import React, { useEffect, useState, useRef } from "react";
import { View, StyleSheet, Text, Pressable, NativeModules, DeviceEventEmitter } from "react-native";
import { store } from "../store";
import { MathChallenge } from "../components/Math";
import { Puzzle as PuzzleChallenge } from "../components/Puzzle";
import { Jigsaw } from "../components/Jigsaw";
import { Barcode } from "../components/Barcode";
import { Clock } from "../components/Clock";
import { Audio } from "expo-av";
import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system/legacy";
import { Surface } from "../components/Surface";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import RNAlarmModule from "react-native-alarmageddon";
import { useKeepAwake } from "expo-keep-awake";

const manager = NativeModules.VolumeManager
  ? require("react-native-volume-manager").VolumeManager
  : null;

export function Ring() {
  // Keep the screen awake manually since we are going to kill the native wake lock
  useKeepAwake();

  const { alarms, active, dismiss, snooze, muted, mute } = store() as any;
  const [task, view] = useState(false);
  const [now, tick] = useState(new Date());
  const [left, setLeft] = useState(60);

  const ref = useRef<Audio.Sound | null>(null);
  const vol = useRef<number>(0.5);
  const pulse = useSharedValue(0.4);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(0.9, { duration: 1500 }), -1, true);
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  const item = alarms.find((a: any) => a.id === active);

  // Instantly stop the native alarm (which plays the default system sound)
  // so that we can play the custom user sound via expo-av!
  useEffect(() => {
    if (active) {
      RNAlarmModule.stopCurrentAlarm(active).catch(() => {});
    }
  }, [active]);

  // Set the media volume to 85% initially. This ensures that:
  // 1. expo-av (which uses STREAM_MUSIC) is loud enough to be heard.
  useEffect(() => {
    if (manager) {
      manager.setVolume(0.85).catch(() => {});
    }
  }, []);

  // Handle the mute countdown timer (60s)
  useEffect(() => {
    if (!muted) return;
    const timer = setInterval(() => {
      setLeft((prev) => {
        if (prev <= 1) {
          mute(false);
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [muted]);

  useEffect(() => {
    if (!muted) {
      setLeft(60);
    }
  }, [muted]);

  const interact = () => {
    if (muted) {
      setLeft(60);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      tick(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Restore expo-av playback to support custom alarm ringtones
  useEffect(() => {
    let mounted = true;

    async function play() {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      const asset = Asset.fromModule(require("../../assets/alarm.mp3"));
      let download = true;

      if (asset.localUri) {
        const info = await FileSystem.getInfoAsync(asset.localUri);
        if (info.exists) {
          download = false;
        } else {
          (asset as any).localUri = null;
        }
      }

      if (download) {
        await asset.downloadAsync();
      }

      if (!mounted) return;

      let source = asset.localUri ? { uri: asset.localUri } : require("../../assets/alarm.mp3");

      if (item?.soundUri) {
        const info = await FileSystem.getInfoAsync(item.soundUri);
        if (info.exists) {
          source = { uri: item.soundUri };
        }
      }

      const res = await Audio.Sound.createAsync(source, { shouldPlay: true, isLooping: true });

      if (!mounted) {
        await res.sound.unloadAsync();
      } else {
        ref.current = res.sound;
        await res.sound.setIsMutedAsync(muted);
      }
    }

    play();

    return () => {
      mounted = false;
      if (ref.current) {
        ref.current.stopAsync().catch(() => {});
        ref.current.unloadAsync().catch(() => {});
        ref.current = null;
      }
    };
  }, [item?.soundUri]);

  useEffect(() => {
    async function update() {
      if (muted && active) {
        RNAlarmModule.stopCurrentAlarm(active).catch(() => {});
      }
      if (ref.current) {
        await ref.current.setIsMutedAsync(muted);
      }
    }
    update();
  }, [muted, active]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener("VolumeButtonPressed", (isVolumeUp: boolean) => {
      // Only mute if volume up was pressed, or both if preferred.
      if (isVolumeUp) {
        mute(true);
      }
    });
    return () => {
      sub.remove();
      setTimeout(() => {
        mute(false);
      }, 0);
    };
  }, []);
  const time = item?.snoozeTime ?? 10;
  const max = item?.max ?? 0;
  const count = item?.snoozes ?? 0;
  const blocked = max > 0 && count >= max;

  const press = () => {
    if (blocked) return;
    snooze(item.id);
  };

  const format = (val: number) => val.toString().padStart(2, "0");
  const hours = now.getHours() % 12 || 12;
  const ampm = now.getHours() >= 12 ? "PM" : "AM";
  const minutes = format(now.getMinutes());

  if (!task) {
    return (
      <View style={styles.base} onTouchStart={interact}>
        <Animated.View style={[styles.pulse, style]} />
        <View style={styles.clockScreenContainer}>
          <Text style={styles.alarmNameHeader}>
            {item?.name || "Alarm"}
          </Text>
          <View style={styles.timeWrapper}>
            <Pressable onPress={() => { if (!manager) mute(true); }}>
              <Text style={styles.boldTimeText}>
                {hours}:{minutes} {ampm}
              </Text>
              {!manager && (
                <Text style={styles.testTipText}>
                  (Tap time to mute in Expo Go)
                </Text>
              )}
            </Pressable>
            {muted && (
              <Surface style={styles.muteIndicator}>
                <Text style={styles.muteIndicatorText}>
                  🔇 Muted: {left}s
                </Text>
              </Surface>
            )}
            <View style={styles.clockWrapper}>
              <Clock />
            </View>
          </View>
          <View style={styles.ringButtonsRow}>
            <Pressable
              onPress={press}
              disabled={blocked}
              style={[styles.ringBtnWrapper, { opacity: blocked ? 0.4 : 1 }]}
            >
              <Surface style={blocked ? styles.snoozeBtnDisabledBox : styles.snoozeBtnBox}>
                <Text style={blocked ? styles.snoozeBtnDisabledText : styles.snoozeBtnText}>
                  SNOOZE ({time}m)
                </Text>
                <Text style={blocked ? styles.snoozeLimitTextDisabled : styles.snoozeLimitText}>
                  {max === 0
                    ? `Snoozed: ${count} times`
                    : `Snoozed: ${count} / ${max}`}
                </Text>
              </Surface>
            </Pressable>
            <Pressable
              onPress={() => view(true)}
              style={styles.ringBtnWrapper}
            >
              <Surface style={styles.turnOffBtnBox}>
                <Text style={styles.turnOffBtnText}>TURN OFF</Text>
                <Text style={styles.turnOffSubtext}>Starts Challenge</Text>
              </Surface>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.base} onTouchStart={interact}>
      <Text style={styles.alarmNameHeader}>
        {item?.name || "Alarm"}
      </Text>
      {muted && (
        <View style={styles.challengeMuteRow}>
          <Surface style={styles.muteIndicator}>
            <Text style={styles.muteIndicatorText}>
              🔇 Muted: {left}s (Tap screen to reset)
            </Text>
          </Surface>
        </View>
      )}
      <View style={{ flex: 1 }}>
        {item?.task === "math" ? (
          <MathChallenge
            onSuccess={dismiss}
            mathDifficulty={item?.mathDifficulty || "normal"}
            mathQuestionCount={item?.mathQuestionCount || 3}
          />
        ) : item?.task === "puzzle" ? (
          <PuzzleChallenge onSuccess={dismiss} puzzleBoxCount={item?.puzzleBoxCount || 3} />
        ) : item?.task === "jigsaw" ? (
          <Jigsaw
            success={dismiss}
            pieces={item?.pieces || 9}
            uri={item?.picture}
          />
        ) : (
          <Barcode
            code={item?.code}
            type={item?.type}
            success={dismiss}
          />
        )}
      </View>
      {!blocked && (
        <View style={styles.backBtnContainer}>
          <Pressable onPress={() => view(false)}>
            <Surface style={styles.backToClockBtn}>
              <Text style={styles.backToClockText}>← Back to Snooze</Text>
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
    backgroundColor: "#2E3239",
    paddingTop: 60,
    position: "relative",
  },
  pulse: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#3A2125",
  },
  alarmNameHeader: {
    color: "#FF4D4D",
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    letterSpacing: 2,
    textTransform: "uppercase",
    marginBottom: 20,
    zIndex: 2,
  },
  clockScreenContainer: {
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 80,
    zIndex: 2,
  },
  timeWrapper: {
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    marginVertical: 20,
  },
  boldTimeText: {
    color: "#FFF",
    fontSize: 54,
    fontWeight: "bold",
    marginBottom: 20,
    letterSpacing: 2,
    textAlign: "center",
  },
  testTipText: {
    color: "#888",
    fontSize: 12,
    fontWeight: "bold",
    textAlign: "center",
    marginTop: -10,
    marginBottom: 20,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  clockWrapper: {
    alignItems: "center",
    marginVertical: 10,
  },
  ringButtonsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "90%",
    paddingHorizontal: 10,
  },
  ringBtnWrapper: {
    flex: 1,
    marginHorizontal: 8,
  },
  snoozeBtnBox: {
    paddingVertical: 18,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  snoozeBtnDisabledBox: {
    paddingVertical: 18,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderColor: "#444",
    borderWidth: 1,
  },
  snoozeBtnText: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  snoozeBtnDisabledText: {
    color: "#666",
    fontSize: 15,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  snoozeLimitText: {
    color: "#FF4D4D",
    fontSize: 11,
    fontWeight: "bold",
    marginTop: 4,
  },
  snoozeLimitTextDisabled: {
    color: "#555",
    fontSize: 11,
    fontWeight: "bold",
    marginTop: 4,
  },
  turnOffBtnBox: {
    paddingVertical: 18,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  turnOffBtnText: {
    color: "#FF4D4D",
    fontSize: 15,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  turnOffSubtext: {
    color: "#AAA",
    fontSize: 11,
    fontWeight: "bold",
    marginTop: 4,
  },
  backBtnContainer: {
    width: "100%",
    paddingHorizontal: 24,
    paddingBottom: 30,
    alignItems: "center",
  },
  backToClockBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 14,
    alignItems: "center",
  },
  backToClockText: {
    color: "#AAA",
    fontSize: 13,
    fontWeight: "bold",
  },
  muteIndicator: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignSelf: "center",
    marginBottom: 15,
    backgroundColor: "#1E2125",
    borderWidth: 1,
    borderColor: "#FF5C5C",
  },
  muteIndicatorText: {
    color: "#FF5C5C",
    fontSize: 13,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  challengeMuteRow: {
    width: "100%",
    alignItems: "center",
    marginVertical: 10,
  },
});

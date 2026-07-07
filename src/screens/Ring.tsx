import React, { useEffect } from "react";
import { View, StyleSheet, Text } from "react-native";
import { store } from "../store";
import { MathChallenge } from "../components/Math";
import { Puzzle as PuzzleChallenge } from "../components/Puzzle";
import { Audio } from "expo-av";
import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system/legacy";

export function Ring() {
  const { alarms, active, dismiss } = store() as any;

  const item = alarms.find((a: any) => a.id === active);

  useEffect(() => {
    let sound: Audio.Sound | null = null;
    let isMounted = true;

    async function play() {
      try {
        // Configure audio mode to ensure play in silent mode and stays active
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          staysActiveInBackground: true,
          playsInSilentModeIOS: true,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });

        // Ensure local asset is fully downloaded and cached before creation
        const asset = Asset.fromModule(require("../../assets/alarm.mp3"));
        
        let needsDownload = true;
        if (asset.localUri) {
          try {
            const info = await FileSystem.getInfoAsync(asset.localUri);
            if (info.exists) {
              needsDownload = false;
            } else {
              // Clear stale localUri so downloadAsync() is forced to run again
              (asset as any).localUri = null;
            }
          } catch (err) {
            console.warn("Failed to check local uri info, resetting", err);
            (asset as any).localUri = null;
          }
        }

        if (needsDownload) {
          await asset.downloadAsync();
        }

        if (!isMounted) return;

        const source = item?.soundUri
          ? { uri: item.soundUri }
          : (asset.localUri ? { uri: asset.localUri } : require("../../assets/alarm.mp3"));

        const res = await Audio.Sound.createAsync(
          source,
          { shouldPlay: true, isLooping: true }
        );
        
        if (!isMounted) {
          await res.sound.unloadAsync();
        } else {
          sound = res.sound;
        }
      } catch (error) {
        console.warn("Failed to load alarm audio", error);
      }
    }
    
    play();
    
    return () => {
      isMounted = false;
      if (sound) {
        sound.stopAsync().catch(() => {});
        sound.unloadAsync().catch(() => {});
      }
    };
  }, [item?.soundUri]);

  return (
    <View style={styles.base}>
      <Text style={styles.alarmNameHeader}>
        {item?.name || "Alarm"}
      </Text>
      
      {item?.task === "math" ? (
        <MathChallenge
          onSuccess={dismiss}
          mathDifficulty={item?.mathDifficulty || "normal"}
          mathQuestionCount={item?.mathQuestionCount || 3}
        />
      ) : (
        <PuzzleChallenge onSuccess={dismiss} puzzleBoxCount={item?.puzzleBoxCount || 3} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flex: 1,
    backgroundColor: "#2E3239",
    paddingTop: 60,
  },
  alarmNameHeader: {
    color: "#FF4D4D",
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    letterSpacing: 2,
    textTransform: "uppercase",
    marginBottom: 20,
  },
});

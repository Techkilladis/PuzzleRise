import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Dimensions } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming } from "react-native-reanimated";
import { Surface } from "./Surface";
import { Recess } from "./Recess";

interface BarcodeProps {
  code?: string;
  type?: string;
  success?: () => void;
  preview?: boolean;
  close?: () => void;
  onScan?: (code: string, type: string) => void;
}

const { width } = Dimensions.get("window");
const windowSize = Math.round(width * 0.7);

export function Barcode({
  code,
  type,
  success,
  preview,
  close,
  onScan,
}: BarcodeProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const translateY = useSharedValue(0);

  useEffect(() => {
    translateY.value = withRepeat(
      withTiming(windowSize - 4, { duration: 2500 }),
      -1,
      true
    );
  }, []);

  const lineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!permission) {
    return (
      <View style={styles.base}>
        <ActivityIndicator size="large" color="#FF4D4D" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.base}>
        {preview && <Text style={styles.previewTag}>PREVIEW MODE</Text>}
        <Surface style={styles.permissionCard}>
          <Text style={styles.permissionTitle}>Camera Permission Required</Text>
          <Text style={styles.permissionDesc}>
            To scan a barcode or QR code to dismiss your alarm, the app needs access to your camera.
          </Text>
          <Pressable onPress={requestPermission} style={styles.grantBtn}>
            <Surface style={styles.grantBtnBox}>
              <Text style={styles.grantBtnText}>Grant Access</Text>
            </Surface>
          </Pressable>
        </Surface>

        {close && (
          <View style={styles.closeBtnContainer}>
            <Pressable onPress={close}>
              <Surface style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>Cancel</Text>
              </Surface>
            </Pressable>
          </View>
        )}
      </View>
    );
  }

  const handleScan = (scannedData: { data: string; type: string }) => {
    if (scanned) return;
    setScanned(true);

    if (onScan) {
      onScan(scannedData.data, scannedData.type);
      if (close) {
        close();
      }
      return;
    }

    if (scannedData.data === code) {
      if (success) {
        success();
      }
    } else {
      setErrorMsg(`Incorrect Code: ${scannedData.data}`);
      setTimeout(() => {
        setErrorMsg(null);
        setScanned(false);
      }, 3000);
    }
  };

  return (
    <View style={styles.base}>
      {preview && <Text style={styles.previewTag}>PREVIEW MODE</Text>}

      <View style={styles.header}>
        <Text style={styles.title}>
          {onScan ? "Register Barcode or QR Code" : "Scan Barcode/QR Code to Turn Off"}
        </Text>
        {!onScan && code && (
          <Text style={styles.subtitle}>
            Target: {code}
          </Text>
        )}
      </View>

      <Recess style={styles.cameraRecess}>
        <CameraView
          style={StyleSheet.absoluteFillObject}
          onBarcodeScanned={scanned ? undefined : handleScan}
          barcodeScannerSettings={{
            barcodeTypes: [
              "qr",
              "ean13",
              "ean8",
              "upc_a",
              "upc_e",
              "code128",
              "code39",
              "code93",
              "itf14",
              "codabar",
              "pdf417",
              "aztec",
              "datamatrix"
            ],
          }}
        />
        <View style={styles.overlay}>
          <View style={styles.targetFrame}>
            <Animated.View style={[styles.scanLine, lineStyle]} />
          </View>
        </View>
      </Recess>

      <View style={styles.feedbackContainer}>
        {errorMsg ? (
          <Surface style={styles.errorCard}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </Surface>
        ) : (
          <Text style={styles.instruction}>
            {onScan
              ? "Center any barcode or QR code in the box to register it."
              : "Scan the registered barcode or QR code to stop the alarm."}
          </Text>
        )}
      </View>

      {close && (
        <View style={styles.closeBtnContainer}>
          <Pressable onPress={close}>
            <Surface style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>Close</Text>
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
  header: {
    alignItems: "center",
    marginBottom: 30,
  },
  title: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  subtitle: {
    color: "#FF4D4D",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 8,
    backgroundColor: "#1E2125",
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  cameraRecess: {
    width: windowSize + 16,
    height: windowSize + 16,
    borderRadius: 24,
    padding: 8,
    backgroundColor: "#2E3239",
    overflow: "hidden",
  },
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  targetFrame: {
    width: windowSize,
    height: windowSize,
    borderWidth: 2,
    borderColor: "#FF4D4D",
    borderRadius: 16,
    overflow: "hidden",
    position: "relative",
  },
  scanLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: "#FF4D4D",
    shadowColor: "#FF4D4D",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 5,
    elevation: 5,
  },
  feedbackContainer: {
    height: 80,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 30,
    width: "100%",
  },
  instruction: {
    color: "#888",
    fontSize: 14,
    textAlign: "center",
    fontWeight: "600",
  },
  errorCard: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: "#2E3239",
    borderColor: "#FF4D4D",
    borderWidth: 1.5,
  },
  errorText: {
    color: "#FF4D4D",
    fontWeight: "bold",
    textAlign: "center",
    fontSize: 13,
  },
  permissionCard: {
    width: "100%",
    padding: 24,
    borderRadius: 24,
    alignItems: "center",
    backgroundColor: "#2E3239",
  },
  permissionTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 12,
  },
  permissionDesc: {
    color: "#888",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  grantBtn: {
    width: "80%",
  },
  grantBtnBox: {
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  grantBtnText: {
    color: "#FF4D4D",
    fontWeight: "bold",
    fontSize: 15,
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

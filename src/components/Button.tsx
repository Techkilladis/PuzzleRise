import { Pressable, Text, StyleSheet } from "react-native";
import { Surface } from "./Surface";

export function Button({ label, press }: any) {
  return (
    <Pressable onPress={press}>
      <Surface style={styles.box}>
        <Text style={styles.text}>{label}</Text>
      </Surface>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    padding: 15,
    alignItems: "center",
  },
  text: {
    color: "#FF4D4D",
    fontSize: 16,
    fontWeight: "bold",
  },
});

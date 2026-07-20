import "./global.css";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { store } from "./src/store";
import { Home } from "./src/screens/Home";
import { Add } from "./src/screens/Add";
import { Ring } from "./src/screens/Ring";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import RNAlarmModule from "react-native-alarmageddon";
import { useEffect } from "react";

export default function App() {
  const { screen, trigger } = store() as any;

  useEffect(() => {
    async function initial() {
      const activeAlarm = await RNAlarmModule.getCurrentAlarmPlaying();
      if (activeAlarm && activeAlarm.activeAlarmId) {
        trigger(activeAlarm.activeAlarmId);
      }
    }
    
    initial();

    const unsub = RNAlarmModule.onAlarmStateChange((alarmId) => {
      if (alarmId) {
        trigger(alarmId);
      }
    });

    return () => {
      unsub.remove();
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View className="flex-1 bg-dark">
        {screen === "home" && <Home />}
        {screen === "add" && <Add />}
        {screen === "ring" && <Ring />}
        <StatusBar style="light" />
      </View>
    </GestureHandlerRootView>
  );
}

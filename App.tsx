import "./global.css";
import { View, Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import { store } from "./src/store";
import { Home } from "./src/screens/Home";
import { Add } from "./src/screens/Add";
import { Ring } from "./src/screens/Ring";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as N from "expo-notifications";
import { useEffect } from "react";

N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function App() {
  const { screen, trigger } = store() as any;

  useEffect(() => {
    // Configure permissions and Android notification channels
    async function configureNotifications() {
      const { status: existingStatus } = await N.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== "granted") {
        const { status } = await N.requestPermissionsAsync({
          ios: {
            allowAlert: true,
            allowBadge: true,
            allowSound: true,
            allowCriticalAlerts: true,
          },
        });
        finalStatus = status;
      }

      if (Platform.OS === "android") {
        await N.setNotificationChannelAsync("alarm-channel-v2", {
          name: "Alarms",
          importance: N.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#FF4D4D",
          sound: "default",
        });
      }
    }
    
    configureNotifications();

    // Check if the app was launched by tapping a notification (killed state)
    async function checkInitialNotification() {
      const response = await N.getLastNotificationResponseAsync();
      const alarmId = response?.notification?.request?.content?.data?.alarmId;
      if (alarmId) {
        trigger(alarmId);
      }
    }
    
    checkInitialNotification();

    // Listener for when a notification is received while the app is in the foreground
    const foregroundSub = N.addNotificationReceivedListener((notification) => {
      const alarmId = notification.request.content.data?.alarmId;
      if (alarmId) {
        trigger(alarmId);
      }
    });

    // Listener for when a user taps/interacts with a notification (app in background/closed)
    const backgroundSub = N.addNotificationResponseReceivedListener((response) => {
      const alarmId = response.notification.request.content.data?.alarmId;
      if (alarmId) {
        trigger(alarmId);
      }
    });

    return () => {
      foregroundSub.remove();
      backgroundSub.remove();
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

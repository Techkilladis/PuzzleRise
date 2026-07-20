import React from "react";
import { View, StyleSheet, Platform } from "react-native";

export function Recess({ children, style }: any) {
  const flat = StyleSheet.flatten(style) || {};
  const outer: any = {};
  const inner: any = {};

  const keys = Object.keys(flat);
  const words = [
    "margin",
    "marginHorizontal",
    "marginVertical",
    "marginTop",
    "marginBottom",
    "marginLeft",
    "marginRight",
    "position",
    "left",
    "top",
    "bottom",
    "right",
    "flex",
    "alignSelf",
    "width",
    "height",
    "borderRadius",
  ];

  for (const key of keys) {
    if (words.includes(key)) {
      outer[key] = flat[key];
    } else {
      inner[key] = flat[key];
    }
  }

  const radius = flat.borderRadius ?? 999;
  outer.borderRadius = radius;

  return (
    <View style={[styles.outer, outer]}>
      <View
        style={[
          styles.inner,
          {
            borderRadius: radius,
            flex: flat.flex ? 1 : undefined,
            width: flat.width ? "100%" : undefined,
            height: flat.height ? "100%" : undefined,
          },
          inner,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    backgroundColor: "#2E3239",
    borderRadius: 999,
    shadowColor: "#3E434D",
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 10,
    ...Platform.select({
      ios: {
        shadowColor: "#3E434D",
        shadowOffset: { width: 5, height: 5 },
        shadowOpacity: 1,
        shadowRadius: 10,
      },
      android: {
        borderWidth: 1.5,
        borderColor: "#1E2125",
      },
    }),
  },
  inner: {
    backgroundColor: "#2E3239",
    borderRadius: 999,
    shadowColor: "#1E2125",
    shadowOffset: { width: -5, height: -5 },
    shadowOpacity: 1,
    shadowRadius: 10,
    width: "100%",
    height: "100%",
  },
});

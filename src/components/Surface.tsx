import React from "react";
import { View, StyleSheet } from "react-native";

export function Surface({ children, style }: any) {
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

  const radius = flat.borderRadius ?? 20;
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
    borderRadius: 20,
    shadowColor: "#1E2125",
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 10,
  },
  inner: {
    backgroundColor: "#2E3239",
    borderRadius: 20,
    shadowColor: "#3E434D",
    shadowOffset: { width: -5, height: -5 },
    shadowOpacity: 1,
    shadowRadius: 10,
    width: "100%",
    height: "100%",
  },
});

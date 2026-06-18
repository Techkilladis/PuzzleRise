import React from "react";
import { View, StyleSheet, Platform } from "react-native";

export function Recess({ children, style }: any) {
  const flatStyle = StyleSheet.flatten(style) || {};

  // Extract layout/positioning styles to apply only to the outer shadow wrapper
  const {
    margin,
    marginHorizontal,
    marginVertical,
    marginTop,
    marginBottom,
    marginLeft,
    marginRight,
    position,
    left,
    top,
    bottom,
    right,
    flex,
    alignSelf,
    width,
    height,
    borderRadius,
    ...innerStyle
  } = flatStyle;

  const outerStyles = {
    margin,
    marginHorizontal,
    marginVertical,
    marginTop,
    marginBottom,
    marginLeft,
    marginRight,
    position,
    left,
    top,
    bottom,
    right,
    flex,
    alignSelf,
    width,
    height,
    borderRadius: borderRadius ?? 999,
  };

  return (
    <View style={[styles.outer, outerStyles]}>
      <View
        style={[
          styles.inner,
          {
            borderRadius: borderRadius ?? 999,
            flex: flex ? 1 : undefined,
            width: width ? "100%" : undefined,
            height: height ? "100%" : undefined,
          },
          innerStyle,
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

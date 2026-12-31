import { View, usePrefs } from "./settings";
import { surface, textColor } from "./settings";
import React from "react";
import { Text, TextInput, Pressable } from "react-native";
import Feather from "@expo/vector-icons/Feather";

export const green = "#076653",
  ink = "#142f2c",
  grey = "#526b66",
  gold = "#ffda91";
export const row = { flexDirection: "row", alignItems: "center", gap: 10 };
export const card = {
  backgroundColor: "white",
  padding: 20,
  borderRadius: 18,
  borderWidth: 1,
  borderColor: "#dce7e3",
  gap: 14,
};
export const iconBox = {
  width: 44,
  height: 44,
  borderRadius: 14,
  alignItems: "center",
  justifyContent: "center",
};
export const T = ({ size = 15, b, color = ink, style, children }) => {
  const { dark, large, translate, lang } = usePrefs();
  size = large && size >= 13 ? Math.round(size * 1.14) : size;
  const value = translate(children);
  return (
    <Text
      style={[
        {
          fontSize: size,
          color: dark ? textColor(color) : color,
          flexShrink: 1,
          ...(lang === 1 && value !== children
            ? { writingDirection: "rtl", textAlign: "right" }
            : {}),
          fontWeight: b ? "700" : "400",
          lineHeight: Math.ceil(size * 1.38),
        },
        style,
      ]}
    >
      {value}
    </Text>
  );
};
export const I = ({ n, c = green, s = 20 }) => {
  const { dark } = usePrefs();
  return <Feather name={n} size={s} color={dark ? textColor(c) : c} />;
};
export function Tap({ on, style, children, label, disabled }) {
  const { dark } = usePrefs();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={on}
      style={({ pressed, hovered }) => [
        dark ? surface(style) : style,
        { opacity: disabled ? 0.5 : pressed ? 0.66 : hovered ? 0.83 : 1 },
      ]}
    >
      {children}
    </Pressable>
  );
}
export function Btn({ on, title, icon, light, accent, disabled }) {
  const { dark } = usePrefs();
  const c = light ? green : accent ? ink : "white";
  return (
    <Tap
      on={on}
      disabled={disabled}
      style={{
        ...row,
        backgroundColor: light
          ? "#e6f4ee"
          : accent
            ? dark
              ? "#87541e"
              : gold
            : green,
        borderRadius: 12,
        paddingHorizontal: 17,
        minHeight: 47,
        justifyContent: "center",
      }}
    >
      <T size={14} b color={c}>
        {title}
      </T>
      {icon && <I n={icon} c={c} s={17} />}
    </Tap>
  );
}
export function Field({ title, value, on, secret, multi, placeholder, mail }) {
  const { dark } = usePrefs();
  return (
    <View style={{ gap: 6 }}>
      <T b size={14}>
        {title}
      </T>
      <TextInput
        accessibilityLabel={title}
        autoCapitalize={mail ? "none" : "sentences"}
        keyboardType={mail ? "email-address" : "default"}
        onChangeText={on}
        value={value}
        placeholder={placeholder}
        placeholderTextColor="#70847e"
        secureTextEntry={secret}
        multiline={multi}
        style={{
          padding: 13,
          borderWidth: 1,
          borderColor: "#cbdcd7",
          backgroundColor: dark ? "#143431" : "#fafcfb",
          borderRadius: 10,
          fontSize: 16,
          color: dark ? "white" : ink,
          minHeight: multi ? 100 : 48,
          textAlignVertical: multi ? "top" : "center",
        }}
      />
    </View>
  );
}

import services from "../services.json";
const colors = [
  ["#dcf3e8", green],
  ["#e3edff", "#325ea1"],
  ["#ffe9dc", "#ac4929"],
  ["#eee8fc", "#67469c"],
  ["#faf0d5", "#886117"],
  ["#fce6ef", "#aa4169"],
  ["#dcf2f5", "#126270"],
  ["#e7eddb", "#4c6c24"],
];
export function Heading({ title, on, action }) {
  return (
    <View style={{ ...row, justifyContent: "space-between" }}>
      <T b size={23} style={{ flex: 1, letterSpacing: -0.5 }}>
        {title}
      </T>
      {on && (
        <Tap style={row} on={on}>
          <T b color={green} size={14}>
            {action}
          </T>
          <I n="arrow-right" s={16} />
        </Tap>
      )}
    </View>
  );
}
export function SymbolBox({ kind }) {
  const [bg, c] = colors[kind % colors.length];
  return (
    <View style={{ ...iconBox, backgroundColor: bg }}>
      <I n={services[kind][1]} c={c} s={22} />
    </View>
  );
}

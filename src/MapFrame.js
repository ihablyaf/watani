import React, { useMemo } from "react";
import { WebView } from "react-native-webview";
export default function MapFrame({ html, onPick }) {
  const source = useMemo(() => ({ html }), [html]);
  return (
    <WebView
      originWhitelist={["*"]}
      scrollEnabled={false}
      nestedScrollEnabled
      source={source}
      onShouldStartLoadWithRequest={(r) =>
        r.url === "about:blank" || r.url.startsWith("data:text/html")
      }
      onMessage={(e) => onPick(e.nativeEvent.data)}
      style={{ flex: 1, backgroundColor: "#bce2df" }}
    />
  );
}

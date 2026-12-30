import React, { useEffect, useRef } from "react";
export default function MapFrame({ html, onPick }) {
  const ref = useRef();
  useEffect(() => {
    const receive = (e) => {
      if (e.source === ref.current?.contentWindow) onPick(e.data?.watani);
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [onPick]);
  return (
    <iframe
      ref={ref}
      sandbox="allow-scripts"
      srcDoc={html}
      title="Carte du Maroc"
      style={{ display: "block", width: "100%", height: "100%", border: 0 }}
    />
  );
}

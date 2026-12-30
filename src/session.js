import { createContext, useContext } from "react";
export const Context = createContext();
export const useApp = () => useContext(Context);
export const refNo = (id) => "WT–" + String(id).padStart(4, "0");

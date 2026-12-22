import { createContext, useContext } from "react";

/** Set when running as a panel inside HA: lets the app open HA's sidebar on phones. */
export const PanelContext = createContext<{ toggleMenu: () => void } | null>(null);
export const usePanel = () => useContext(PanelContext);

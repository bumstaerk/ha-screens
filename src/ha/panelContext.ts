import { createContext, useContext } from "react";

/** Set when running as a panel inside HA. */
export interface Panel {
  /** Opens HA's sidebar (on phones it's hidden). */
  toggleMenu: () => void;
  /** The panel element: what goes full screen in kiosk mode, hiding HA around it. */
  host: HTMLElement;
}

export const PanelContext = createContext<Panel | null>(null);
export const usePanel = () => useContext(PanelContext);

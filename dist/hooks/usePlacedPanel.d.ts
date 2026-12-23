import { type RefObject } from "react";
import { type PanelAlign, type PanelSide, type PlacedPanel } from "../lib/placement";
/** Where an open panel goes, from its anchor's corner; follows scroll, resize and its own size. */
export declare function usePlacedPanel(anchorRef: RefObject<HTMLElement | null>, panelRef: RefObject<HTMLElement | null>, open: boolean, side: PanelSide, align: PanelAlign): PlacedPanel | null;

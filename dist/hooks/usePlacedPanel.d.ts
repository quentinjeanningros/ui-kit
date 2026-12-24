import { type RefObject } from "react";
import { type PanelAlign, type PanelSide, type PlacedPanel } from "../lib/placement";
/**
 * Where an open panel goes, from its anchor's corner; follows scroll, resize and its own size. A
 * new size is placed synchronously: React would render after the paint, one frame too late.
 */
export declare function usePlacedPanel(anchorRef: RefObject<HTMLElement | null>, panelRef: RefObject<HTMLElement | null>, open: boolean, side: PanelSide, align: PanelAlign): PlacedPanel | null;

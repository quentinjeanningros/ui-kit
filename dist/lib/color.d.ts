/** Hue in degrees (0–360), saturation and value (brightness) in 0–1. */
export interface Hsv {
    h: number;
    s: number;
    v: number;
}
/** Accepts "#abc", "abc", "#aabbcc" or "aabbcc"; returns "#aabbcc" or null. */
export declare function normalizeHex(input: string): string | null;
export declare function hexToHsv(hex: string): Hsv;
export declare function hsvToHex({ h, s, v }: Hsv): string;

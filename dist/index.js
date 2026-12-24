import { cloneElement, createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal, flushSync } from "react-dom";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { Calendar as Calendar$1, Check, ChevronDown, ChevronUp, Clock, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from "lucide-react";
// src/lib/cx.ts
/** Join class names, skipping falsy values. */
function cx(...classes) {
	return classes.filter(Boolean).join(" ");
}
// src/lib/merge.ts
/** Joins two refs into one callback ref. */
function mergeRefs(...refs) {
	return (node) => {
		for (const ref of refs) if (typeof ref === "function") ref(node);
		else if (ref) ref.current = node;
	};
}
/** Joins element ids for an aria-describedby, skipping empty ones. */
function joinIds(...ids) {
	return ids.filter(Boolean).join(" ") || void 0;
}
// src/lib/placement.ts
var OPPOSITE = {
	top: "bottom",
	bottom: "top",
	left: "right",
	right: "left"
};
function clamp$1(value, min, max) {
	return Math.max(min, Math.min(value, max));
}
var CROSS = {
	top: ["right", "left"],
	bottom: ["right", "left"],
	left: ["top", "bottom"],
	right: ["top", "bottom"]
};
/**
* Where a floating box of `size` goes next to `anchor`, `gap` away from it and centred on it:
* on the asked side if it fits there, else on the opposite side, else on a side of the other
* axis, else on whichever of the asked side and its opposite has more room. It then shifts to
* stay `margin` inside the viewport, overlapping the anchor only when nothing fits.
*/
function placeFloating(anchor, size, placement, viewport, gap, margin) {
	const room = {
		top: anchor.top,
		bottom: viewport.height - anchor.top - anchor.height,
		left: anchor.left,
		right: viewport.width - anchor.left - anchor.width
	};
	const vertical = (side) => side === "top" || side === "bottom";
	const fits = (side) => room[side] >= (vertical(side) ? size.height : size.width) + gap + margin;
	const opposite = OPPOSITE[placement];
	const side = [
		placement,
		opposite,
		...CROSS[placement]
	].find(fits) ?? (room[opposite] > room[placement] ? opposite : placement);
	const position = vertical(side) ? {
		left: anchor.left + (anchor.width - size.width) / 2,
		top: side === "top" ? anchor.top - gap - size.height : anchor.top + anchor.height + gap
	} : {
		left: side === "left" ? anchor.left - gap - size.width : anchor.left + anchor.width + gap,
		top: anchor.top + (anchor.height - size.height) / 2
	};
	return {
		placement: side,
		left: clamp$1(position.left, margin, viewport.width - margin - size.width),
		top: clamp$1(position.top, margin, viewport.height - margin - size.height)
	};
}
/**
* Where a panel of `size` opens next to `anchor`: below or above it, aligned to its start, end
* or centre. It takes the asked side if it fits, else the other if it fits, else the one with
* more room; the same for the alignment against the left and right edges. It then shifts to stay
* `margin` inside the viewport. The origin is where the anchor's centre sits against the panel,
* on the edge facing the anchor, for the panel to grow from.
*/
function placePanel(anchor, size, side, align, viewport, gap, margin) {
	const roomBelow = viewport.height - anchor.top - anchor.height;
	const room = {
		top: anchor.top,
		bottom: roomBelow
	};
	const need = size.height + gap + margin;
	const other = side === "top" ? "bottom" : "top";
	const opened = room[side] >= need ? side : room[other] >= need || room[other] > room[side] ? other : side;
	const leftFor = (how) => how === "start" ? anchor.left : how === "end" ? anchor.left + anchor.width - size.width : anchor.left + (anchor.width - size.width) / 2;
	const fitsAcross = (how) => leftFor(how) >= margin && leftFor(how) + size.width <= viewport.width - margin;
	const flipped = align === "start" ? "end" : align === "end" ? "start" : align;
	const left = clamp$1(leftFor(fitsAcross(align) || !fitsAcross(flipped) ? align : flipped), margin, viewport.width - margin - size.width);
	return {
		side: opened,
		left,
		top: clamp$1(opened === "top" ? anchor.top - gap - size.height : anchor.top + anchor.height + gap, margin, viewport.height - margin - size.height),
		originX: clamp$1(anchor.left + anchor.width / 2 - left, 0, size.width),
		originY: opened === "top" ? size.height : 0
	};
}
// src/lib/reducedMotion.ts
/** The root's data-motion ("full" or "reduced") wins over the system setting. */
function reducedMotion() {
	const { motion } = document.documentElement.dataset;
	if (motion === "full") return false;
	if (motion === "reduced") return true;
	return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}
// src/components/Tooltip.tsx
/** First hover waits this long. */
var TOOLTIP_DELAY = 400;
/** For this long after a tooltip hides, the next one shows at once. */
var TOOLTIP_GRACE = 300;
/** The hide fade. */
var EXIT = 80;
/** From the trigger, and from the window edge. */
var GAP$1 = 6;
var MARGIN$1 = 8;
var shown = null;
var warm = false;
var coolTimer;
var exitTimer;
var listeners = /* @__PURE__ */ new Set();
function set(next) {
	shown = next;
	for (const listener of listeners) listener();
}
function subscribe(listener) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}
var snapshot = () => shown;
var serverSnapshot = () => null;
function open(id) {
	clearTimeout(coolTimer);
	clearTimeout(exitTimer);
	set({
		id,
		closing: false,
		instant: warm || reducedMotion()
	});
	warm = true;
}
function close(id, now = false) {
	if (shown?.id !== id || shown.closing && !now) return;
	clearTimeout(coolTimer);
	coolTimer = setTimeout(() => {
		warm = false;
	}, 300);
	if (now || reducedMotion()) {
		clearTimeout(exitTimer);
		set(null);
		return;
	}
	set({
		...shown,
		closing: true
	});
	exitTimer = setTimeout(() => set(null), EXIT);
}
/** The one element in the trigger's document that every tooltip is portalled into. */
function tooltipLayer(doc) {
	let layer = doc.body.querySelector(":scope > .uk-tooltip-layer");
	if (!layer) {
		layer = doc.createElement("div");
		layer.className = "uk-tooltip-layer uk:contents";
		doc.body.append(layer);
	}
	return layer;
}
var normalise = (text) => text.trim().replace(/\s+/g, " ").toLowerCase();
/** The name an element gets from its aria-label or its plain text children. */
function nameOf(ariaLabel, children) {
	return ariaLabel ?? (typeof children === "string" ? children : void 0);
}
/**
* Tooltip behaviour for a custom trigger: put `ref` on the element, `describedBy` in its
* `aria-describedby` and render `tooltip` anywhere. Shows after a wait on hover and at once on
* keyboard focus (when the focus ring shows); hides on leave, blur, press, scroll, resize and
* Escape; never shows for touch.
*/
function useTooltip({ label, shortcut, placement = "top", name }) {
	const id = useId();
	const [element, setElement] = useState(null);
	const current = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
	const mine = current?.id === id ? current : null;
	const isOpen = mine !== null && !mine.closing;
	const suppressed = useRef(false);
	const enabled = label.trim() !== "";
	const describes = name === void 0 || normalise(name) !== normalise(label);
	useEffect(() => {
		if (!element || !enabled) return;
		let timer;
		let windowLeft = false;
		const show = () => {
			if (!suppressed.current) open(id);
		};
		const hide = () => {
			clearTimeout(timer);
			close(id);
		};
		const onEnter = (event) => {
			if (event.pointerType === "touch") return;
			clearTimeout(timer);
			if (warm) show();
			else timer = setTimeout(show, 400);
		};
		const onLeave = () => {
			suppressed.current = false;
			hide();
		};
		const onDown = () => {
			suppressed.current = true;
			hide();
		};
		const onFocus = (event) => {
			const windowBack = windowLeft && event.relatedTarget === null;
			windowLeft = false;
			if (!windowBack && element.matches(":focus-visible")) show();
		};
		const onBlur = () => {
			windowLeft = element.ownerDocument.activeElement === element;
			suppressed.current = false;
			hide();
		};
		element.addEventListener("pointerenter", onEnter);
		element.addEventListener("pointerleave", onLeave);
		element.addEventListener("pointerdown", onDown);
		element.addEventListener("focus", onFocus);
		element.addEventListener("blur", onBlur);
		return () => {
			clearTimeout(timer);
			element.removeEventListener("pointerenter", onEnter);
			element.removeEventListener("pointerleave", onLeave);
			element.removeEventListener("pointerdown", onDown);
			element.removeEventListener("focus", onFocus);
			element.removeEventListener("blur", onBlur);
			close(id, true);
		};
	}, [
		element,
		enabled,
		id
	]);
	useEffect(() => {
		if (!isOpen || !element) return;
		const view = element.ownerDocument.defaultView ?? window;
		const onKey = (event) => {
			if (event.key !== "Escape") return;
			event.preventDefault();
			event.stopPropagation();
			suppressed.current = true;
			close(id);
		};
		const onScroll = (event) => {
			if (event.target?.contains(element)) close(id);
		};
		const onResize = () => close(id);
		view.addEventListener("keydown", onKey, true);
		view.addEventListener("scroll", onScroll, true);
		view.addEventListener("resize", onResize);
		return () => {
			view.removeEventListener("keydown", onKey, true);
			view.removeEventListener("scroll", onScroll, true);
			view.removeEventListener("resize", onResize);
		};
	}, [
		isOpen,
		id,
		element
	]);
	const tipId = `${id}tooltip`;
	const tooltip = mine && element && enabled ? createPortal(/* @__PURE__ */ jsx(Bubble, {
		id: tipId,
		anchor: element,
		label,
		shortcut,
		placement,
		closing: mine.closing,
		instant: mine.instant
	}), tooltipLayer(element.ownerDocument)) : null;
	return {
		ref: setElement,
		describedBy: mine && describes ? tipId : void 0,
		tooltip
	};
}
function Bubble({ id, anchor, label, shortcut, placement, closing, instant }) {
	const ref = useRef(null);
	const labelRef = useRef(null);
	const [layout, setLayout] = useState(null);
	useLayoutEffect(() => ref.current?.showPopover?.(), []);
	useLayoutEffect(() => {
		const bubble = ref.current;
		const text = labelRef.current;
		if (!bubble || !text || closing) return;
		const wrap = text.offsetHeight > Number.parseFloat(getComputedStyle(text).lineHeight) * 1.5;
		bubble.toggleAttribute("data-wrap", wrap);
		const box = bubble.getBoundingClientRect();
		const root = anchor.ownerDocument.documentElement;
		const placed = placeFloating(anchor.getBoundingClientRect(), {
			width: box.width,
			height: box.height
		}, placement, {
			width: root.clientWidth,
			height: root.clientHeight
		}, GAP$1, MARGIN$1);
		setLayout({
			...placed,
			wrap
		});
	}, [
		anchor,
		label,
		shortcut,
		placement,
		closing
	]);
	return /* @__PURE__ */ jsxs("div", {
		ref,
		id,
		role: "tooltip",
		popover: "manual",
		dir: anchor.closest("[dir]")?.getAttribute("dir") ?? void 0,
		className: "uk-tooltip",
		"data-placement": layout?.placement ?? placement,
		"data-state": closing ? "closed" : "open",
		"data-instant": instant || void 0,
		"data-wrap": layout?.wrap || void 0,
		style: {
			left: layout?.left ?? 0,
			top: layout?.top ?? 0
		},
		children: [/* @__PURE__ */ jsx("span", {
			ref: labelRef,
			className: "uk-tooltip__label uk:min-w-0 uk:wrap-anywhere",
			children: label
		}), shortcut && /* @__PURE__ */ jsx("kbd", {
			className: "uk-tooltip__shortcut uk:shrink-0 uk:font-mono uk:text-2xs uk:text-text-muted uk:whitespace-nowrap",
			children: shortcut
		})]
	});
}
/**
* A small name tag for a control, often an icon-only one, with an optional shortcut:
* `<Tooltip label="Duplicate" shortcut="Ctrl D"><button …/></Tooltip>`.
*/
function Tooltip({ children, name, ...options }) {
	const { ref, describedBy, tooltip } = useTooltip({
		...options,
		name: name ?? nameOf(children.props["aria-label"], children.props.children)
	});
	const childRef = children.props.ref;
	const merged = useMemo(() => mergeRefs(ref, childRef), [ref, childRef]);
	return /* @__PURE__ */ jsxs(Fragment, { children: [cloneElement(children, {
		ref: merged,
		"aria-describedby": joinIds(children.props["aria-describedby"], describedBy)
	}), tooltip] });
}
// src/components/Button.tsx
/** The button's ref with the tooltip's, and its describedby with the tooltip's id. */
function useButtonTooltip(options, ref, describedBy) {
	const tooltip = useTooltip(options);
	return {
		ref: useMemo(() => mergeRefs(tooltip.ref, ref), [tooltip.ref, ref]),
		describedBy: joinIds(describedBy, tooltip.describedBy),
		tooltip: tooltip.tooltip
	};
}
function Button({ variant = "secondary", block = false, icon, title = "", ref, shortcut, tooltipPlacement, "aria-describedby": describedBy, className, children, type = "button", ...rest }) {
	const tip = useButtonTooltip({
		label: title,
		name: nameOf(rest["aria-label"], children),
		shortcut,
		placement: tooltipPlacement
	}, ref, describedBy);
	return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("button", {
		ref: tip.ref,
		type,
		"aria-describedby": tip.describedBy,
		className: cx("uk-button", `uk-button--${variant}`, block && "uk-button--block", className),
		...rest,
		children: [icon, children]
	}), tip.tooltip] });
}
/** Square button with only an icon. Pass `aria-pressed` for a toggle. */
function IconButton({ label, icon, variant = "ghost", title, ref, shortcut, tooltipPlacement, "aria-describedby": describedBy, className, type = "button", ...rest }) {
	const tip = useButtonTooltip({
		label: title ?? label,
		name: label,
		shortcut,
		placement: tooltipPlacement
	}, ref, describedBy);
	return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("button", {
		ref: tip.ref,
		type,
		"aria-label": label,
		"aria-describedby": tip.describedBy,
		className: cx("uk-button", `uk-button--${variant}`, "uk-button--icon", className),
		...rest,
		children: icon
	}), tip.tooltip] });
}
// src/components/Checkbox.tsx
/**
* On / off / partly on box, on a native checkbox, so Space toggles it and a click anywhere on
* the row does too.
*/
function Checkbox({ label, description, ariaLabel, checked, indeterminate = false, disabled = false, onChange }) {
	const id = useId();
	const labelId = `${id}-label`;
	const descriptionId = `${id}-description`;
	const input = useRef(null);
	const on = checked && !indeterminate;
	useLayoutEffect(() => {
		if (input.current) input.current.indeterminate = indeterminate;
	});
	const box = /* @__PURE__ */ jsxs("span", {
		className: "uk-checkbox",
		"data-checked": on || indeterminate || void 0,
		"data-mixed": indeterminate || void 0,
		children: [/* @__PURE__ */ jsx("input", {
			ref: input,
			id,
			type: "checkbox",
			className: "uk-checkbox__native",
			checked: on,
			"aria-checked": indeterminate ? "mixed" : checked,
			"aria-label": label ? void 0 : ariaLabel,
			"aria-labelledby": label ? labelId : void 0,
			"aria-describedby": label && description ? descriptionId : void 0,
			disabled,
			onChange: (event) => {
				const next = event.currentTarget.checked;
				event.currentTarget.indeterminate = indeterminate;
				onChange(next);
			}
		}), /* @__PURE__ */ jsxs("svg", {
			className: "uk-checkbox__mark",
			viewBox: "0 0 16 16",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ jsx("path", {
				className: "uk-checkbox__tick",
				d: "M3.5 8.2l3 3 6-6.4"
			}), /* @__PURE__ */ jsx("path", {
				className: "uk-checkbox__dash",
				d: "M4.5 8h7"
			})]
		})]
	});
	if (!label) return box;
	return /* @__PURE__ */ jsxs("label", {
		htmlFor: id,
		className: "uk-checkbox-row",
		"aria-disabled": disabled || void 0,
		children: [box, /* @__PURE__ */ jsxs("span", {
			className: "uk-checkbox-row__text",
			children: [/* @__PURE__ */ jsx("span", {
				id: labelId,
				className: "uk-checkbox-row__label",
				children: label
			}), description && /* @__PURE__ */ jsx("span", {
				id: descriptionId,
				className: "uk-checkbox-row__description",
				children: description
			})]
		})]
	});
}
// src/hooks/useDismiss.ts
var openLayers = /* @__PURE__ */ new Set();
/** True when another open layer sits inside this one, e.g. a popover in a popover. */
function hasOpenChild(ref) {
	for (const other of openLayers) if (other !== ref && other.current && ref.current?.contains(other.current)) return true;
	return false;
}
/**
* Close a popover-like element on outside pointer press or Escape, while `active`.
* Escape only closes the innermost open layer, so nested popovers close one at a time.
*/
function useDismiss(ref, onDismiss, active) {
	useEffect(() => {
		if (!active) return;
		const onPointerDown = (event) => {
			if (event.target instanceof Node && !ref.current?.contains(event.target)) onDismiss();
		};
		const onKeyDown = (event) => {
			if (event.key === "Escape" && !hasOpenChild(ref)) onDismiss();
		};
		openLayers.add(ref);
		document.addEventListener("pointerdown", onPointerDown);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			openLayers.delete(ref);
			document.removeEventListener("pointerdown", onPointerDown);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [
		ref,
		onDismiss,
		active
	]);
}
// src/lib/color.ts
/** Accepts "#abc", "abc", "#aabbcc" or "aabbcc"; returns "#aabbcc" or null. */
function normalizeHex(input) {
	const raw = input.trim().replace(/^#/, "").toLowerCase();
	if (/^[0-9a-f]{3}$/.test(raw)) return `#${[...raw].map((digit) => digit + digit).join("")}`;
	return /^[0-9a-f]{6}$/.test(raw) ? `#${raw}` : null;
}
function hexToHsv(hex) {
	const value = Number.parseInt((normalizeHex(hex) ?? "#000000").slice(1), 16);
	const r = (value >> 16 & 255) / 255;
	const g = (value >> 8 & 255) / 255;
	const b = (value & 255) / 255;
	const max = Math.max(r, g, b);
	const delta = max - Math.min(r, g, b);
	let h = 0;
	if (delta > 0) {
		if (max === r) h = (g - b) / delta % 6;
		else if (max === g) h = (b - r) / delta + 2;
		else h = (r - g) / delta + 4;
		h = (h * 60 + 360) % 360;
	}
	return {
		h,
		s: max === 0 ? 0 : delta / max,
		v: max
	};
}
function hsvToHex({ h, s, v }) {
	const channel = (n) => {
		const k = (n + h / 60) % 6;
		const value = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
		return Math.round(value * 255).toString(16).padStart(2, "0");
	};
	return `#${channel(5)}${channel(3)}${channel(1)}`;
}
// src/lib/math.ts
function clamp(value, min, max) {
	return Math.min(max, Math.max(min, value));
}
/** Number of decimals in a step, e.g. 0.01 → 2, 5 → 0. */
function decimalsOf(step) {
	const [, fraction = ""] = String(step).split(".");
	return fraction.length;
}
/** Snap `value` to the grid `origin + k * step`, without float noise. */
function roundToStep(value, step, origin = 0) {
	const snapped = origin + Math.round((value - origin) / step) * step;
	return Number(snapped.toFixed(decimalsOf(step)));
}
// src/components/ColorPicker.tsx
/** Neutral basics and a spread of hues. Apps pass their own palette through `swatches`. */
var DEFAULT_SWATCHES = [
	"#000000",
	"#404040",
	"#9a9a9a",
	"#ffffff",
	"#e5322d",
	"#ff8a00",
	"#ffcc00",
	"#2fbf71",
	"#2f6fe4",
	"#7b3fe4"
];
/**
* Saturation/brightness area, hue bar, hex input and swatches. No alpha.
* HSV is kept locally: converting grays back from hex would lose the hue.
*/
function ColorPicker({ value, onChange, swatches = DEFAULT_SWATCHES, id }) {
	const [hsv, setHsv] = useState(() => hexToHsv(value));
	const [seenValue, setSeenValue] = useState(value);
	if (value !== seenValue) {
		setSeenValue(value);
		if (value.toLowerCase() !== hsvToHex(hsv)) setHsv(hexToHsv(value));
	}
	const update = (next) => {
		setHsv(next);
		const hex = hsvToHex(next);
		if (hex !== value.toLowerCase()) onChange(hex);
	};
	const fromArea = (event) => {
		const box = event.currentTarget.getBoundingClientRect();
		update({
			...hsv,
			s: clamp((event.clientX - box.left) / box.width, 0, 1),
			v: 1 - clamp((event.clientY - box.top) / box.height, 0, 1)
		});
	};
	const fromHue = (event) => {
		const box = event.currentTarget.getBoundingClientRect();
		update({
			...hsv,
			h: clamp((event.clientX - box.left) / box.width, 0, 1) * 360
		});
	};
	const onAreaKey = (event) => {
		const step = event.shiftKey ? .1 : .01;
		const move = {
			ArrowLeft: { s: clamp(hsv.s - step, 0, 1) },
			ArrowRight: { s: clamp(hsv.s + step, 0, 1) },
			ArrowDown: { v: clamp(hsv.v - step, 0, 1) },
			ArrowUp: { v: clamp(hsv.v + step, 0, 1) }
		}[event.key];
		if (!move) return;
		event.preventDefault();
		update({
			...hsv,
			...move
		});
	};
	const onHueKey = (event) => {
		const step = event.shiftKey ? 10 : 1;
		const delta = {
			ArrowLeft: -step,
			ArrowDown: -step,
			ArrowRight: step,
			ArrowUp: step
		}[event.key];
		if (delta === void 0) return;
		event.preventDefault();
		update({
			...hsv,
			h: (hsv.h + delta + 360) % 360
		});
	};
	const capture = (event) => {
		if (event.button !== 0) return false;
		event.currentTarget.setPointerCapture?.(event.pointerId);
		return true;
	};
	const captured = (event) => event.currentTarget.hasPointerCapture?.(event.pointerId) ?? false;
	const current = hsvToHex(hsv);
	const pureHue = hsvToHex({
		h: hsv.h,
		s: 1,
		v: 1
	});
	return /* @__PURE__ */ jsxs("div", {
		id,
		className: "uk-picker",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "uk-picker__area",
				style: { backgroundColor: pureHue },
				role: "slider",
				tabIndex: 0,
				"aria-label": "Saturation and brightness",
				"aria-valuemin": 0,
				"aria-valuemax": 100,
				"aria-valuenow": Math.round(hsv.s * 100),
				"aria-valuetext": `saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`,
				onPointerDown: (event) => {
					if (capture(event)) fromArea(event);
				},
				onPointerMove: (event) => {
					if (captured(event)) fromArea(event);
				},
				onKeyDown: onAreaKey,
				children: /* @__PURE__ */ jsx("span", {
					className: "uk-picker__thumb",
					style: {
						left: `${hsv.s * 100}%`,
						top: `${(1 - hsv.v) * 100}%`,
						background: current
					}
				})
			}),
			/* @__PURE__ */ jsx("div", {
				className: "uk-picker__hue",
				role: "slider",
				tabIndex: 0,
				"aria-label": "Hue",
				"aria-valuemin": 0,
				"aria-valuemax": 360,
				"aria-valuenow": Math.round(hsv.h),
				"aria-valuetext": `${Math.round(hsv.h)} degrees`,
				onPointerDown: (event) => {
					if (capture(event)) fromHue(event);
				},
				onPointerMove: (event) => {
					if (captured(event)) fromHue(event);
				},
				onKeyDown: onHueKey,
				children: /* @__PURE__ */ jsx("span", {
					className: "uk-picker__thumb",
					style: {
						left: `${hsv.h / 360 * 100}%`,
						background: pureHue
					}
				})
			}),
			/* @__PURE__ */ jsx(HexInput, {
				value: current,
				onCommit: (hex) => update(hexToHsv(hex))
			}, current),
			swatches.length > 0 && /* @__PURE__ */ jsx("div", {
				className: "uk-picker__swatches uk:grid uk:grid-cols-[repeat(10,1fr)] uk:gap-1",
				children: swatches.map((swatch) => /* @__PURE__ */ jsx(Tooltip, {
					label: swatch,
					children: /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "uk-picker__swatch",
						style: { background: swatch },
						"aria-label": swatch,
						"aria-pressed": swatch.toLowerCase() === current,
						onClick: () => update(hexToHsv(swatch))
					})
				}, swatch))
			})
		]
	});
}
/** Hex text field: commits on Enter or blur, reverts if the text is not a color. */
function HexInput({ value, onCommit }) {
	const [draft, setDraft] = useState(value.slice(1));
	const commit = () => {
		const hex = normalizeHex(draft);
		setDraft((hex ?? value).slice(1));
		if (hex) onCommit(hex);
	};
	return /* @__PURE__ */ jsxs("label", {
		className: "uk-picker__hex",
		children: [/* @__PURE__ */ jsx("span", {
			className: "uk-picker__hex-label uk:font-mono uk:text-xs uk:text-text-subtle",
			children: "#"
		}), /* @__PURE__ */ jsx("input", {
			className: "uk-picker__hex-input",
			"aria-label": "Hex color",
			value: draft,
			maxLength: 7,
			spellCheck: false,
			onChange: (event) => setDraft(event.currentTarget.value),
			onBlur: commit,
			onKeyDown: (event) => {
				if (event.key === "Enter") commit();
			}
		})]
	});
}
// src/components/ColorField.tsx
/** Color row; clicking it unfolds the color picker right below. */
function ColorField({ label, value, swatches, disabled = false, onChange }) {
	const [open, setOpen] = useState(false);
	const wrapperRef = useRef(null);
	const rowRef = useRef(null);
	const pickerId = useId();
	useDismiss(wrapperRef, useCallback(() => {
		if (wrapperRef.current?.contains(document.activeElement)) rowRef.current?.focus();
		setOpen(false);
	}, []), open);
	return /* @__PURE__ */ jsxs("div", {
		ref: wrapperRef,
		className: "uk-color uk:flex uk:flex-col uk:gap-1",
		children: [/* @__PURE__ */ jsxs("button", {
			ref: rowRef,
			type: "button",
			className: "uk-row uk-color__row uk:w-full",
			"aria-expanded": open,
			"aria-controls": open ? pickerId : void 0,
			disabled,
			"aria-disabled": disabled || void 0,
			onClick: () => setOpen((current) => !current),
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "uk-row__label",
					children: label
				}),
				/* @__PURE__ */ jsx("span", {
					className: "uk-row__value",
					children: value
				}),
				/* @__PURE__ */ jsx("span", {
					className: "uk-color__swatch",
					style: { background: value }
				})
			]
		}), open && !disabled && /* @__PURE__ */ jsx(ColorPicker, {
			id: pickerId,
			value,
			swatches,
			onChange
		})]
	});
}
// src/lib/days.ts
var DAY_MS$1 = 864e5;
/** The calendar runs from year 1000 to 2999. */
var FIRST_YEAR = 1e3;
var LAST_YEAR = 2999;
function dayOf(year, month, date) {
	return Date.UTC(year, month - 1, date) / DAY_MS$1;
}
var FIRST_DAY = dayOf(FIRST_YEAR, 1, 1);
var LAST_DAY = dayOf(LAST_YEAR, 12, 31);
/** The day's midnight in UTC, for the Intl formats, which all run in UTC. */
function dayToUtc(day) {
	return day * DAY_MS$1;
}
function utcToDay(ms) {
	return Math.floor(ms / DAY_MS$1);
}
function yearOf(day) {
	return new Date(dayToUtc(day)).getUTCFullYear();
}
function dateOf(day) {
	return new Date(dayToUtc(day)).getUTCDate();
}
function monthOf(day) {
	return yearOf(day) * 12 + new Date(dayToUtc(day)).getUTCMonth();
}
function startOfMonth(month) {
	return dayOf(Math.floor(month / 12), month % 12 + 1, 1);
}
/** Same date `count` months away, or the month's last day when it has no such date. */
function addMonths(day, count) {
	const start = startOfMonth(monthOf(day) + count);
	const last = startOfMonth(monthOf(day) + count + 1) - 1;
	return Math.min(start + dateOf(day) - 1, last);
}
/** 0 for Sunday to 6 for Saturday. */
function weekdayOf(day) {
	return ((day + 4) % 7 + 7) % 7;
}
/** The day `weekStart` falls on in the week of `day`. */
function startOfWeek(day, weekStart) {
	return day - (weekdayOf(day) - weekStart + 7) % 7;
}
/** The day, or undefined for one that does not exist or is out of the calendar's years. */
function realDay(year, month, date) {
	if (year < 1e3 || year > 2999) return void 0;
	if (month < 1 || month > 12 || date < 1) return void 0;
	const day = dayOf(year, month, date);
	return dateOf(day) === date ? day : void 0;
}
/** Reads "2026-12-24"; undefined for anything else. */
function parseIsoDay(iso) {
	const match = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	return match ? realDay(Number(match[1]), Number(match[2]), Number(match[3])) : void 0;
}
function toIsoDay(day) {
	return new Date(dayToUtc(day)).toISOString().slice(0, 10);
}
/** Reads "08:30" as minutes since midnight; undefined for anything else. */
function parseIsoTime(iso) {
	const match = iso?.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
	return match ? Number(match[1]) * 60 + Number(match[2]) : void 0;
}
function toIsoTime(minutes) {
	const pad = (value) => String(value).padStart(2, "0");
	return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}
// src/lib/dateLocale.ts
var UTC = {
	timeZone: "UTC",
	calendar: "gregory",
	numberingSystem: "latn"
};
var MONDAY = 1;
function capital(text, tag) {
	return text.charAt(0).toLocaleUpperCase(tag) + text.slice(1);
}
function weekStartOf(tag) {
	const locale = new Intl.Locale(tag);
	return ((locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? MONDAY) % 7;
}
function create(asked) {
	const format = (options) => new Intl.DateTimeFormat(asked, {
		...options,
		...UTC
	});
	const { locale: tag, hourCycle } = format({ hour: "numeric" }).resolvedOptions();
	const names = (options, days) => {
		const { format: write } = format(options);
		return days.map((day) => write(dayToUtc(day)));
	};
	const monthStarts = Array.from({ length: 12 }, (_, month) => startOfMonth(24312 + month));
	const sundayOn = Array.from({ length: 7 }, (_, index) => index + 3);
	const ymd = {
		year: "numeric",
		month: "long",
		day: "numeric"
	};
	const short = format({
		...ymd,
		month: "short",
		weekday: "short"
	});
	const long = format({
		...ymd,
		weekday: "long"
	});
	const monthYear = format({
		year: "numeric",
		month: "long"
	});
	const order = format({
		...ymd,
		month: "numeric"
	}).formatToParts(0).map(({ type }) => type);
	const relative = new Intl.RelativeTimeFormat(tag, { numeric: "auto" });
	const ampm = format({
		hour: "numeric",
		hour12: true
	});
	const half = (hour) => ampm.formatToParts(hour * 36e5).find(({ type }) => type === "dayPeriod")?.value ?? "";
	const clocks = {
		12: format({
			hour: "numeric",
			minute: "2-digit",
			hourCycle: "h12"
		}),
		24: format({
			hour: "2-digit",
			minute: "2-digit",
			hourCycle: "h23"
		})
	};
	const shared = {
		dayFirst: order.indexOf("day") < order.indexOf("month"),
		months: names({ month: "long" }, monthStarts),
		shortMonths: names({ month: "short" }, monthStarts),
		weekdays: names({ weekday: "long" }, sundayOn),
		shortWeekdays: names({ weekday: "short" }, sundayOn),
		near: [
			relative.format(-1, "day"),
			relative.format(0, "day"),
			relative.format(1, "day")
		],
		today: capital(relative.format(0, "day"), tag),
		halves: [half(0), half(12)],
		day: (day) => short.format(dayToUtc(day)).replaceAll(",", ""),
		longDay: (day) => long.format(dayToUtc(day)),
		monthYear: (day) => capital(monthYear.format(dayToUtc(day)), tag)
	};
	const localWeekStart = weekStartOf(tag);
	const localHours = hourCycle === "h11" || hourCycle === "h12" ? 12 : 24;
	return ({ weekStart = localWeekStart, hours = localHours }) => ({
		...shared,
		weekStart,
		hours,
		time: (minutes) => clocks[hours].format(minutes * 6e4).replace(/\s/g, " ")
	});
}
var known = /* @__PURE__ */ new Map();
function dateLocale(options) {
	let make = known.get(options.locale);
	if (!make) {
		make = create(options.locale);
		known.set(options.locale, make);
	}
	return make(options);
}
// src/lib/typedDate.ts
var english = dateLocale({ locale: "en" });
function plain(text) {
	return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
/** Index of the name `word` is the start of, in the locale's language then in English. */
function find(word, ...lists) {
	for (const names of lists) {
		const index = names.findIndex((name) => plain(name).startsWith(word));
		if (index >= 0) return index;
	}
}
function fullYear(typed, today) {
	if (typed >= 100) return typed;
	return typed > yearOf(today) % 100 + 20 ? 1900 + typed : 2e3 + typed;
}
/** The day named by a word alone: "tomorrow", "mon" (the next one). */
function namedDay(word, locale, today) {
	const near = find(word, locale.near, english.near);
	if (word.length >= 3 && near !== void 0) return today + near - 1;
	const { weekdays, shortWeekdays } = locale;
	const weekday = find(word, weekdays, shortWeekdays, english.weekdays);
	if (word.length < 2 || weekday === void 0) return void 0;
	return today + (weekday - weekdayOf(today) + 6) % 7 + 1;
}
/**
* Reads a typed date: "24 12", "24 Dec", "24/12/26", "2026-12-24", "24", "tomorrow", "mon", or the
* field's own text edited. Numbers go in the locale's order. Without a year (or a month), it is
* this year's (or month's), or the next one when that falls before `min`.
*/
function parseTypedDate(text, locale, today, min) {
	const typed = plain(text).trim();
	const numbers = (typed.match(/\d+/g) ?? []).map(Number);
	const words = (typed.match(/\p{L}+/gu) ?? []).filter((word) => word.length >= 3);
	if (numbers.length === 0) return typed ? namedDay(typed, locale, today) : void 0;
	if (numbers.length > 3) return void 0;
	const named = words.map((word) => find(word, locale.months, locale.shortMonths, english.months)).filter((month) => month !== void 0).at(-1);
	const yearFirst = (numbers[0] ?? 0) >= 1e3;
	if (yearFirst) numbers.push(numbers.shift() ?? 0);
	if (named !== void 0) {
		const [date = 0, year] = numbers;
		return numbers.length > 2 ? void 0 : nearest(date, named + 1, year);
	}
	const [first = 0, second, year] = numbers;
	if (second === void 0) {
		const month = monthOf(today);
		const inMonth = (index) => realDay(Math.floor(index / 12), index % 12 + 1, first);
		const day = inMonth(month);
		return min !== void 0 && (day === void 0 || day < min) ? inMonth(month + 1) : day;
	}
	return locale.dayFirst && !yearFirst ? nearest(first, second, year) : nearest(second, first, year);
	function nearest(date, month, year) {
		if (year !== void 0) return realDay(fullYear(year, today), month, date);
		const day = realDay(yearOf(today), month, date);
		return min !== void 0 && (day === void 0 || day < min) ? realDay(yearOf(today) + 1, month, date) : day;
	}
}
/** Reads a typed time as minutes since midnight: "8", "8:30", "0830", "8h30", "8.30 pm", "오후 8:30". */
function parseTypedTime(text, locale) {
	const match = plain(text).replace(/\s+/g, " ").trim().replace(/^(\D+)(\d.*)$/, "$2 $1").trim().match(/^(\d{1,2})(?: ?[:.h] ?(\d{2})|(\d{2})| ?h)? ?(\D*)$/);
	if (!match) return void 0;
	const hour = Number(match[1]);
	const minute = Number(match[2] ?? match[3] ?? 0);
	const word = (match[4] ?? "").replaceAll(".", "");
	const half = word ? find(word, locale.halves, english.halves) : void 0;
	if (word && half === void 0) return void 0;
	if (minute > 59 || hour > 23 || word && (hour < 1 || hour > 12)) return void 0;
	return (half === void 0 ? hour : hour % 12 + half * 12) * 60 + minute;
}
/**
* Reads a date, a time, or both: "24 Dec 8:30", "tomorrow 8pm", "Thu 24 Dec 2026 · 08:00". What is
* not typed is left out; undefined when a part cannot be read.
*/
function parseTypedDateTime(text, locale, today, min) {
	const typed = text.replace(/\(.*?\)/g, "").trim();
	const at = typed.includes("·") ? typed.indexOf("·") : typed.search(/(?:^|\s)\d{1,2}(?:\s?[:h]\s?\d{2}|\s?h|\s?[ap]\.?m\.?)(?:\s?\D{1,6})?$/i);
	const datePart = (at < 0 ? typed : typed.slice(0, at)).trim();
	const timePart = at < 0 ? "" : typed.slice(at).replace("·", "").trim();
	const day = datePart ? parseTypedDate(datePart, locale, today, min) : void 0;
	const minutes = timePart ? parseTypedTime(timePart, locale) : void 0;
	if (datePart && day === void 0 || timePart && minutes === void 0) return void 0;
	return day === void 0 && minutes === void 0 ? void 0 : {
		day,
		minutes
	};
}
// src/lib/zone.ts
var MINUTE_MS$1 = 6e4;
var DAY_MS = 864e5;
var clocks = /* @__PURE__ */ new Map();
function clockOf(zone) {
	let clock = clocks.get(zone);
	if (!clock) {
		clock = new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn", {
			timeZone: zone,
			hourCycle: "h23",
			year: "numeric",
			month: "numeric",
			day: "numeric",
			hour: "numeric",
			minute: "numeric",
			second: "numeric"
		});
		clocks.set(zone, clock);
	}
	return clock;
}
function systemZone() {
	return new Intl.DateTimeFormat().resolvedOptions().timeZone;
}
/** How far the zone's clocks are ahead of UTC at that instant, in ms. */
function offsetAt(instant, zone) {
	const parts = {};
	for (const { type, value } of clockOf(zone).formatToParts(instant)) parts[type] = Number(value);
	const { year = 0, month = 1, day = 1, hour = 0, minute = 0, second = 0 } = parts;
	return Date.UTC(year, month - 1, day, hour, minute, second) - Math.floor(instant / 1e3) * 1e3;
}
/** What the zone's calendar and clock show at that instant. */
function wallTimeOf(instant, zone) {
	const wall = instant + offsetAt(instant, zone);
	const day = utcToDay(wall);
	return {
		day,
		minutes: Math.floor((wall - dayToUtc(day)) / MINUTE_MS$1)
	};
}
/** The clock of one day in one zone. The offsets on either side of the day tell if it changes. */
function dayClock(day, zone) {
	const midnight = dayToUtc(day);
	const before = offsetAt(midnight - DAY_MS, zone);
	const after = offsetAt(midnight + 2 * DAY_MS, zone);
	const at = (minutes, offset) => midnight + minutes * MINUTE_MS$1 - offset;
	return {
		instants(minutes) {
			if (before === after) return [at(minutes, before)];
			return [before, after].filter((offset) => offsetAt(at(minutes, offset), zone) === offset).map((offset) => at(minutes, offset)).sort((a, b) => a - b);
		},
		afterGap: (minutes) => at(minutes, before)
	};
}
/** "GMT+2", to tell apart the two passes of an hour that comes twice. */
function offsetName(instant, zone) {
	return new Intl.DateTimeFormat("en-US", {
		timeZone: zone,
		timeZoneName: "shortOffset"
	}).formatToParts(instant).find(({ type }) => type === "timeZoneName")?.value ?? "";
}
// src/hooks/useRowWindow.ts
var EXTRA_ROWS = 2;
/**
* A long list that only draws the rows around the ones in view. The box's content is as tall as
* the whole list and each drawn row sits at `row * step`. `scroll-behavior` in the CSS decides
* whether the moves are smooth.
*/
function useRowWindow({ step, view, start }) {
	const [middle, setMiddle] = useState(() => start + Math.floor(view / 2 / step));
	const box = useRef(null);
	const first = useRef(start);
	const goal = useRef(null);
	const reach = Math.ceil(view / 2 / step) + EXTRA_ROWS;
	/** Sets the first position without a scroll animation, whenever the box mounts. */
	const ref = useCallback((node) => {
		box.current = node;
		node?.scrollTo({
			top: first.current * step,
			behavior: "instant"
		});
	}, [step]);
	const scrollTo = (top) => box.current?.scrollTo({ top });
	return {
		ref,
		/** The row in the middle of the box. */
		middle,
		rows: Array.from({ length: reach * 2 + 1 }, (_, index) => middle - reach + index),
		/** The row a running move is going to, so that quick presses add up. */
		goal,
		onScroll: () => {
			const top = box.current?.scrollTop ?? 0;
			setMiddle(Math.floor((top + view / 2) / step));
			if (goal.current !== null && Math.abs(top - goal.current * step) < 1) goal.current = null;
		},
		/** The user's own scroll ends a running move. */
		onWheel: () => {
			goal.current = null;
		},
		/** For a box about to mount: the row it opens on. */
		startAt: (row) => {
			first.current = row;
			setMiddle(row + Math.floor(view / 2 / step));
		},
		/** Moves a row to the top of the box. */
		moveTo: (row) => {
			goal.current = row;
			scrollTo(row * step);
		},
		/** Scrolls just enough to have the row in view, with one more row around it. */
		reveal: (row) => {
			const top = box.current?.scrollTop ?? 0;
			const next = Math.min(Math.max(top, (row + 2) * step - view), (row - 1) * step);
			goal.current = null;
			if (next !== top) scrollTo(next);
		},
		/** Whether the row is whole in the box, once a running move is over. */
		shows: (row) => {
			const top = goal.current === null ? box.current?.scrollTop ?? 0 : goal.current * step;
			return row * step >= top - 1 && (row + 1) * step <= top + view + 1;
		}
	};
}
var QUARTERS = [
	0,
	1,
	2
];
var COLUMNS = [
	0,
	1,
	2,
	3
];
/**
* The months of every year, to jump far; drawn around the years in view.
* A grid by its roles: a real table cannot place its rows one by one.
*/
function CalendarMonths({ list, active, first, locale, onKeyDown, onFocus, onPick }) {
	const activeRow = Math.floor(active / 12) - FIRST_YEAR;
	const lastRow = LAST_YEAR - FIRST_YEAR;
	const rows = [.../* @__PURE__ */ new Set([...list.rows, activeRow])].filter((row) => row >= 0 && row <= lastRow);
	const cell = (month) => {
		const off = month < first;
		const year = Math.floor(month / 12);
		return /* @__PURE__ */ jsx("button", {
			type: "button",
			role: "gridcell",
			className: "uk-calendar__month",
			tabIndex: month === active ? 0 : -1,
			"aria-label": `${locale.months[month % 12]} ${year}`,
			"aria-selected": month === active,
			"aria-disabled": off || void 0,
			onClick: off ? void 0 : () => onPick(month),
			children: locale.shortMonths[month % 12]
		}, month);
	};
	return /* @__PURE__ */ jsx("div", {
		ref: list.ref,
		role: "grid",
		"aria-label": "Months",
		className: "uk-calendar__years",
		onScroll: list.onScroll,
		onWheel: list.onWheel,
		onTouchMove: list.onWheel,
		onKeyDown,
		onFocus,
		children: /* @__PURE__ */ jsx("div", {
			role: "presentation",
			style: { height: (lastRow + 1) * 166 },
			children: rows.map((row) => {
				const year = FIRST_YEAR + row;
				return /* @__PURE__ */ jsxs("div", {
					role: "rowgroup",
					"aria-label": String(year),
					className: "uk-calendar__year",
					style: { top: row * 166 },
					children: [/* @__PURE__ */ jsx("span", {
						className: "uk-calendar__year-name",
						children: year
					}), QUARTERS.map((quarter) => /* @__PURE__ */ jsx("div", {
						role: "row",
						className: "uk-calendar__months",
						children: COLUMNS.map((column) => cell(year * 12 + quarter * 4 + column))
					}, quarter))]
				}, row);
			})
		})
	});
}
var DAYS = [
	0,
	1,
	2,
	3,
	4,
	5,
	6
];
/**
* The days, drawn a few weeks around the ones in view, and the week of the keyboard's day.
* A grid by its roles: a real table cannot place its rows one by one.
*/
function CalendarWeeks({ list, title, origin, month, value, active, activeRow, today, first, locale, onKeyDown, onFocus, onPick }) {
	const lastRow = Math.floor((LAST_DAY - origin) / 7);
	const rows = [.../* @__PURE__ */ new Set([...list.rows, activeRow])].filter((row) => row >= 0 && row <= lastRow);
	const cell = (day) => {
		const off = day < first || day > LAST_DAY;
		return /* @__PURE__ */ jsx("button", {
			type: "button",
			role: "gridcell",
			className: "uk-calendar__day",
			tabIndex: day === active ? 0 : -1,
			"aria-label": locale.longDay(day),
			"aria-selected": day === value,
			"aria-current": day === today ? "date" : void 0,
			"aria-disabled": off || void 0,
			"data-outside": monthOf(day) !== month || void 0,
			onClick: off ? void 0 : () => onPick(day),
			children: dateOf(day)
		}, day);
	};
	return /* @__PURE__ */ jsxs("div", {
		role: "grid",
		"aria-label": title,
		onKeyDown,
		onFocus,
		children: [/* @__PURE__ */ jsx("div", {
			role: "row",
			className: "uk-calendar__weekdays",
			children: DAYS.map((index) => {
				const weekday = (locale.weekStart + index) % 7;
				return /* @__PURE__ */ jsx("span", {
					role: "columnheader",
					"aria-label": locale.weekdays[weekday],
					children: [...locale.shortWeekdays[weekday] ?? ""].slice(0, 2).join("")
				}, weekday);
			})
		}), /* @__PURE__ */ jsx("div", {
			ref: list.ref,
			role: "rowgroup",
			className: "uk-calendar__weeks",
			onScroll: list.onScroll,
			onWheel: list.onWheel,
			onTouchMove: list.onWheel,
			children: /* @__PURE__ */ jsx("div", {
				role: "presentation",
				style: { height: (lastRow + 1) * 38 },
				children: rows.map((row) => /* @__PURE__ */ jsx("div", {
					role: "row",
					className: "uk-calendar__week",
					style: { top: row * 38 },
					children: DAYS.map((index) => cell(origin + row * 7 + index))
				}, row))
			})
		})]
	});
}
// src/components/Calendar.tsx
var FOCUSED = "[role=\"grid\"] [tabindex=\"0\"]";
/** Weeks, or months for a quick jump, that scroll without end under one header. */
function Calendar({ value, shown, today, min, locale, onPick, onToday }) {
	const { weekStart } = locale;
	const first = min ?? FIRST_DAY;
	const origin = startOfWeek(FIRST_DAY, weekStart);
	const weekOf = (day) => Math.floor((day - origin) / 7);
	const monthRow = (month) => weekOf(startOfMonth(month));
	const [active, setActive] = useState(() => clamp(shown, first, LAST_DAY));
	const [jumping, setJumping] = useState(false);
	const weeks = useRowWindow({
		step: 38,
		view: 250,
		start: monthRow(monthOf(active))
	});
	const years = useRowWindow({
		step: 166,
		view: 282,
		start: yearOf(active) - FIRST_YEAR
	});
	const rootRef = useRef(null);
	const focusNext = useRef(false);
	const month = monthOf(clamp(origin + weeks.middle * 7 + 3, FIRST_DAY, LAST_DAY));
	const year = clamp(FIRST_YEAR + years.middle, FIRST_YEAR, LAST_YEAR);
	const title = jumping ? String(year) : locale.monthYear(startOfMonth(month));
	useEffect(() => {
		const day = clamp(shown, first, LAST_DAY);
		setActive(day);
		if (!weeks.shows(weekOf(day))) weeks.moveTo(monthRow(monthOf(day)));
	}, [shown]);
	useLayoutEffect(() => {
		if (!focusNext.current) return;
		focusNext.current = false;
		const cell = rootRef.current?.querySelector(FOCUSED);
		cell?.focus({ preventScroll: true });
		cell?.closest("[role=\"grid\"]")?.scrollIntoView({ block: "nearest" });
	});
	const focusDay = (day) => {
		focusNext.current = true;
		setActive(clamp(day, first, LAST_DAY));
	};
	const reveal = (day) => {
		if (jumping) years.reveal(yearOf(day) - FIRST_YEAR);
		else weeks.reveal(weekOf(day));
	};
	const onDayKey = (event) => {
		const weekFirst = startOfWeek(active, weekStart);
		const months = event.shiftKey ? 12 : 1;
		move(event, {
			ArrowLeft: active - 1,
			ArrowRight: active + 1,
			ArrowUp: active - 7,
			ArrowDown: active + 7,
			Home: weekFirst,
			End: weekFirst + 6,
			PageUp: addMonths(active, -months),
			PageDown: addMonths(active, months)
		}[event.key]);
	};
	const onMonthKey = (event) => {
		const count = {
			ArrowLeft: -1,
			ArrowRight: 1,
			ArrowUp: -4,
			ArrowDown: 4,
			Home: -(monthOf(active) % 12),
			End: 11 - monthOf(active) % 12,
			PageUp: -12,
			PageDown: 12
		}[event.key];
		move(event, count === void 0 ? void 0 : addMonths(active, count));
	};
	function move(event, day) {
		if (day === void 0) return;
		event.preventDefault();
		focusDay(day);
		reveal(clamp(day, first, LAST_DAY));
	}
	const showWeeks = (of) => {
		weeks.startAt(monthRow(of));
		setJumping(false);
	};
	const toggle = () => {
		if (jumping) return showWeeks(month);
		years.startAt(Math.floor(month / 12) - FIRST_YEAR);
		if (monthOf(active) !== month) setActive(clamp(startOfMonth(month), first, LAST_DAY));
		setJumping(true);
	};
	const pickMonth = (picked) => {
		const day = addMonths(active, picked - monthOf(active));
		if (rootRef.current?.querySelector("[role=\"grid\"]")?.contains(document.activeElement)) focusDay(day);
		else setActive(clamp(day, first, LAST_DAY));
		showWeeks(picked);
	};
	const step = (by) => {
		if (jumping) {
			const row = years.goal.current ?? year - 1e3;
			return years.moveTo(clamp(row + by, 0, LAST_YEAR - FIRST_YEAR));
		}
		const goal = weeks.goal.current;
		const from = goal === null ? month : monthOf(origin + goal * 7 + 6);
		weeks.moveTo(monthRow(clamp(from + by, monthOf(FIRST_DAY), monthOf(LAST_DAY))));
	};
	const span = jumping ? "year" : "month";
	return /* @__PURE__ */ jsxs("div", {
		ref: rootRef,
		className: "uk-calendar",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "uk-calendar__header",
			children: [
				/* @__PURE__ */ jsxs(Button, {
					variant: "ghost",
					className: "uk-calendar__title",
					"aria-expanded": jumping,
					"aria-description": jumping ? "Back to the weeks" : "Choose a month",
					onClick: toggle,
					children: [title, jumping ? /* @__PURE__ */ jsx(ChevronUp, {
						size: 14,
						"aria-hidden": true
					}) : /* @__PURE__ */ jsx(ChevronDown, {
						size: 14,
						"aria-hidden": true
					})]
				}),
				!jumping && /* @__PURE__ */ jsx(Button, {
					variant: "ghost",
					className: "uk-calendar__today",
					disabled: today < first,
					onClick: () => {
						weeks.moveTo(monthRow(monthOf(today)));
						setActive(today);
						onToday();
					},
					children: locale.today
				}),
				/* @__PURE__ */ jsx(IconButton, {
					label: `Previous ${span}`,
					icon: /* @__PURE__ */ jsx(ChevronUp, { size: 16 }),
					onClick: () => step(-1)
				}),
				/* @__PURE__ */ jsx(IconButton, {
					label: `Next ${span}`,
					icon: /* @__PURE__ */ jsx(ChevronDown, { size: 16 }),
					onClick: () => step(1)
				})
			]
		}), jumping ? /* @__PURE__ */ jsx(CalendarMonths, {
			list: years,
			active: monthOf(active),
			first: monthOf(first),
			locale,
			onKeyDown: onMonthKey,
			onFocus: () => reveal(active),
			onPick: pickMonth
		}) : /* @__PURE__ */ jsx(CalendarWeeks, {
			list: weeks,
			title,
			origin,
			month,
			value,
			active,
			activeRow: weekOf(active),
			today,
			first,
			locale,
			onKeyDown: onDayKey,
			onFocus: () => reveal(active),
			onPick
		})]
	});
}
// src/hooks/usePlacedPanel.ts
/** From the anchor, and from the window edge. */
var GAP = 8;
var MARGIN = 8;
function samePlacement(a, b) {
	return a !== null && a.side === b.side && a.left === b.left && a.top === b.top && a.originX === b.originX && a.originY === b.originY;
}
/**
* Where an open panel goes, from its anchor's corner; follows scroll, resize and its own size. A
* new size is placed synchronously: React would render after the paint, one frame too late.
*/
function usePlacedPanel(anchorRef, panelRef, open, side, align) {
	const [placed, setPlaced] = useState(null);
	useLayoutEffect(() => {
		const anchor = anchorRef.current;
		const panel = panelRef.current;
		if (!open || !anchor || !panel) return;
		const view = anchor.ownerDocument.defaultView ?? window;
		const place = () => {
			const from = anchor.getBoundingClientRect();
			const root = anchor.ownerDocument.documentElement;
			const next = placePanel(from, {
				width: panel.offsetWidth,
				height: panel.offsetHeight
			}, side, align, {
				width: root.clientWidth,
				height: root.clientHeight
			}, GAP, MARGIN);
			const relative = {
				...next,
				left: next.left - from.left,
				top: next.top - from.top
			};
			setPlaced((current) => samePlacement(current, relative) ? current : relative);
		};
		place();
		const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => flushSync(place));
		observer?.observe(panel);
		observer?.observe(anchor);
		view.addEventListener("resize", place);
		view.addEventListener("scroll", place, true);
		return () => {
			observer?.disconnect();
			view.removeEventListener("resize", place);
			view.removeEventListener("scroll", place, true);
		};
	}, [
		anchorRef,
		panelRef,
		open,
		side,
		align
	]);
	return placed;
}
// src/hooks/useTypedText.ts
/** Text typed over a value: kept apart until Enter or leaving the field confirms it. */
function useTypedText({ read, unreadable, refuse, onCommit }) {
	const [draft, setDraft] = useState(null);
	const [refused, setRefused] = useState();
	const typed = draft === null ? void 0 : read(draft);
	const usable = typed !== void 0 && refuse(typed) === void 0 ? typed : void 0;
	const forget = () => {
		setDraft(null);
		setRefused(void 0);
	};
	/** Takes the typed text; gives the reason when it cannot. */
	const commit = () => {
		if (draft === null) return void 0;
		if (draft.trim() === "") onCommit(null);
		else if (typed === void 0) return unreadable;
		else if (usable === void 0) return refuse(typed);
		else onCommit(usable);
		forget();
	};
	return {
		/** The text being typed, null when none is. */
		draft,
		/** What it means so far, when it can be taken. */
		usable,
		/** Why the confirmed text was not taken. */
		refused,
		type: (text) => {
			setDraft(text);
			setRefused(void 0);
		},
		forget,
		/** For Enter: whether the text was taken. One that is not stays, with its reason. */
		confirm: () => {
			const reason = commit();
			setRefused(reason);
			return reason === void 0;
		},
		/** For leaving the field: text that cannot be taken is dropped. */
		leave: () => {
			commit();
			forget();
		}
	};
}
// src/components/Panel.tsx
/** Floating surface. Position it from the parent. */
function Panel({ raised = false, className, ...rest }) {
	return /* @__PURE__ */ jsx("div", {
		className: cx("uk-panel", raised && "uk-panel--raised", className),
		...rest
	});
}
// src/components/PickerRow.tsx
/** The box of a date or time: an icon, the text to type in and, over a popover, a chevron. */
function PickerRow({ icon, text, typed, mono = false, invalid, open, rowRef, onPress, onType, children, ref, disabled, ...input }) {
	const inputRef = useRef(null);
	return /* @__PURE__ */ jsxs("div", {
		ref: rowRef,
		className: "uk-picker-field__row",
		"data-open": open || void 0,
		"data-invalid": invalid || void 0,
		"aria-disabled": disabled || void 0,
		onMouseDown: (event) => {
			if (event.target !== inputRef.current) event.preventDefault();
		},
		onClick: (event) => {
			if (disabled) return;
			inputRef.current?.focus();
			onPress?.(event.target === inputRef.current);
		},
		children: [
			icon,
			/* @__PURE__ */ jsx("input", {
				ref: mergeRefs(inputRef, ref),
				className: cx("uk-picker-field__input", mono && "uk-picker-field__input--mono"),
				autoComplete: "off",
				spellCheck: false,
				"aria-invalid": invalid || void 0,
				disabled,
				value: typed.draft ?? text,
				onChange: (event) => {
					typed.type(event.currentTarget.value);
					onType?.();
				},
				onBlur: typed.leave,
				...input
			}),
			open !== void 0 && /* @__PURE__ */ jsx(ChevronDown, {
				size: 14,
				className: "uk-picker-field__chevron",
				"aria-hidden": true
			}),
			children
		]
	});
}
// src/components/PickerField.tsx
var PANEL_STOP = "[role=\"grid\"] [tabindex=\"0\"], [role=\"listbox\"]";
/**
* The field shared by the date and time fields: typed by hand, with a popover to pick from. The
* focus stays in the text while the pointer uses the popover; Down moves it in, Escape closes.
*/
function PickerField({ label, icon, text, placeholder, mono, disabled, error, panelLabel, read, unreadable, refuse, onCommit, children }) {
	const [open, setOpen] = useState(false);
	const [entering, setEntering] = useState(false);
	const rootRef = useRef(null);
	const rowRef = useRef(null);
	const inputRef = useRef(null);
	const panelRef = useRef(null);
	const placed = usePlacedPanel(rowRef, panelRef, open, "bottom", "start");
	const typed = useTypedText({
		read,
		unreadable,
		refuse,
		onCommit
	});
	const id = useId();
	const panelId = `${id}-panel`;
	const messageId = `${id}-message`;
	const message = typed.refused ?? error;
	const close = useCallback(() => {
		if (panelRef.current?.contains(document.activeElement)) inputRef.current?.focus();
		setOpen(false);
	}, []);
	useDismiss(rootRef, close, open);
	useEffect(() => {
		if (!open || !entering) return;
		setEntering(false);
		panelRef.current?.querySelector(PANEL_STOP)?.focus({ preventScroll: true });
	}, [open, entering]);
	const take = (value) => {
		typed.forget();
		onCommit(value);
	};
	const onInputKey = (event) => {
		if (event.key === "Escape") typed.forget();
		if (event.key === "ArrowDown") {
			event.preventDefault();
			setOpen(true);
			setEntering(true);
		}
		if (event.key === "Enter" && (open || typed.draft !== null)) {
			event.preventDefault();
			if (typed.confirm()) close();
		}
	};
	/** Digits typed in the popover go to the text: it is selected, so they replace it. */
	const onPanelKey = (event) => {
		if (!/^\d$/.test(event.key) || event.ctrlKey || event.metaKey || event.altKey) return;
		inputRef.current?.focus();
		inputRef.current?.select();
	};
	return /* @__PURE__ */ jsxs("div", {
		ref: rootRef,
		className: "uk-picker-field",
		onBlur: ({ relatedTarget }) => {
			if (relatedTarget && !rootRef.current?.contains(relatedTarget)) setOpen(false);
		},
		children: [/* @__PURE__ */ jsx(PickerRow, {
			rowRef,
			ref: inputRef,
			icon,
			text,
			typed,
			mono,
			invalid: message !== void 0,
			open,
			onPress: (onText) => setOpen(onText || !open),
			onType: () => setOpen(true),
			onKeyDown: onInputKey,
			role: "combobox",
			"aria-label": label,
			"aria-haspopup": "dialog",
			"aria-expanded": open,
			"aria-controls": open ? panelId : void 0,
			"aria-describedby": joinIds(message && messageId),
			disabled,
			placeholder,
			children: open && !disabled && /* @__PURE__ */ jsx(Panel, {
				ref: panelRef,
				raised: true,
				id: panelId,
				className: "uk-popover__panel uk-picker-field__panel",
				role: "dialog",
				"aria-label": panelLabel,
				style: {
					left: placed?.left,
					top: placed?.top,
					transformOrigin: placed ? `${placed.originX}px ${placed.originY}px` : void 0
				},
				onClick: (event) => event.stopPropagation(),
				onKeyDown: onPanelKey,
				children: children(typed.usable, take, close)
			})
		}), message && /* @__PURE__ */ jsx("p", {
			id: messageId,
			className: "uk-picker-field__message",
			role: "alert",
			children: message
		})]
	});
}
// src/components/DateField.tsx
/**
* A day, picked in a calendar whose weeks scroll without end or typed: "24 12", "24 Dec",
* "tomorrow", "mon". Enter confirms, Escape closes; emptying the text gives null.
*/
function DateField({ label, value, min, placeholder = "Pick a date", disabled = false, error, minMessage = "That day has passed.", onChange, ...localeOptions }) {
	const locale = dateLocale(localeOptions);
	const today = wallTimeOf(Date.now(), systemZone()).day;
	const day = parseIsoDay(value);
	const first = parseIsoDay(min);
	const refuse = (picked) => first !== void 0 && picked < first ? minMessage : void 0;
	return /* @__PURE__ */ jsx(PickerField, {
		label,
		icon: /* @__PURE__ */ jsx(Calendar$1, {
			size: 16,
			"aria-hidden": true
		}),
		text: day === void 0 ? "" : locale.day(day),
		placeholder,
		disabled,
		error: error ?? (day === void 0 ? void 0 : refuse(day)),
		panelLabel: `${label}: calendar`,
		read: (typed) => parseTypedDate(typed, locale, today, first),
		unreadable: "Type a date, like 24 Dec.",
		refuse,
		onCommit: (picked) => onChange(picked === null ? null : toIsoDay(picked)),
		children: (typed, take, close) => /* @__PURE__ */ jsx(Calendar, {
			value: typed ?? day,
			shown: typed ?? day ?? today,
			today,
			min: first,
			locale,
			onPick: (picked) => {
				take(picked);
				close();
			},
			onToday: () => take(today)
		})
	});
}
var MINUTE_MS = 6e4;
var STEP_MS = 5 * MINUTE_MS;
function dateTimePlan({ value, min, zone }) {
	const instant = value ? Math.floor(value.getTime() / MINUTE_MS) * MINUTE_MS : void 0;
	const wall = instant === void 0 ? void 0 : wallTimeOf(instant, zone);
	const today = wallTimeOf(Date.now(), zone).day;
	const start = min?.getTime() ?? Number.NEGATIVE_INFINITY;
	const firstDay = min && wallTimeOf(start, zone).day;
	/** The pass of a repeated hour the value is in, kept while the time changes. */
	const pass = wall && instant !== void 0 ? dayClock(wall.day, zone).instants(wall.minutes).indexOf(instant) : 0;
	const instantOf = ({ day, minutes }) => {
		const clock = dayClock(day, zone);
		const passes = clock.instants(minutes);
		const same = passes[pass];
		if (same !== void 0 && same >= start) return same;
		return passes.find((at) => at >= start) ?? passes[0] ?? clock.afterGap(minutes);
	};
	const early = ({ day }) => firstDay !== void 0 && day < firstDay ? "day" : "time";
	const passed = (at) => instantOf(at) < start ? early(at) : void 0;
	const firstBy = (step) => wallTimeOf(Math.ceil(start / step) * step, zone);
	const upcoming = (picked) => {
		if (!passed(picked)) return picked;
		const next = firstBy(STEP_MS);
		return next.day === firstDay ? next : firstBy(MINUTE_MS);
	};
	return {
		zone,
		today,
		start,
		firstDay,
		instant,
		wall,
		shown: wall ?? upcoming({
			day: today,
			minutes: 480
		}),
		instantOf,
		expired: wall && value && value.getTime() < start ? early(wall) : void 0,
		passed,
		upcoming
	};
}
// src/components/SegmentedControl.tsx
/**
* One-of-N choice. Built on native radio inputs, so arrow keys and
* focus order come from the browser.
*/
function SegmentedControl({ label, ariaLabel, "aria-describedby": describedBy, options, value, disabled = false, onChange }) {
	const groupName = useId();
	const labelId = useId();
	const group = /* @__PURE__ */ jsx("div", {
		className: "uk-segmented",
		role: "radiogroup",
		"aria-labelledby": label ? labelId : void 0,
		"aria-label": label ? void 0 : ariaLabel,
		"aria-disabled": disabled || void 0,
		children: options.map((option) => {
			const off = disabled || option.disabled;
			return /* @__PURE__ */ jsxs("label", {
				className: "uk-segmented__option",
				"data-checked": option.value === value || void 0,
				"data-disabled": off || void 0,
				children: [/* @__PURE__ */ jsx("input", {
					type: "radio",
					className: "uk-segmented__native",
					name: groupName,
					checked: option.value === value,
					disabled: off,
					"aria-label": option.ariaLabel,
					"aria-describedby": describedBy,
					onChange: () => onChange(option.value)
				}), option.label]
			}, String(option.value));
		})
	});
	if (!label) return group;
	return /* @__PURE__ */ jsxs("div", {
		className: "uk-row uk-segmented-row",
		"aria-disabled": disabled || void 0,
		children: [/* @__PURE__ */ jsx("span", {
			id: labelId,
			className: "uk-row__label",
			children: label
		}), group]
	});
}
/** The speed of a release is measured over this last moment, so a pause before it means none. */
var SPEED_MS = 100;
/**
* Rows pulled up and down by the mouse, a finger or a pen. The pointer is captured from the press,
* so a quick move cannot leave the column; the browser then aims the click at the column, not at
* the row, which is why a press in place comes through `onPress`. A move with no button down means
* the release was missed, as when a context menu opens over the press: the drag is cancelled.
*/
function useRowDrag({ rowHeight, grab, onPress, onDrag, onDrop, onCancel }) {
	const [dragging, setDragging] = useState(false);
	const drag = useRef(null);
	const rowAt = (state, y) => state.startAt + (state.startY - y) / rowHeight;
	const end = () => {
		drag.current = null;
		setDragging(false);
	};
	const cancel = (event) => {
		if (drag.current?.pointerId !== event.pointerId) return;
		end();
		onCancel();
	};
	return {
		dragging,
		active: () => drag.current !== null,
		pointerProps: {
			onPointerDown: (event) => {
				if (event.button !== 0 || drag.current) return;
				event.currentTarget.setPointerCapture?.(event.pointerId);
				const { at, gliding } = grab();
				drag.current = {
					pointerId: event.pointerId,
					startY: event.clientY,
					pressed: event.target,
					startAt: at,
					moved: gliding,
					trail: [{
						y: event.clientY,
						time: event.timeStamp
					}]
				};
				if (!gliding) return;
				setDragging(true);
				onDrag(at);
			},
			onPointerMove: (event) => {
				const state = drag.current;
				if (state?.pointerId !== event.pointerId) return;
				if (event.buttons === 0) return cancel(event);
				if (!state.moved && Math.abs(event.clientY - state.startY) < 3) return;
				state.moved = true;
				state.trail = state.trail.filter(({ time }) => event.timeStamp - time <= SPEED_MS);
				state.trail.push({
					y: event.clientY,
					time: event.timeStamp
				});
				setDragging(true);
				onDrag(rowAt(state, event.clientY));
			},
			onPointerUp: (event) => {
				const state = drag.current;
				if (state?.pointerId !== event.pointerId) return;
				end();
				if (!state.moved) return onPress(state.pressed);
				const from = state.trail.find(({ time }) => event.timeStamp - time <= SPEED_MS);
				const elapsed = from ? event.timeStamp - from.time : 0;
				const speed = from && elapsed > 0 ? (from.y - event.clientY) / rowHeight / elapsed : 0;
				onDrop(rowAt(state, event.clientY), speed);
			},
			onPointerCancel: cancel,
			/** A row loses a finger's implicit capture to the column as a drag begins: that is no end. */
			onLostPointerCapture: (event) => {
				if (event.target === event.currentTarget) cancel(event);
			}
		}
	};
}
// src/components/TimeColumn.tsx
var ROW_HEIGHT = 36;
/** Two rows show on each side of the chosen one; two more are drawn for the slide. */
var DRAWN_ROWS = 4;
var NEAR = [
	0,
	-1,
	1,
	-2,
	2
];
/** A wheel event after this pause starts a new gesture: it moves one row at once. */
var NOTCH_PAUSE_MS = 150;
/**
* A dropped column goes on for as far as its speed covers in this time. The glide takes 400ms and
* its curve starts 4 times faster than its average, so it starts at the speed of the pointer.
*/
var GLIDE_MS = 100;
var MAX_GLIDE_ROWS = 8;
/** The rows from the old value to the new one, if near enough to slide. */
function rowsTo(value, { valueAt, drop }) {
	return (drop === void 0 ? NEAR : [drop, ...NEAR]).find((offset) => valueAt(offset) === value);
}
/** How far a strip is slid right now, in rows, even in the middle of a transition. */
function slidRows(strip) {
	const y = getComputedStyle(strip).transform.split(/[(,]/).at(-1) ?? "";
	return -(Number.parseFloat(y) || 0) / ROW_HEIGHT;
}
/**
* One scrolling column of a time: the chosen row stays in the middle and the others go round. The
* wheel and the arrows move by row and skip those that are off; a click picks one. A drag moves the
* column freely, and the value once let go: the nearest that is not off to where it glides.
* A row's own click counts only without a pointer (detail 0), as from a screen reader: useRowDrag
* reports the others.
*/
function TimeColumn({ label, value, valueAt, size, format, isOff, onPick }) {
	const id = useId();
	const columnRef = useRef(null);
	const stripRef = useRef(null);
	const travel = useRef({
		px: 0,
		at: 0
	});
	const [drawn, setDrawn] = useState({
		value,
		valueAt,
		turn: 0,
		at: 0
	});
	if (drawn.value !== value) {
		const rows = rowsTo(value, drawn);
		const turn = drawn.turn + (rows ?? 0);
		setDrawn({
			value,
			valueAt,
			turn,
			at: drawn.at === drawn.turn || rows === void 0 ? turn : drawn.at,
			slides: rows === void 0 ? void 0 : rows === drawn.drop ? "glide" : "step"
		});
	}
	const pick = (offset) => {
		const picked = valueAt(offset);
		if (offset !== 0 && picked !== void 0 && !isOff(picked)) onPick(picked);
	};
	/** The rows to the closest value in time that is not off: never past midnight or the hour. */
	const nearest = (rows) => {
		const middle = Math.round(rows);
		const landed = valueAt(middle) ?? value;
		const side = rows < middle ? -1 : 1;
		for (let away = 0; away <= size; away += 1) for (const direction of [side, -side]) {
			const candidate = valueAt(middle + away * direction);
			if (candidate === void 0 || isOff(candidate)) continue;
			if ((candidate - landed) * direction >= 0) return middle + away * direction;
		}
		return 0;
	};
	/** A column that does not go round stops at its ends. */
	const within = (at) => {
		if (valueAt(size) !== void 0) return at;
		const rows = at - drawn.turn;
		return valueAt(Math.sign(rows)) === void 0 ? drawn.turn : drawn.turn + clamp(rows, 1 - size, size - 1);
	};
	const { dragging, active, pointerProps } = useRowDrag({
		rowHeight: ROW_HEIGHT,
		grab: () => {
			const at = stripRef.current ? slidRows(stripRef.current) : drawn.turn;
			return {
				at,
				gliding: drawn.slides === "glide" && Math.abs(at - drawn.turn) > .01
			};
		},
		onPress: (target) => {
			const row = target instanceof Element && target.closest("[data-turn]");
			if (row) pick(Number(row.dataset.turn) - drawn.turn);
		},
		onDrag: (at) => setDrawn((current) => ({
			...current,
			at: within(at)
		})),
		onDrop: (at, speed) => {
			const still = reducedMotion();
			const glide = still ? 0 : clamp(speed * GLIDE_MS, -8, MAX_GLIDE_ROWS);
			const from = within(at);
			const drop = nearest(within(from + glide) - drawn.turn);
			const picked = valueAt(drop);
			const same = picked === value;
			const turn = same ? drawn.turn + drop : drawn.turn;
			setDrawn({
				value,
				valueAt,
				turn,
				at: still ? turn : from,
				drop: same ? void 0 : drop,
				slides: "glide"
			});
			if (picked !== void 0 && !same) onPick(picked);
		},
		onCancel: () => {
			const still = reducedMotion();
			setDrawn((current) => ({
				...current,
				at: still ? current.turn : current.at,
				slides: "glide"
			}));
		}
	});
	/** A slide that ended, or was cut by reduced motion, not one replaced by the next. */
	const settle = () => {
		const strip = stripRef.current;
		if (!strip || Math.abs(slidRows(strip) - drawn.turn) > .01) return;
		setDrawn((current) => ({
			...current,
			at: current.turn
		}));
	};
	const step = (direction) => {
		for (let offset = 1; offset <= size; offset += 1) {
			const next = valueAt(offset * direction);
			if (next === void 0 || next === value) return;
			if (!isOff(next)) return onPick(next);
		}
	};
	const scroll = (px) => {
		travel.current.px += px;
		if (Math.abs(travel.current.px) < ROW_HEIGHT) return;
		const direction = travel.current.px > 0 ? 1 : -1;
		travel.current.px -= direction * ROW_HEIGHT;
		step(direction);
	};
	const onWheel = (event) => {
		event.preventDefault();
		if (event.deltaY === 0 || active()) return;
		const direction = Math.sign(event.deltaY);
		const fresh = event.timeStamp - travel.current.at > NOTCH_PAUSE_MS;
		if (fresh) travel.current.px = 0;
		travel.current.at = event.timeStamp;
		const px = event.deltaMode === 0 ? event.deltaY : direction * ROW_HEIGHT;
		scroll(fresh ? direction * ROW_HEIGHT : clamp(px, -36, ROW_HEIGHT));
	};
	/** React's own wheel events cannot hold the page still. */
	const latestWheel = useRef(onWheel);
	useEffect(() => {
		latestWheel.current = onWheel;
	});
	useEffect(() => {
		const column = columnRef.current;
		const listener = (event) => latestWheel.current(event);
		column?.addEventListener("wheel", listener, { passive: false });
		return () => column?.removeEventListener("wheel", listener);
	}, []);
	const onKeyDown = (event) => {
		if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
		event.preventDefault();
		if (!active()) step(event.key === "ArrowDown" ? 1 : -1);
	};
	const middle = dragging ? Math.round(drawn.at) : drawn.turn;
	const firstRow = Math.min(drawn.turn, Math.floor(drawn.at)) - DRAWN_ROWS;
	const lastRow = Math.max(drawn.turn, Math.ceil(drawn.at)) + DRAWN_ROWS;
	const turns = Array.from({ length: lastRow - firstRow + 1 }, (_, index) => firstRow + index);
	return /* @__PURE__ */ jsx("div", {
		ref: columnRef,
		className: "uk-time__column",
		role: "listbox",
		tabIndex: 0,
		"aria-label": label,
		"aria-activedescendant": `${id}-${drawn.turn}`,
		onKeyDown,
		"data-dragging": dragging || void 0,
		...pointerProps,
		children: /* @__PURE__ */ jsx("div", {
			ref: stripRef,
			role: "presentation",
			className: "uk-time__strip",
			"data-slides": dragging ? void 0 : drawn.slides,
			style: { transform: `translateY(${-(dragging ? drawn.at : drawn.turn) * ROW_HEIGHT}px)` },
			onTransitionEnd: settle,
			onTransitionCancel: settle,
			children: turns.map((turn) => {
				const offset = turn - drawn.turn;
				const row = valueAt(offset);
				if (row === void 0) return null;
				return /* @__PURE__ */ jsx("div", {
					id: `${id}-${turn}`,
					role: "option",
					className: "uk-time__row",
					"aria-selected": offset === 0,
					"aria-disabled": isOff(row) || void 0,
					"data-turn": turn,
					"data-middle": turn === middle || void 0,
					"data-near": Math.abs(turn - middle) === 1 || void 0,
					style: { top: turn * ROW_HEIGHT },
					onClick: ({ detail }) => detail === 0 && pick(offset),
					children: format(row)
				}, turn);
			})
		})
	});
}
// src/components/TimeColumns.tsx
var MINUTE_STEP = 5;
var MINUTES = Array.from({ length: 60 / MINUTE_STEP }, (_, index) => index * MINUTE_STEP);
/** Offered to the minute, when an hour has none of the steps left: from 23:57 on, 57. */
var LAST_MINUTES = [
	56,
	57,
	58,
	59
];
var HOURS = Array.from({ length: 12 }, (_, index) => index);
var wrap = (value, size) => (value % size + size) % size;
/** Rows go round `minutes`, from the one next to a typed minute. */
function minuteAt(minutes, minute, offset) {
	if (offset === 0) return minute;
	const later = minutes.findIndex((candidate) => candidate >= minute);
	const next = later === -1 ? minutes.length : later;
	return minutes[wrap((offset > 0 && minutes[next] !== minute ? next - 1 : next) + offset, minutes.length)] ?? minute;
}
/** Hours, minutes and, on a 12-hour clock, AM or PM, with the chosen row in a band. */
function TimeColumns({ value, isOff, locale, onPick }) {
	const hour = Math.floor(value / 60);
	const minute = value % 60;
	const half = Math.floor(hour / 12);
	const twelve = locale.hours === 12;
	const minuteIn = (of) => [
		minute,
		...MINUTES,
		...LAST_MINUTES
	].find((candidate) => !isOff(of * 60 + candidate));
	const hourIn = (of) => [hour % 12, ...HOURS].map((candidate) => candidate + of * 12).find((candidate) => minuteIn(candidate) !== void 0);
	const pickHour = (picked) => {
		const at = picked === void 0 ? void 0 : minuteIn(picked);
		if (picked !== void 0 && at !== void 0) onPick(picked * 60 + at);
	};
	const free = [...MINUTES, ...LAST_MINUTES].find((candidate) => !isOff(hour * 60 + candidate));
	const minutes = free === void 0 || MINUTES.includes(free) ? MINUTES : [...MINUTES, free];
	const pad = (of) => String(of).padStart(2, "0");
	return /* @__PURE__ */ jsxs("div", {
		className: "uk-time",
		role: "group",
		"aria-label": "Time",
		"data-twelve": twelve || void 0,
		children: [
			/* @__PURE__ */ jsx("div", { className: "uk-time__band" }),
			/* @__PURE__ */ jsx(TimeColumn, {
				label: "Hour",
				value: hour,
				valueAt: (offset) => wrap(hour + offset, 24),
				size: 24,
				format: twelve ? (of) => String(of % 12 || 12) : pad,
				isOff: (of) => minuteIn(of) === void 0,
				onPick: pickHour
			}),
			/* @__PURE__ */ jsx("span", {
				className: "uk-time__colon",
				"aria-hidden": true,
				children: ":"
			}),
			/* @__PURE__ */ jsx(TimeColumn, {
				label: "Minute",
				value: minute,
				valueAt: (offset) => minuteAt(minutes, minute, offset),
				size: minutes.length,
				format: pad,
				isOff: (of) => isOff(hour * 60 + of),
				onPick: (picked) => onPick(hour * 60 + picked)
			}),
			twelve && /* @__PURE__ */ jsx(TimeColumn, {
				label: locale.halves.join(" / "),
				value: half,
				valueAt: (offset) => [0, 1][half + offset],
				size: 2,
				format: (of) => locale.halves[of] ?? "",
				isOff: (of) => hourIn(of) === void 0,
				onPick: (picked) => pickHour(hourIn(picked))
			})
		]
	});
}
// src/components/DateTimePanel.tsx
/**
* Weeks and time side by side, or one above the other when they do not fit. Where the clocks
* change, the hour they skip is off, and the hour they repeat asks which of the two.
*/
function DateTimePanel({ plan, typed, locale, onPick, onPickPass }) {
	const { zone, start, today, upcoming } = plan;
	const { day, minutes } = typed ?? plan.shown;
	const clock = dayClock(day, zone);
	const passes = clock.instants(minutes);
	const pickDay = (picked) => onPick(upcoming({
		day: picked,
		minutes
	}));
	return /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "uk-date-time",
			children: [/* @__PURE__ */ jsx(Calendar, {
				value: (typed ?? plan.wall)?.day,
				shown: day,
				today,
				min: plan.firstDay,
				locale,
				onPick: pickDay,
				onToday: () => pickDay(today)
			}), /* @__PURE__ */ jsx("div", {
				className: "uk-date-time__time",
				children: /* @__PURE__ */ jsx(TimeColumns, {
					value: minutes,
					isOff: (of) => !clock.instants(of).some((candidate) => candidate >= start),
					locale,
					onPick: (picked) => onPick({
						day,
						minutes: picked
					})
				})
			})]
		}),
		passes.length === 0 && /* @__PURE__ */ jsxs("p", {
			className: "uk-date-time__note",
			role: "status",
			children: [
				"The clocks skip ",
				locale.time(minutes),
				" that day: it becomes",
				" ",
				locale.time(wallTimeOf(clock.afterGap(minutes), zone).minutes),
				"."
			]
		}),
		!typed && passes.length > 1 && /* @__PURE__ */ jsxs("div", {
			className: "uk-date-time__note",
			role: "status",
			children: [
				locale.time(minutes),
				" comes twice that day.",
				/* @__PURE__ */ jsx(SegmentedControl, {
					ariaLabel: "Which one",
					value: plan.instant ?? 0,
					options: passes.map((candidate, index) => ({
						value: candidate,
						label: `${index === 0 ? "First" : "Second"}, ${offsetName(candidate, zone)}`,
						disabled: candidate < start
					})),
					onChange: onPickPass
				})
			]
		})
	] });
}
// src/components/DateTimeField.tsx
/**
* A day and a time in one field and one popover: weeks on the left, time on the right. Typed as
* "24 Dec 8:30", "tomorrow 8pm" or a part of it. Where the clocks change, the hour they skip is
* off, and the hour they repeat asks which of the two.
*/
function DateTimeField({ label, value, min, timeZone: zone = systemZone(), placeholder = "Pick a date and time", disabled = false, error, minMessage = "That day has passed.", minTimeMessage = "That time has passed today.", onChange, ...localeOptions }) {
	const locale = dateLocale(localeOptions);
	const plan = dateTimePlan({
		value,
		min,
		zone
	});
	const { wall, today, expired } = plan;
	const messages = {
		day: minMessage,
		time: minTimeMessage
	};
	const refuse = (at) => {
		const passed = plan.passed(at);
		return passed && messages[passed];
	};
	const textOf = ({ day, minutes }) => `${locale.day(day)} · ${locale.time(minutes)}`;
	return /* @__PURE__ */ jsx(PickerField, {
		label,
		icon: /* @__PURE__ */ jsx(Calendar$1, {
			size: 16,
			"aria-hidden": true
		}),
		text: wall ? textOf(wall) : "",
		placeholder,
		disabled,
		error: error ?? (expired && messages[expired]),
		panelLabel: `${label}: calendar and time`,
		read: (typed) => {
			const parts = parseTypedDateTime(typed, locale, today, plan.firstDay);
			const { day = wall?.day ?? today, minutes = wall?.minutes ?? 480 } = parts ?? {};
			return parts && {
				day,
				minutes
			};
		},
		unreadable: "Type a date and time, like 24 Dec 8:30.",
		refuse,
		onCommit: (picked) => onChange(picked && new Date(plan.instantOf(picked))),
		children: (typed, take) => /* @__PURE__ */ jsx(DateTimePanel, {
			plan,
			typed,
			locale,
			onPick: take,
			onPickPass: (picked) => onChange(new Date(picked))
		})
	});
}
// src/components/DateTimePicker.tsx
var DAY_STOP = "[role=\"grid\"] [tabindex=\"0\"]";
var TIME_STOP = "[role=\"listbox\"]";
/**
* A day and a time picked in place, always open: two fields to type in, over the weeks and the
* time. Typing moves the picker, and Enter or leaving the field confirms; emptied text comes back.
* It is as wide as its parent, with the time below the weeks when that is narrow.
*/
function DateTimePicker({ label, value, min, timeZone: zone = systemZone(), disabled = false, error, minMessage = "That day has passed.", minTimeMessage = "That time has passed today.", onChange, ...localeOptions }) {
	const locale = dateLocale(localeOptions);
	const plan = dateTimePlan({
		value,
		min,
		zone
	});
	const { wall, shown, today, firstDay, expired } = plan;
	const messages = {
		day: minMessage,
		time: minTimeMessage
	};
	const messageId = `${useId()}-message`;
	const dateRef = useRef(null);
	const timeRef = useRef(null);
	const boxRef = useRef(null);
	const change = (picked) => onChange(new Date(plan.instantOf(picked)));
	const withDay = (day) => plan.upcoming({
		day,
		minutes: shown.minutes
	});
	const withTime = (minutes) => ({
		day: shown.day,
		minutes
	});
	const date = useTypedText({
		read: (text) => parseTypedDate(text, locale, today, firstDay),
		unreadable: "Type a date, like 24 Dec.",
		refuse: (day) => firstDay !== void 0 && day < firstDay ? minMessage : void 0,
		onCommit: (day) => {
			if (day !== null) change(withDay(day));
		}
	});
	const time = useTypedText({
		read: (text) => parseTypedTime(text, locale),
		unreadable: "Type a time, like 8:30.",
		refuse: (minutes) => {
			const passed = plan.passed(withTime(minutes));
			return passed && messages[passed];
		},
		onCommit: (minutes) => {
			if (minutes !== null) change(withTime(minutes));
		}
	});
	const typedDay = date.usable === void 0 ? void 0 : withDay(date.usable);
	const typedTime = time.usable === void 0 ? void 0 : withTime(time.usable);
	const refused = date.refused ?? time.refused;
	const message = refused ?? error ?? (expired && messages[expired]);
	const wrong = refused === void 0 && error === void 0 ? expired : void 0;
	const pick = (picked) => {
		date.forget();
		time.forget();
		change(picked);
	};
	/** With text being typed, Enter and Escape are for it, not for the sheet around the picker. */
	const onFieldKey = (typed, stop) => (event) => {
		if (event.key === "ArrowDown") {
			event.preventDefault();
			boxRef.current?.querySelector(stop)?.focus();
		}
		if (typed.draft === null || event.key !== "Enter" && event.key !== "Escape") return;
		event.preventDefault();
		event.stopPropagation();
		if (event.key === "Enter") typed.confirm();
		else typed.forget();
	};
	/** Digits typed in the picker go to the text of that side: it is selected, so they replace it. */
	const onBoxKey = (event) => {
		if (!/^\d$/.test(event.key) || event.ctrlKey || event.metaKey || event.altKey) return;
		const field = event.target instanceof Element && event.target.closest(TIME_STOP) ? timeRef.current : dateRef.current;
		field?.focus();
		field?.select();
	};
	const describedBy = joinIds(message && messageId);
	return /* @__PURE__ */ jsxs("div", {
		className: "uk-date-time-picker",
		role: "group",
		"aria-label": label,
		children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("div", {
			className: "uk-date-time-picker__fields",
			children: [/* @__PURE__ */ jsx(PickerRow, {
				ref: dateRef,
				icon: /* @__PURE__ */ jsx(Calendar$1, {
					size: 16,
					"aria-hidden": true
				}),
				text: wall ? locale.day(wall.day) : "",
				typed: date,
				invalid: Boolean(date.refused ?? error) || wrong === "day",
				disabled,
				placeholder: "Pick a date",
				"aria-label": `${label}: date`,
				"aria-describedby": describedBy,
				onKeyDown: onFieldKey(date, DAY_STOP)
			}), /* @__PURE__ */ jsx(PickerRow, {
				ref: timeRef,
				icon: /* @__PURE__ */ jsx(Clock, {
					size: 16,
					"aria-hidden": true
				}),
				text: wall ? locale.time(wall.minutes) : "",
				typed: time,
				mono: true,
				invalid: Boolean(time.refused ?? error) || wrong === "time",
				disabled,
				placeholder: "Pick a time",
				"aria-label": `${label}: time`,
				"aria-describedby": describedBy,
				onKeyDown: onFieldKey(time, TIME_STOP)
			})]
		}), message && /* @__PURE__ */ jsx("p", {
			id: messageId,
			className: "uk-picker-field__message",
			role: "alert",
			children: message
		})] }), /* @__PURE__ */ jsx("div", {
			ref: boxRef,
			className: "uk-date-time-picker__box",
			inert: disabled,
			onKeyDown: onBoxKey,
			onMouseDown: (event) => event.preventDefault(),
			children: /* @__PURE__ */ jsx(DateTimePanel, {
				plan,
				typed: typedDay ?? typedTime,
				locale,
				onPick: pick,
				onPickPass: (picked) => onChange(new Date(picked))
			})
		})]
	});
}
// src/components/DebugDock.tsx
var NARROW_WINDOW_PX = 600;
var isNarrowWindow = () => window.innerWidth < NARROW_WINDOW_PX;
/**
* Debug panel docked to a side of the window. The page shrinks beside it
* (never under it); collapsed, it leaves a thin rail with the expand button.
* Render one per side.
*/
function DebugDock({ title = "Debug", side = "right", defaultCollapsed, collapsed: controlled, onCollapsedChange, className, children }) {
	const [uncontrolled, setUncontrolled] = useState(defaultCollapsed ?? false);
	const collapsed = controlled ?? uncontrolled;
	const bodyId = useId();
	const startState = useRef(defaultCollapsed);
	useLayoutEffect(() => {
		if (startState.current === void 0 && isNarrowWindow()) setUncontrolled(true);
	}, []);
	useLayoutEffect(() => {
		const root = document.documentElement;
		const attribute = `data-dock-${side}`;
		root.setAttribute(attribute, collapsed ? "collapsed" : "open");
		return () => root.removeAttribute(attribute);
	}, [side, collapsed]);
	useEffect(() => {
		const root = document.documentElement;
		const attribute = `data-dock-${side}-motion`;
		let frame = requestAnimationFrame(() => {
			frame = requestAnimationFrame(() => root.setAttribute(attribute, ""));
		});
		return () => {
			cancelAnimationFrame(frame);
			root.removeAttribute(attribute);
		};
	}, [side]);
	const toggle = () => {
		setUncontrolled(!collapsed);
		onCollapsedChange?.(!collapsed);
	};
	const Icon = collapsed ? side === "right" ? PanelRightOpen : PanelLeftOpen : side === "right" ? PanelRightClose : PanelLeftClose;
	return /* @__PURE__ */ jsxs("aside", {
		className: cx("uk-dock", `uk-dock--${side}`, className),
		"aria-label": title,
		"data-collapsed": collapsed || void 0,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "uk-dock__header",
				children: [/* @__PURE__ */ jsx("h2", {
					className: "uk-dock__title",
					children: title
				}), /* @__PURE__ */ jsx(IconButton, {
					label: collapsed ? `Expand ${title}` : `Collapse ${title}`,
					icon: /* @__PURE__ */ jsx(Icon, { size: 16 }),
					tooltipPlacement: side === "right" ? "left" : "right",
					"aria-expanded": !collapsed,
					"aria-controls": bodyId,
					onClick: toggle
				})]
			}),
			collapsed && /* @__PURE__ */ jsx("span", {
				className: "uk-dock__rail-title",
				"aria-hidden": true,
				children: title
			}),
			/* @__PURE__ */ jsx("div", {
				id: bodyId,
				className: "uk-dock__body",
				hidden: collapsed,
				children
			})
		]
	});
}
// src/components/FieldHint.tsx
/** Small muted mono line under a row, e.g. "2048 × 2048 px". */
function FieldHint({ children }) {
	return /* @__PURE__ */ jsx("p", {
		className: "uk-hint",
		children
	});
}
// src/components/Popover.tsx
var PLACEMENTS = {
	"bottom-start": ["bottom", "start"],
	"bottom-end": ["bottom", "end"],
	top: ["top", "center"]
};
var PopoverContext = createContext(null);
/** Closes the popover the component is in (no-op outside one). */
function usePopoverClose() {
	return useContext(PopoverContext) ?? noop;
}
function noop() {}
var FOCUSABLE = "[role=\"menuitem\"]:not(:disabled), button:not(:disabled), input, select, textarea, [tabindex=\"0\"]";
/**
* A button that opens a floating panel next to it. Closes on outside press,
* Escape, or a MenuItem pick; focus moves into the panel on open and back to
* the trigger on close.
*/
function Popover({ trigger, title, kind = "dialog", placement = "bottom-start", width, className, children }) {
	const [open, setOpen] = useState(false);
	const anchorRef = useRef(null);
	const triggerRef = useRef(null);
	const panelRef = useRef(null);
	const panelId = useId();
	const close = useCallback(() => {
		if (panelRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
		setOpen(false);
	}, []);
	useDismiss(anchorRef, close, open);
	const placed = usePlacedPanel(anchorRef, panelRef, open, ...PLACEMENTS[placement]);
	useEffect(() => {
		if (open) panelRef.current?.querySelector(FOCUSABLE)?.focus();
	}, [open]);
	return /* @__PURE__ */ jsxs("div", {
		ref: anchorRef,
		className: cx("uk-popover uk:relative uk:inline-flex", className),
		children: [trigger({
			ref: triggerRef,
			"aria-expanded": open,
			"aria-haspopup": kind,
			"aria-controls": open ? panelId : void 0,
			onClick: () => setOpen((current) => !current)
		}), open && /* @__PURE__ */ jsxs(Panel, {
			ref: panelRef,
			raised: true,
			id: panelId,
			className: "uk-popover__panel",
			"data-placement": placement,
			"data-side": placed?.side ?? PLACEMENTS[placement][0],
			role: kind === "dialog" ? "dialog" : void 0,
			"aria-label": kind === "dialog" ? title : void 0,
			style: {
				"--uk-popover-width": width ? `${width}px` : void 0,
				left: placed?.left,
				top: placed?.top,
				transformOrigin: placed ? `${placed.originX}px ${placed.originY}px` : void 0
			},
			children: [title && /* @__PURE__ */ jsx("p", {
				className: "uk-popover__title",
				children: title
			}), /* @__PURE__ */ jsx(PopoverContext, {
				value: close,
				children
			})]
		})]
	});
}
// src/components/Menu.tsx
var ITEM = "[role=\"menuitem\"]:not(:disabled)";
/** Moves focus between a menu's items: Up / Down wrap around, Home / End jump. */
function onMenuKey(event) {
	const items = [...event.currentTarget.querySelectorAll(ITEM)];
	if (items.length === 0) return;
	const index = items.indexOf(document.activeElement);
	const last = items.length - 1;
	const target = {
		ArrowDown: index < 0 || index === last ? 0 : index + 1,
		ArrowUp: index <= 0 ? last : index - 1,
		Home: 0,
		End: last
	}[event.key];
	if (target === void 0) return;
	event.preventDefault();
	items[target]?.focus();
}
/** Vertical list of actions, usually inside a Popover with `kind="menu"`. */
function Menu({ label, children }) {
	return /* @__PURE__ */ jsx("div", {
		className: "uk-menu uk:flex uk:flex-col uk:gap-0.5",
		role: "menu",
		"aria-label": label,
		onKeyDown: onMenuKey,
		children
	});
}
function MenuItem({ icon, hint, disabled, current, keepOpen = false, onSelect, children }) {
	const close = usePopoverClose();
	return /* @__PURE__ */ jsxs(Button, {
		variant: "ghost",
		role: "menuitem",
		className: "uk-menu__item",
		icon,
		disabled,
		"aria-current": current || void 0,
		onClick: () => {
			onSelect();
			if (!keepOpen) close();
		},
		children: [
			children,
			hint && /* @__PURE__ */ jsx("span", {
				className: "uk-menu__hint",
				children: hint
			}),
			current && /* @__PURE__ */ jsx(Check, {
				size: 14,
				className: "uk-menu__check",
				"aria-hidden": true
			})
		]
	});
}
/** Small heading between groups of items. */
function MenuLabel({ children }) {
	return /* @__PURE__ */ jsx("div", {
		className: "uk-menu__label",
		role: "presentation",
		children
	});
}
function MenuSeparator() {
	return /* @__PURE__ */ jsx("hr", { className: "uk-menu__separator" });
}
var EDIT_HINT = "Enter to type a value";
/** Value after a scrub of `dx` pixels, unrounded so slow drags accumulate. */
function scrubValue(raw, dx, span, min, max, fine) {
	const speed = fine ? .1 : 1;
	return clamp(raw + dx / span * (max - min) * speed, min, max);
}
/**
* Number editing shared by SliderField, NumberField and ScrubNumber: drag
* horizontally to scrub, click (or Enter) to type, arrows to nudge, Page
* Up/Down for big steps, Home/End for min/max, Escape to cancel typing.
* Spread `targetProps` on the always-mounted focusable element; render an
* input with `inputProps` next to it (never inside it) while `editing`.
* A move with no button down means the release was missed: the drag ends there.
*/
function useNumberScrub({ value, min, max, step = 1, disabled = false, onChange, pixelsPerRange }) {
	const [editing, setEditing] = useState(false);
	const [scrubbing, setScrubbing] = useState(false);
	const drag = useRef(null);
	const targetRef = useRef(null);
	const editDone = useRef(false);
	const formatted = value.toFixed(decimalsOf(step));
	const commit = (next) => {
		const snapped = next >= max ? max : next <= min ? min : clamp(roundToStep(next, step, min), min, max);
		if (snapped !== value) onChange(snapped);
	};
	const startEditing = () => {
		editDone.current = false;
		setEditing(true);
	};
	const finishEditing = (text, refocus) => {
		if (editDone.current) return;
		editDone.current = true;
		if (text !== null) {
			const parsed = Number.parseFloat(text.replace(",", "."));
			if (Number.isFinite(parsed)) commit(parsed);
		}
		setEditing(false);
		if (refocus) targetRef.current?.focus();
	};
	const endDrag = () => {
		drag.current = null;
		setScrubbing(false);
	};
	const cancelDrag = (event) => {
		if (drag.current?.pointerId === event.pointerId) endDrag();
	};
	return {
		editing,
		scrubbing,
		formatted,
		targetProps: {
			ref: targetRef,
			"aria-description": disabled ? void 0 : EDIT_HINT,
			onPointerDown: (event) => {
				if (disabled || editing || event.button !== 0) return;
				if (drag.current && drag.current.pointerId !== event.pointerId) return;
				event.currentTarget.setPointerCapture?.(event.pointerId);
				drag.current = {
					pointerId: event.pointerId,
					lastX: event.clientX,
					travelled: 0,
					raw: value
				};
			},
			onPointerMove: (event) => {
				const state = drag.current;
				if (!state || state.pointerId !== event.pointerId) return;
				if (event.buttons === 0) return endDrag();
				const dx = event.clientX - state.lastX;
				state.lastX = event.clientX;
				state.travelled += Math.abs(dx);
				if (state.travelled < 3) return;
				if (!scrubbing) setScrubbing(true);
				const span = pixelsPerRange ?? (event.currentTarget.offsetWidth || 1);
				state.raw = scrubValue(state.raw, dx, span, min, max, event.shiftKey);
				commit(state.raw);
			},
			onPointerUp: (event) => {
				const state = drag.current;
				if (!state || state.pointerId !== event.pointerId) return;
				endDrag();
				if (state.travelled < 3) startEditing();
			},
			onPointerCancel: cancelDrag,
			onLostPointerCapture: cancelDrag,
			onKeyDown: (event) => {
				if (disabled || editing) return;
				const big = step * 10;
				const nudge = event.shiftKey ? big : step;
				switch (event.key) {
					case "ArrowRight":
					case "ArrowUp":
						commit(value + nudge);
						break;
					case "ArrowLeft":
					case "ArrowDown":
						commit(value - nudge);
						break;
					case "PageUp":
						commit(value + big);
						break;
					case "PageDown":
						commit(value - big);
						break;
					case "Home":
						commit(min);
						break;
					case "End":
						commit(max);
						break;
					case "Enter":
						startEditing();
						break;
					default: return;
				}
				event.preventDefault();
			}
		},
		inputProps: {
			defaultValue: formatted,
			inputMode: min < 0 ? "text" : "decimal",
			onFocus: (event) => event.currentTarget.select(),
			onBlur: (event) => finishEditing(event.currentTarget.value, false),
			onKeyDown: (event) => {
				if (event.key === "Enter") finishEditing(event.currentTarget.value, true);
				if (event.key === "Escape") finishEditing(null, true);
				event.stopPropagation();
			},
			onPointerDown: (event) => event.stopPropagation()
		}
	};
}
// src/lib/valueText.ts
var SPOKEN_UNITS = {
	"°": " degrees",
	"%": "%"
};
/** Value for aria-valuetext: "45 degrees", "64%", "128 px", "1.00 ×". */
function valueText(formatted, unit) {
	if (!unit) return formatted;
	return formatted + (SPOKEN_UNITS[unit] ?? ` ${unit}`);
}
// src/components/NumberField.tsx
/**
* Compact numeric row for values without a meaningful range to fill
* (positions, sizes, angles). Drag sideways to scrub, click to type.
*/
function NumberField({ label, ariaLabel, value, min, max, step = 1, unit, perPixel = step, disabled = false, onChange }) {
	const { editing, scrubbing, formatted, targetProps, inputProps } = useNumberScrub({
		value,
		min,
		max,
		step,
		disabled,
		onChange,
		pixelsPerRange: (max - min) / perPixel
	});
	const name = ariaLabel ?? label;
	return /* @__PURE__ */ jsxs("div", {
		className: "uk-row uk-number",
		"data-editing": editing || void 0,
		"data-active": scrubbing || void 0,
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "uk-row__label",
				"aria-hidden": true,
				children: label
			}),
			!editing && /* @__PURE__ */ jsxs("span", {
				className: "uk-row__value",
				"aria-hidden": true,
				children: [formatted, unit && /* @__PURE__ */ jsx("span", {
					className: "uk-row__unit",
					children: unit
				})]
			}),
			/* @__PURE__ */ jsx(Tooltip, {
				label: name === label ? "" : name,
				children: /* @__PURE__ */ jsx("div", {
					...targetProps,
					className: "uk-row__hit",
					role: "slider",
					tabIndex: disabled ? -1 : 0,
					"aria-label": name,
					"aria-valuemin": min,
					"aria-valuemax": max,
					"aria-valuenow": value,
					"aria-valuetext": valueText(formatted, unit),
					"aria-disabled": disabled || void 0
				})
			}),
			editing && /* @__PURE__ */ jsx("input", {
				...inputProps,
				className: "uk-row__input",
				"aria-label": name,
				autoFocus: true
			})
		]
	});
}
// src/components/ReadoutRow.tsx
/** Read-only row: label, mono value and an optional action on the right. */
function ReadoutRow({ label, value, action }) {
	return /* @__PURE__ */ jsxs("div", {
		className: cx("uk-row", "uk-readout", action !== void 0 && "uk-readout--action"),
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "uk-row__label",
				children: label
			}),
			/* @__PURE__ */ jsx("output", {
				className: "uk-row__value",
				children: value
			}),
			action
		]
	});
}
// src/components/ScrubNumber.tsx
/** Inline number you drag sideways to change (or click to type). */
function ScrubNumber({ label, value, min, max, step = 1, unit, disabled = false, onChange }) {
	const { editing, scrubbing, formatted, targetProps, inputProps } = useNumberScrub({
		value,
		min,
		max,
		step,
		disabled,
		onChange,
		pixelsPerRange: 200
	});
	return /* @__PURE__ */ jsxs("span", {
		className: "uk-scrub",
		"data-editing": editing || void 0,
		"data-active": scrubbing || void 0,
		children: [
			!editing && /* @__PURE__ */ jsx("span", {
				"aria-hidden": true,
				children: formatted
			}),
			/* @__PURE__ */ jsx("span", {
				...targetProps,
				className: "uk-scrub__hit",
				role: "slider",
				tabIndex: disabled ? -1 : 0,
				"aria-label": label,
				"aria-valuemin": min,
				"aria-valuemax": max,
				"aria-valuenow": value,
				"aria-valuetext": valueText(formatted, unit),
				"aria-disabled": disabled || void 0
			}),
			editing && /* @__PURE__ */ jsx("input", {
				...inputProps,
				className: "uk-scrub__input",
				"aria-label": label,
				autoFocus: true
			}),
			unit && /* @__PURE__ */ jsx("span", {
				className: "uk-scrub__unit uk:text-text-subtle",
				"aria-hidden": true,
				children: unit
			})
		]
	});
}
// src/components/Section.tsx
/** Collapsible group of rows with a small title. */
function Section({ title, defaultOpen = true, children }) {
	const [open, setOpen] = useState(defaultOpen);
	const contentId = useId();
	return /* @__PURE__ */ jsxs("section", {
		className: "uk-section",
		"aria-label": title,
		children: [/* @__PURE__ */ jsxs("button", {
			type: "button",
			className: "uk-section__header",
			"aria-expanded": open,
			"aria-controls": contentId,
			onClick: () => setOpen((current) => !current),
			children: [/* @__PURE__ */ jsx("span", {
				className: "uk-section__title",
				children: title
			}), /* @__PURE__ */ jsx(ChevronDown, {
				size: 12,
				className: "uk-section__chevron",
				"aria-hidden": true
			})]
		}), /* @__PURE__ */ jsx("div", {
			id: contentId,
			className: "uk-section__content",
			hidden: !open,
			children
		})]
	});
}
/** Lays fields out two per line, e.g. X / Y and W / H. */
function FieldGrid({ className, ...rest }) {
	return /* @__PURE__ */ jsx("div", {
		className: cx("uk-field-grid uk:grid uk:grid-cols-[1fr_1fr] uk:gap-1", className),
		...rest
	});
}
// src/components/SelectField.tsx
var TYPE_AHEAD_MS = 500;
var PAGE = 10;
/**
* Finds the option the typed letters point to. Repeating one letter cycles
* through the options starting with it; a longer query matches from the
* current option on.
*/
function typeAheadMatch(labels, query, current) {
	const lower = query.toLowerCase();
	const repeated = [...lower].every((char) => char === lower[0]);
	const search = repeated ? lower.slice(0, 1) : lower;
	const start = repeated ? current + 1 : Math.max(current, 0);
	for (let offset = 0; offset < labels.length; offset += 1) {
		const index = (start + offset) % labels.length;
		if (labels[index]?.toLowerCase().startsWith(search)) return index;
	}
}
/**
* Row that opens a list of choices, for choices too long for a segmented
* control. A select-only combobox (WAI-ARIA pattern): focus stays on the row
* while the arrows, Home / End and typed letters move through the list.
*/
function SelectField({ label, "aria-describedby": describedBy, value, options, disabled = false, onChange }) {
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(0);
	const [placement, setPlacement] = useState("bottom");
	const rootRef = useRef(null);
	const triggerRef = useRef(null);
	const listRef = useRef(null);
	const typed = useRef({
		query: "",
		at: 0
	});
	const id = useId();
	const labelId = `${id}-label`;
	const listId = `${id}-list`;
	const optionId = (index) => `${id}-option-${index}`;
	const selected = options.findIndex((option) => option.value === value);
	const last = options.length - 1;
	const close = useCallback(() => {
		setOpen(false);
		triggerRef.current?.focus();
		setTimeout(() => {
			if (document.activeElement === document.body) triggerRef.current?.focus();
		});
	}, []);
	useDismiss(rootRef, close, open);
	useLayoutEffect(() => {
		const root = rootRef.current;
		const list = listRef.current;
		if (!open || !root || !list) return;
		const rect = root.getBoundingClientRect();
		const below = window.innerHeight - rect.bottom;
		setPlacement(below < list.offsetHeight + 8 && rect.top > below ? "top" : "bottom");
	}, [open]);
	useEffect(() => {
		if (open) document.getElementById(optionId(active))?.scrollIntoView?.({ block: "nearest" });
	});
	const openAt = (index) => {
		setActive(Math.min(Math.max(index, 0), last));
		setOpen(true);
	};
	const pick = (index) => {
		const option = options[index];
		if (option && option.value !== value) onChange(option.value);
		close();
	};
	const typeAhead = (char) => {
		const now = Date.now();
		const query = now - typed.current.at < TYPE_AHEAD_MS ? typed.current.query + char : char;
		typed.current = {
			query,
			at: now
		};
		const match = typeAheadMatch(options.map((option) => option.label), query, open ? active : selected);
		if (match !== void 0) openAt(match);
		else if (!open) openAt(selected);
	};
	const onKeyDown = (event) => {
		if (disabled || options.length === 0) return;
		const { key, altKey } = event;
		if (key.length === 1 && key !== " " && !event.ctrlKey && !event.metaKey && !altKey) {
			event.preventDefault();
			typeAhead(key);
			return;
		}
		if (!open) {
			const target = {
				ArrowDown: selected,
				ArrowUp: selected,
				Enter: selected,
				" ": selected,
				Home: 0,
				End: last
			}[key];
			if (target === void 0) return;
			event.preventDefault();
			openAt(target);
			return;
		}
		if (key === "Tab") {
			pick(active);
			return;
		}
		if (key === "Enter" || key === " " || key === "ArrowUp" && altKey) {
			event.preventDefault();
			pick(active);
			return;
		}
		const target = {
			ArrowDown: active + 1,
			ArrowUp: active - 1,
			Home: 0,
			End: last,
			PageDown: active + PAGE,
			PageUp: active - PAGE
		}[key];
		if (target === void 0) return;
		event.preventDefault();
		setActive(Math.min(Math.max(target, 0), last));
	};
	return /* @__PURE__ */ jsxs("div", {
		ref: rootRef,
		className: "uk-row uk-select",
		"data-active": open || void 0,
		children: [
			/* @__PURE__ */ jsx("span", {
				id: labelId,
				className: "uk-row__label",
				children: label
			}),
			/* @__PURE__ */ jsxs("div", {
				ref: triggerRef,
				className: "uk-select__trigger",
				role: "combobox",
				tabIndex: disabled ? -1 : 0,
				"aria-labelledby": labelId,
				"aria-describedby": describedBy,
				"aria-haspopup": "listbox",
				"aria-expanded": open,
				"aria-controls": listId,
				"aria-activedescendant": open ? optionId(active) : void 0,
				"aria-disabled": disabled || void 0,
				onClick: () => {
					if (disabled) return;
					if (open) close();
					else openAt(selected);
				},
				onKeyDown,
				children: [/* @__PURE__ */ jsx("span", {
					className: "uk-select__value uk:pointer-events-none uk:relative uk:truncate uk:font-mono uk:text-text",
					children: options[selected]?.label
				}), /* @__PURE__ */ jsx(ChevronDown, {
					size: 12,
					className: "uk-select__chevron uk:pointer-events-none uk:relative uk:flex-none uk:text-text-subtle",
					"aria-hidden": true
				})]
			}),
			open && /* @__PURE__ */ jsx(Panel, {
				ref: listRef,
				raised: true,
				id: listId,
				className: "uk-select__list",
				role: "listbox",
				"aria-labelledby": labelId,
				"data-placement": placement,
				children: options.map((option, index) => /* @__PURE__ */ jsxs("div", {
					id: optionId(index),
					className: "uk-select__option",
					role: "option",
					"aria-selected": index === selected,
					"data-active": index === active || void 0,
					onMouseDown: (event) => event.preventDefault(),
					onPointerMove: () => setActive(index),
					onClick: () => pick(index),
					children: [/* @__PURE__ */ jsx(Check, {
						size: 14,
						className: "uk-select__check",
						"aria-hidden": true
					}), /* @__PURE__ */ jsx("span", {
						className: "uk-select__option-label uk:truncate",
						children: option.label
					})]
				}, option.value))
			})
		]
	});
}
// src/hooks/useOnScreen.ts
/**
* Whether any of the element is in view, in a page that is itself visible. Without
* IntersectionObserver (an old browser, an app's tests) it counts as in view.
*/
function useOnScreen(ref) {
	const [inView, setInView] = useState(false);
	const [pageVisible, setPageVisible] = useState(true);
	useEffect(() => {
		const element = ref.current;
		if (!element) return;
		if (typeof IntersectionObserver === "undefined") {
			setInView(true);
			return;
		}
		const observer = new IntersectionObserver((entries) => setInView(entries.at(-1)?.isIntersecting ?? false));
		observer.observe(element);
		return () => observer.disconnect();
	}, [ref]);
	useEffect(() => {
		const update = () => setPageVisible(document.visibilityState === "visible");
		update();
		document.addEventListener("visibilitychange", update);
		return () => document.removeEventListener("visibilitychange", update);
	}, []);
	return inView && pageVisible;
}
// src/hooks/useSkeletonPhase.ts
/** How long a load runs, in ms, before its skeleton shows. */
var SKELETON_DELAY = 200;
/** How long, in ms, a skeleton stays once shown. */
var SKELETON_MIN = 300;
/** The fade from the skeleton to the content, in ms (`--duration-fast`). */
var SKELETON_FADE = 120;
function useSkeletonPhase(loading) {
	const [phase, setPhase] = useState(loading ? "waiting" : "done");
	const shownAt = useRef(0);
	if (loading && (phase === "leaving" || phase === "done")) setPhase("waiting");
	if (!loading && phase === "waiting") setPhase("done");
	useEffect(() => {
		if (phase === "shown") shownAt.current = performance.now();
	}, [phase]);
	useEffect(() => {
		const after = (ms, next) => {
			const timer = setTimeout(() => setPhase(next()), ms);
			return () => clearTimeout(timer);
		};
		if (phase === "waiting") return after(200, () => "shown");
		if (phase === "leaving") return after(120, () => "done");
		if (phase === "shown" && !loading) {
			const left = shownAt.current + 300 - performance.now();
			return after(Math.max(0, left), () => reducedMotion() ? "done" : "leaving");
		}
	}, [phase, loading]);
	return phase;
}
// src/components/Skeleton.tsx
var SWEEP = "uk-skeleton-sweep";
/** A bar for one line of text, as tall as a line at the font size around it. */
function SkeletonLine({ width = "100%", className, style, ...rest }) {
	return /* @__PURE__ */ jsx("span", {
		"aria-hidden": "true",
		className: cx("uk-skeleton__line", className),
		style: {
			width,
			...style
		},
		...rest
	});
}
/** A small rounded square for an avatar or an icon. */
function SkeletonAvatar({ size = 22, className, style, ...rest }) {
	return /* @__PURE__ */ jsx("span", {
		"aria-hidden": "true",
		className: cx("uk-skeleton__avatar", className),
		style: {
			width: size,
			height: size,
			...bandHeight(size),
			...style
		},
		...rest
	});
}
/**
* A picture or a page, at the exact size of what comes. In a narrower parent it shrinks and keeps
* its shape, as an image does.
*/
function SkeletonBlock({ width, height, className, style, ...rest }) {
	const size = width === void 0 && height !== void 0 ? {
		width: "100%",
		height
	} : {
		width: width ?? "100%",
		aspectRatio: width && height ? `${width} / ${height}` : "16 / 9"
	};
	return /* @__PURE__ */ jsx("span", {
		"aria-hidden": "true",
		className: cx("uk-skeleton__block", className),
		style: {
			...size,
			...bandHeight(height),
			...style
		},
		...rest
	});
}
/**
* The parts of one loading region, in any layout, with one dithered band sweeping across them.
* The band rests off screen and in a hidden page. `SkeletonGate` brings its own.
*/
function Skeleton({ phase = "shown", className, onAnimationStart, ...rest }) {
	const ref = useRef(null);
	const onScreen = useOnScreen(ref);
	return /* @__PURE__ */ jsx("div", {
		ref,
		"aria-hidden": "true",
		inert: true,
		className: cx("uk-skeleton", className),
		"data-state": phase,
		"data-sweep": onScreen && phase !== "waiting" || void 0,
		onAnimationStart: (event) => {
			joinSweep(event);
			onAnimationStart?.(event);
		},
		...rest
	});
}
/**
* Shows a skeleton while content loads: only after 200 ms, then for at least 300 ms, with a 120 ms
* fade to the content. From the start the skeleton holds its room, so nothing around it moves.
*/
function SkeletonGate({ loading, skeleton, error, className, children, ...rest }) {
	const failed = Boolean(error);
	const phase = useSkeletonPhase(loading && !failed);
	const settled = phase === "leaving" || phase === "done";
	return /* @__PURE__ */ jsxs("div", {
		className: cx("uk-skeleton-gate", className),
		"aria-busy": !settled,
		...rest,
		children: [settled && /* @__PURE__ */ jsx("div", {
			className: "uk-skeleton-gate__content",
			"data-entering": phase === "leaving" || void 0,
			children: failed ? error : children
		}, "content"), phase !== "done" && /* @__PURE__ */ jsx(Skeleton, {
			phase,
			children: skeleton
		}, "skeleton")]
	});
}
function bandHeight(height) {
	return height ? { "--uk-skeleton-height": `${height}px` } : {};
}
/**
* Parts that mount later join the sweep under way: every band runs on the page's own clock. The
* first band to start sets the whole region at once, as each change of a start time costs a style
* pass at the next read.
*/
function joinSweep(event) {
	if (event.animationName !== SWEEP || !(event.target instanceof Element)) return;
	if (sweepsOf(event.target).every((sweep) => sweep.startTime === 0)) return;
	for (const sweep of sweepsOf(event.currentTarget)) sweep.startTime = 0;
}
function sweepsOf(element) {
	return element.getAnimations({ subtree: true }).filter((animation) => animation instanceof CSSAnimation).filter((animation) => animation.animationName === SWEEP);
}
// src/components/SliderField.tsx
/**
* Fill-bar slider: the whole row is the track.
* Drag horizontally to scrub (Shift = fine), click to type a value,
* arrow keys to nudge (Shift = ×10), Page Up/Down for ×10, Home/End for min/max.
*/
function SliderField({ label, value, min, max, step = 1, unit, disabled = false, onChange }) {
	const { editing, scrubbing, formatted, targetProps, inputProps } = useNumberScrub({
		value,
		min,
		max,
		step,
		disabled,
		onChange
	});
	const ratio = max > min ? (clamp(value, min, max) - min) / (max - min) : 0;
	return /* @__PURE__ */ jsxs("div", {
		className: "uk-row uk-slider",
		style: { "--uk-ratio": ratio },
		"data-editing": editing || void 0,
		"data-active": scrubbing || void 0,
		children: [
			/* @__PURE__ */ jsx("span", { className: "uk-slider__fill" }),
			/* @__PURE__ */ jsx("span", {
				className: "uk-row__label",
				"aria-hidden": true,
				children: label
			}),
			!editing && /* @__PURE__ */ jsxs("span", {
				className: "uk-row__value",
				"aria-hidden": true,
				children: [formatted, unit && /* @__PURE__ */ jsx("span", {
					className: "uk-row__unit",
					children: unit
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				...targetProps,
				className: "uk-row__hit",
				role: "slider",
				tabIndex: disabled ? -1 : 0,
				"aria-label": label,
				"aria-valuemin": min,
				"aria-valuemax": max,
				"aria-valuenow": value,
				"aria-valuetext": valueText(formatted, unit),
				"aria-disabled": disabled || void 0
			}),
			editing && /* @__PURE__ */ jsx("input", {
				...inputProps,
				className: "uk-row__input",
				"aria-label": label,
				autoFocus: true
			})
		]
	});
}
// src/components/Switch.tsx
/**
* On / off toggle. Built on a native checkbox with the switch role, so Space
* toggles it and a click on the row's label does too.
*/
function Switch({ label, ariaLabel, "aria-describedby": describedBy, checked, disabled = false, onChange }) {
	const id = useId();
	const track = /* @__PURE__ */ jsxs("span", {
		className: "uk-switch",
		"data-checked": checked || void 0,
		children: [/* @__PURE__ */ jsx("input", {
			id,
			type: "checkbox",
			role: "switch",
			className: "uk-switch__native",
			checked,
			"aria-checked": checked,
			"aria-label": label ? void 0 : ariaLabel,
			"aria-describedby": describedBy,
			disabled,
			onChange: (event) => onChange(event.currentTarget.checked)
		}), /* @__PURE__ */ jsx("span", { className: "uk-switch__thumb" })]
	});
	if (!label) return track;
	return /* @__PURE__ */ jsxs("label", {
		htmlFor: id,
		className: "uk-row uk-switch-row",
		"aria-disabled": disabled || void 0,
		children: [/* @__PURE__ */ jsx("span", {
			className: "uk-row__label",
			children: label
		}), track]
	});
}
// src/components/TextAreaField.tsx
/** Multi-line text with a small label above it. */
function TextAreaField({ label, value, rows = 2, maxLength, placeholder, disabled = false, ref, onChange }) {
	return /* @__PURE__ */ jsxs("label", {
		className: "uk-textarea",
		children: [/* @__PURE__ */ jsx("span", {
			className: "uk-textarea__label uk:text-sm uk:text-text-muted",
			children: label
		}), /* @__PURE__ */ jsx("textarea", {
			ref,
			className: "uk-textarea__input",
			value,
			rows,
			maxLength,
			placeholder,
			disabled,
			spellCheck: false,
			onChange: (event) => onChange(event.currentTarget.value)
		})]
	});
}
// src/components/TextField.tsx
/** Single-line text row: label on the left, the text typed on the right. */
function TextField({ label, value, placeholder, maxLength, disabled = false, onChange }) {
	return /* @__PURE__ */ jsxs("label", {
		className: "uk-row uk-text",
		children: [/* @__PURE__ */ jsx("span", {
			className: "uk-row__label",
			children: label
		}), /* @__PURE__ */ jsx("input", {
			className: "uk-row__input",
			value,
			placeholder,
			maxLength,
			disabled,
			spellCheck: false,
			onChange: (event) => onChange(event.currentTarget.value)
		})]
	});
}
// src/components/TimeField.tsx
var DEFAULT_TIME = 480;
/**
* A time of day, picked in columns that go round, in steps of 5 minutes, or typed to the minute:
* "8:37", "0837", "8pm". It knows no day: for one whose clocks may change, use DateTimeField.
*/
function TimeField({ label, value, min, placeholder = "Pick a time", disabled = false, error, minMessage = "That time has passed today.", onChange, ...localeOptions }) {
	const locale = dateLocale(localeOptions);
	const time = parseIsoTime(value);
	const first = parseIsoTime(min) ?? 0;
	const refuse = (picked) => picked < first ? minMessage : void 0;
	return /* @__PURE__ */ jsx(PickerField, {
		label,
		icon: /* @__PURE__ */ jsx(Clock, {
			size: 16,
			"aria-hidden": true
		}),
		text: time === void 0 ? "" : locale.time(time),
		placeholder,
		mono: true,
		disabled,
		error: error ?? (time === void 0 ? void 0 : refuse(time)),
		panelLabel: `${label}: time`,
		read: (typed) => parseTypedTime(typed, locale),
		unreadable: "Type a time, like 8:30.",
		refuse,
		onCommit: (picked) => onChange(picked === null ? null : toIsoTime(picked)),
		children: (typed, take) => /* @__PURE__ */ jsx("div", {
			className: "uk-time-panel",
			"data-twelve": locale.hours === 12 || void 0,
			children: /* @__PURE__ */ jsx(TimeColumns, {
				value: typed ?? time ?? Math.max(DEFAULT_TIME, first),
				isOff: (minutes) => minutes < first,
				locale,
				onPick: take
			})
		})
	});
}
// src/components/Toolbar.tsx
/** Left / Right / Home / End move focus between the bar's own buttons, skipping open popovers. */
function onToolbarKey(event) {
	if (event.target.closest(".uk-popover__panel")) return;
	const buttons = [...event.currentTarget.querySelectorAll("button:not(:disabled)")].filter((button) => !button.closest(".uk-popover__panel"));
	const index = buttons.indexOf(document.activeElement);
	const last = buttons.length - 1;
	const target = {
		ArrowRight: index === last ? 0 : index + 1,
		ArrowLeft: index <= 0 ? last : index - 1,
		Home: 0,
		End: last
	}[event.key];
	if (target === void 0 || last < 0) return;
	event.preventDefault();
	buttons[target]?.focus();
}
/**
* Horizontal bar of IconButtons (tools, toggles with `aria-pressed`) and
* Popovers with `placement="top"` for a bar at the bottom. Position it from the parent.
*/
function Toolbar({ label, className, children }) {
	return /* @__PURE__ */ jsx(Panel, {
		className: cx("uk-toolbar", className),
		role: "toolbar",
		"aria-label": label,
		"aria-orientation": "horizontal",
		onKeyDown: onToolbarKey,
		children
	});
}
function ToolbarDivider() {
	return /* @__PURE__ */ jsx("hr", {
		className: "uk-toolbar__divider",
		"aria-orientation": "vertical"
	});
}
export { Button, Checkbox, ColorField, ColorPicker, DEFAULT_SWATCHES, DateField, DateTimeField, DateTimePicker, DebugDock, FieldGrid, FieldHint, IconButton, Menu, MenuItem, MenuLabel, MenuSeparator, NumberField, Panel, Popover, ReadoutRow, SKELETON_DELAY, SKELETON_FADE, SKELETON_MIN, ScrubNumber, Section, SegmentedControl, SelectField, Skeleton, SkeletonAvatar, SkeletonBlock, SkeletonGate, SkeletonLine, SliderField, Switch, TOOLTIP_DELAY, TOOLTIP_GRACE, TextAreaField, TextField, TimeField, Toolbar, ToolbarDivider, Tooltip, hexToHsv, hsvToHex, normalizeHex, useDismiss, useNumberScrub, usePopoverClose, useTooltip };

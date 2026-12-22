import { cloneElement, createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { Check, ChevronDown, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from "lucide-react";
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
/** The root's data-motion ("full" or "reduced") wins over the system setting. */
function reducedMotion() {
	const { motion } = document.documentElement.dataset;
	if (motion === "full") return false;
	if (motion === "reduced") return true;
	return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}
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
// src/components/Panel.tsx
/** Floating surface. Position it from the parent. */
function Panel({ raised = false, className, ...rest }) {
	return /* @__PURE__ */ jsx("div", {
		className: cx("uk-panel", raised && "uk-panel--raised", className),
		...rest
	});
}
// src/components/Popover.tsx
/** From the anchor, and from the window edge. */
var GAP = 8;
var MARGIN = 8;
var PLACEMENTS = {
	"bottom-start": ["bottom", "start"],
	"bottom-end": ["bottom", "end"],
	top: ["top", "center"]
};
function samePlacement(a, b) {
	return a !== null && a.side === b.side && a.left === b.left && a.top === b.top && a.originX === b.originX && a.originY === b.originY;
}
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
	const [placed, setPlaced] = useState(null);
	const close = useCallback(() => {
		if (panelRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
		setOpen(false);
	}, []);
	useDismiss(anchorRef, close, open);
	useLayoutEffect(() => {
		const anchor = anchorRef.current;
		const panel = panelRef.current;
		if (!open || !anchor || !panel) return;
		const view = anchor.ownerDocument.defaultView ?? window;
		const place = () => {
			const from = anchor.getBoundingClientRect();
			const root = anchor.ownerDocument.documentElement;
			const [side, align] = PLACEMENTS[placement];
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
		const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
		observer?.observe(panel);
		observer?.observe(anchor);
		view.addEventListener("resize", place);
		view.addEventListener("scroll", place, true);
		return () => {
			observer?.disconnect();
			view.removeEventListener("resize", place);
			view.removeEventListener("scroll", place, true);
		};
	}, [open, placement]);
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
	return {
		editing,
		scrubbing,
		formatted,
		targetProps: {
			ref: targetRef,
			"aria-description": disabled ? void 0 : EDIT_HINT,
			onPointerDown: (event) => {
				if (disabled || editing || event.button !== 0) return;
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
			onPointerCancel: endDrag,
			onLostPointerCapture: endDrag,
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
				className: "uk-section__title uk:pt-optical",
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
// src/components/SegmentedControl.tsx
/**
* One-of-N choice. Built on native radio inputs, so arrow keys and
* focus order come from the browser.
*/
function SegmentedControl({ label, ariaLabel, options, value, disabled = false, onChange }) {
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
function SelectField({ label, value, options, disabled = false, onChange }) {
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
function Switch({ label, ariaLabel, checked, disabled = false, onChange }) {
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
export { Button, ColorField, ColorPicker, DEFAULT_SWATCHES, DebugDock, FieldGrid, FieldHint, IconButton, Menu, MenuItem, MenuLabel, MenuSeparator, NumberField, Panel, Popover, ReadoutRow, ScrubNumber, Section, SegmentedControl, SelectField, SliderField, Switch, TOOLTIP_DELAY, TOOLTIP_GRACE, TextAreaField, TextField, Toolbar, ToolbarDivider, Tooltip, hexToHsv, hsvToHex, normalizeHex, useDismiss, useNumberScrub, usePopoverClose, useTooltip };

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Canvas as FabricCanvasType, Textbox as TextboxType } from "fabric";
import { useCartStore } from "@/store/cart";
import { teeSvgDataUrl } from "@/lib/tee-svg";
import { SHIRT_COLORS, SIZES, CUSTOM_TEE_PRICE, CUSTOM_TEE_PREMIUM_PRICE } from "@/lib/constants";
import { Button, Input, Select, Textarea, Alert, cn } from "@/components/ui";

type DesignObject = {
  type?: string;
  text?: string;
  fontSize?: number;
  fill?: string | null;
  fontWeight?: string;
};

type FabricSelectionEvent = {
  selected: import("fabric").Object[];
};

const CANVAS_W = 800;
const CANVAS_H = 1000;
export const PRINT_AREA = { left: 180, top: 330, width: 440, height: 400 };

export default function DesignToolPage() {
  const router = useRouter();
  const apply = useCartStore((s) => s.apply);

  const canvasEl = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<FabricCanvasType | null>(null);

  const [ready, setReady] = useState(false);
  const [shirtColor, setShirtColor] = useState<string>(SHIRT_COLORS[0].name);
  const [textInput, setTextInput] = useState("");
  const [fontSize, setFontSize] = useState(48);
  const [fontColor, setFontColor] = useState("#ffffff");
  const [bold, setBold] = useState(false);
  const [selIsText, setSelIsText] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState("My Custom Festival Tee");
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [placement, setPlacement] = useState("Chest");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const unitPrice = shirtColor === "Black" ? CUSTOM_TEE_PRICE : CUSTOM_TEE_PREMIUM_PRICE;

  useEffect(() => {
    let disposed = false;

    async function init() {
      const { Canvas, FabricImage, Rect } = await import("fabric");

      const canvas = new Canvas(canvasEl.current!, {
        width: CANVAS_W,
        height: CANVAS_H,
        selection: true,
      });
      fabricRef.current = canvas;

      const printRect = new Rect({
        left: PRINT_AREA.left,
        top: PRINT_AREA.top,
        width: PRINT_AREA.width,
        height: PRINT_AREA.height,
        fill: "rgba(255,255,255,0.03)",
        stroke: "#94a3b8",
        strokeDashArray: [8, 6],
        selectable: false,
        evented: false,
        opacity: 0.85,
      });
      canvas.add(printRect);

      const tee = await FabricImage.fromURL(teeSvgDataUrl("#1a1a1a"));
      tee.set({ left: 0, top: 0 });
      canvas.backgroundImage = tee;
      canvas.requestRenderAll();

      const handleSelection = (e: FabricSelectionEvent) => {
        const obj = e.selected[0] as DesignObject | undefined;
        if (obj && obj.text !== undefined) {
          setFontSize(obj.fontSize ?? 48);
          setFontColor(obj.fill ?? "#ffffff");
          setBold(!!obj.fontWeight && obj.fontWeight !== "normal");
        }
        setSelIsText(!!obj && obj.text !== undefined);
      };
      canvas.on("selection:created", handleSelection);
      canvas.on("selection:updated", handleSelection);
      canvas.on("selection:cleared", () => setSelIsText(false));

      if (!disposed) setReady(true);
    }

    init().catch((e) => {
      console.error(e);
      if (!disposed) setError("Could not start the design tool in this browser.");
    });

    return () => {
      disposed = true;
      fabricRef.current?.dispose();
      fabricRef.current = null;
    };
  }, []);

  async function changeShirtColor(color: { name: string; hex: string }) {
    setShirtColor(color.name);
    const { FabricImage } = await import("fabric");
    const canvas = fabricRef.current;
    if (!canvas) return;
    const tee = await FabricImage.fromURL(teeSvgDataUrl(color.hex));
    canvas.backgroundImage = tee;
    canvas.requestRenderAll();
  }

  async function addText() {
    const { Textbox } = await import("fabric");
    const canvas = fabricRef.current;
    if (!canvas || !textInput.trim()) return;
    const text = new Textbox(textInput.trim(), {
      left: PRINT_AREA.left + 30,
      top: PRINT_AREA.top + 30,
      fontSize,
      fill: fontColor,
      fontWeight: bold ? "bold" : "normal",
      fontFamily: "sans-serif",
      width: PRINT_AREA.width - 60,
      editable: true,
    });
    canvas.add(text);
    canvas.setActiveObject(text);
    canvas.requestRenderAll();
  }

  async function addImage(file: File) {
    const { FabricImage } = await import("fabric");
    const canvas = fabricRef.current;
    if (!canvas) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Upload a JPG, PNG or WebP image for your design.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Image must be 10 MB or smaller.");
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const img = await FabricImage.fromURL(URL.createObjectURL(file));
      const maxW = PRINT_AREA.width - 40;
      const maxH = PRINT_AREA.height - 40;
      const scale = Math.min(maxW / img.width, maxH / img.height, 1);
      img.set({
        left: PRINT_AREA.left + 20,
        top: PRINT_AREA.top + 20,
        scaleX: scale,
        scaleY: scale,
      });
      canvas.add(img);
      canvas.setActiveObject(img);
      canvas.requestRenderAll();
    } catch {
      setError("Could not load that image.");
    } finally {
      setUploading(false);
    }
  }

  function deleteSelection() {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (active) {
      canvas!.remove(active);
      canvas!.discardActiveObject();
      canvas!.requestRenderAll();
      setSelIsText(false);
    }
  }

  function bringToFront() {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (active) {
      canvas!.bringObjectToFront(active);
      canvas!.requestRenderAll();
    }
  }

  function applyTextStyle() {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject() as TextboxType | undefined;
    if (active && "text" in active) {
      active.set({ fontSize, fill: fontColor, fontWeight: bold ? "bold" : "normal" });
      canvas!.requestRenderAll();
    }
  }

  async function addToCart() {
    const canvas = fabricRef.current;
    if (!canvas) {
      setError("Design tool is still loading.");
      return;
    }
    if (!size) {
      setError("Pick a size first.");
      return;
    }

    const hasDesign = canvas
      .getObjects()
      .some((o) => (o as DesignObject).type === "textbox" || (o as DesignObject).type === "image");
    if (!hasDesign) {
      setError("Add some text or an image to your design first.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const dataUrl = canvas.toDataURL({ format: "png", multiplier: 1.5 });
      const blob = await (await fetch(dataUrl)).blob();
      const form = new FormData();
      form.append("file", blob, "design.png");
      const up = await fetch("/api/uploads", { method: "POST", body: form });
      const upData = await up.json();
      if (!up.ok) {
        setError(upData.error ?? "Upload failed");
        return;
      }

      const meta = {
        placement,
        shirtColor,
        canvas: canvas.toJSON(),
      };

      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemType: "CUSTOM",
          title: title.trim() || "My Custom Festival Tee",
          size,
          color: shirtColor,
          quantity: qty,
          designImage: upData.url,
          designNotes: [placement, notes].filter(Boolean).join(" — "),
          designMeta: meta,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not add to cart");
        return;
      }
      apply(data.cart);
      setAdded(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black text-stone-900">🎨 Design Your Own Festival Tee</h1>
          <p className="mt-1 text-stone-500">
            Add text, upload your image, drag and rotate. Double-click text to edit it.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm font-bold text-stone-700">
          <span>Price:</span>
          <span className="text-xl text-red-700">Rs {unitPrice.toLocaleString("en-IN")}</span>
        </div>
      </div>

      {error && !busy && (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      {added && (
        <div className="mt-4">
          <Alert tone="success">
            ✅ Design added to cart!{" "}
            <button onClick={() => router.push("/cart")} className="font-bold underline">
              Review cart & checkout →
            </button>
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Canvas */}
        <div
          className="relative mx-auto w-full max-w-[560px] overflow-hidden rounded-3xl border border-stone-200 bg-[repeating-conic-gradient(#f5f5f4_0%_25%,#ffffff_0%_50%)] bg-[length:24px_24px] shadow-inner"
          style={{ touchAction: "none" }}
        >
          <canvas
            ref={canvasEl}
            className="block w-full"
            style={{ aspectRatio: `${CANVAS_W}/${CANVAS_H}` }}
          />
          {!ready && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/60">
              <span className="text-sm font-semibold text-stone-500">Loading design tool…</span>
            </div>
          )}
        </div>

        {/* Toolbar */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="text-sm font-black uppercase tracking-wide text-stone-400">1 · T-shirt colour</h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {SHIRT_COLORS.map((c) => (
                <button
                  key={c.name}
                  onClick={() => changeShirtColor(c)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-2 py-1.5 text-xs font-semibold text-stone-700",
                    shirtColor === c.name ? "border-red-700 bg-red-50 ring-1 ring-red-700" : "border-stone-200 hover:border-stone-400"
                  )}
                >
                  <span className="h-5 w-5 shrink-0 rounded-full border border-stone-300" style={{ background: c.hex }} />
                  {c.name}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-stone-400">
              Colours other than Black are premium stock (Rs {(CUSTOM_TEE_PREMIUM_PRICE - CUSTOM_TEE_PRICE).toLocaleString("en-IN")} extra).
            </p>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="text-sm font-black uppercase tracking-wide text-stone-400">2 · Your design</h2>

            <div className="mt-3 flex gap-2">
              <Input
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Festival text… e.g. Shubha Dashami"
                className="flex-1"
              />
              <Button onClick={addText} variant="secondary">Add text</Button>
            </div>

            <label className="mt-3 block">
              <span className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-stone-300 px-3 py-2.5 text-sm font-semibold text-stone-600 hover:border-stone-500">
                {uploading ? "Loading image…" : "📷 Upload image / logo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) addImage(f);
                  }}
                />
              </span>
            </label>

            {selIsText && (
              <div className="mt-4 space-y-3 rounded-xl border border-stone-100 bg-stone-50 p-3">
                <p className="text-xs font-bold text-stone-500">Text style (selected element)</p>
                <div className="flex items-center gap-3">
                  <label className="text-xs text-stone-600">Size</label>
                  <input
                    type="range"
                    min={18}
                    max={160}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="flex-1 accent-red-700"
                  />
                  <span className="text-xs font-bold">{fontSize}</span>
                </div>
                <div className="flex items-center gap-3">
                  <label className="text-xs text-stone-600">Colour</label>
                  <input
                    type="color"
                    value={fontColor}
                    onChange={(e) => setFontColor(e.target.value)}
                    className="h-8 w-12 cursor-pointer rounded border border-stone-300"
                  />
                  <label className="flex items-center gap-1.5 text-xs text-stone-600">
                    <input type="checkbox" checked={bold} onChange={(e) => setBold(e.target.checked)} className="accent-red-700" />
                    Bold
                  </label>
                  <Button size="sm" variant="outline" onClick={applyTextStyle}>Apply</Button>
                </div>
              </div>
            )}

            <div className="mt-3 flex gap-2">
              {selIsText ? (
                <>
                  <Button size="sm" variant="outline" onClick={bringToFront} className="flex-1">↥ Bring front</Button>
                  <Button size="sm" variant="danger" onClick={deleteSelection} className="flex-1">🗑 Remove</Button>
                </>
              ) : (
                <p className="text-xs text-stone-400">
                  Tip: click an element to select it, drag to move, use the handles to resize and rotate.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="text-sm font-black uppercase tracking-wide text-stone-400">3 · Order details</h2>
            <div className="mt-3 space-y-3">
              <Input label="Design name" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
              <div className="grid grid-cols-2 gap-3">
                <Select label="Size" value={size ?? ""} onChange={(e) => setSize(e.target.value)}>
                  <option value="" disabled>Pick size</option>
                  {SIZES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
                <Select label="Placement" value={placement} onChange={(e) => setPlacement(e.target.value)}>
                  <option>Chest (front)</option>
                  <option>Back</option>
                  <option>Left chest</option>
                  <option>Full front print</option>
                </Select>
              </div>
              <Select label="Quantity" value={String(qty)} onChange={(e) => setQty(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <option key={n} value={n}>{n} {n > 1 ? "tees" : "tee"}</option>
                ))}
              </Select>
              <Textarea
                label="Notes for our print team (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Keep the text small, matte finish preferred…"
                rows={2}
                maxLength={1000}
              />
            </div>
            <Button size="lg" className="mt-4 w-full" loading={busy} onClick={addToCart}>
              Add Design to Cart — Rs {(unitPrice * qty).toLocaleString("en-IN")}
            </Button>
            <p className="mt-2 text-center text-[11px] text-stone-400">
              Your design is reviewed by our team before printing.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
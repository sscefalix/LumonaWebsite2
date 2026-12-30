import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import { BANK_CARD_COLORS } from "../lib/bank";
import type { BankCardKind } from "../lib/types";

type Party = { kind: BankCardKind; title: string; owner: string; card: string };
type Ticket = {
  parties: Party[];
  title: string;
  amount: string;
  date: string;
  id: string;
};

async function artwork(kind: BankCardKind | "logo") {
  const image = new Image();
  image.src =
    kind === "logo" ? "/lumona.png" : "/images/cards/" + kind + ".webp";
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

async function paint(canvas: HTMLCanvasElement, ticket: Ticket, font: string) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error();

  const [logo, first, second] = await Promise.all([
    artwork("logo"),
    ...ticket.parties.map((p) => artwork(p.kind)),
    document.fonts.ready.then(() => null),
  ]);
  const night = document.documentElement.classList.contains("night");
  const ink = night ? "#f7f8fa" : "#15191e",
    muted = night ? "#adb2bd" : "#616773",
    line = night ? "#393c44" : "#dce0e6";
  ctx.scale(3, 3);
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number | number[],
    fill: string | CanvasGradient,
  ) {
    ctx!.beginPath();
    ctx!.roundRect(x, y, w, h, r);
    ctx!.fillStyle = fill;
    ctx!.fill();
  }
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    weight: number,
    color: string,
    max = 352,
    right = false,
  ) {
    ctx!.font = weight + " " + size + "px " + font;
    ctx!.textAlign = right ? "right" : "left";
    ctx!.fillStyle = color;
    ctx!.fillText(value, x, y, max);
  }
  function model(
    image: HTMLImageElement | null,
    x: number,
    y: number,
    size: number,
  ) {
    if (!image) return;
    const ratio = size / Math.max(image.width, image.height);
    const w = image.width * ratio,
      h = image.height * ratio;
    ctx!.save();
    ctx!.shadowColor = "#0005";
    ctx!.shadowBlur = size * 0.22;
    ctx!.shadowOffsetY = size * 0.12;
    ctx!.drawImage(image, x + (size - w) / 2, y + (size - h) / 2, w, h);
    ctx!.restore();
  }

  function centered(
    value: string,
    x: number,
    y: number,
    size: number,
    weight: number,
    color: string,
    max: number,
  ) {
    ctx!.font = weight + " " + size + "px " + font;
    ctx!.textAlign = "center";
    ctx!.fillStyle = color;
    ctx!.fillText(value, x, y, max);
  }
  const accent = night ? "#a5fa85" : "#287420";
  const paper = night ? "#222428" : "#ffffff";
  box(0, 0, 410, 514, 22, paper);
  // Two semicircular cuts form the edge of the receipt stub.
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (const x of [0, 410]) {
    ctx.beginPath();
    ctx.arc(x, 375, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (logo) model(logo, 20, 16, 30);
  text("Lumona", logo ? 56 : 22, 39, 21, 820, ink);
  box(258, 17, 130, 30, 15, night ? "#303d2d" : "#e7f8e1");
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(272, 32);
  ctx.lineTo(276, 36);
  ctx.lineTo(284, 28);
  ctx.stroke();
  text("Выполнено", 292, 37, 14, 690, accent);
  centered(ticket.title, 205, 88, 16, 600, muted, 366);
  centered(ticket.amount, 205, 146, 52, 800, ink, 366);
  centered(ticket.date, 205, 176, 14, 520, muted, 366);
  ticket.parties.forEach((p, i) => {
    const x = i ? 301 : 109;
    const g = ctx.createLinearGradient(x - 65, 216, x + 65, 294);
    g.addColorStop(0, "#101421");
    g.addColorStop(0.46, "#283041");
    g.addColorStop(1, BANK_CARD_COLORS[p.kind]);
    ctx.save();
    ctx.translate(x, 249);
    ctx.rotate(i ? 0.075 : -0.075);
    ctx.translate(-x, -249);
    box(x - 66, 214, 132, 78, 13, "#11141c");
    box(x - 66, 211, 132, 78, 13, g);
    text("Lumona", x - 55, 232, 12, 780, "#ffffff");
    box(x - 55, 243, 19, 14, 3, "#f7d598");
    box(x - 47, 243, 1, 14, 0, "#ab8656");
    box(x - 55, 249, 19, 1, 0, "#ab8656");
    const [label, number] = p.card.split(" · ");
    text(number ?? label, x - 55, 278, 14, 700, "#fff", 101);
    model(i ? second : first, x - 1, 199, 70);
    ctx.restore();
    centered(p.title, x, 317, 13, 550, muted, 164);
    centered(p.owner, x, 340, 19, 750, ink, 168);
    centered(label, x, 359, 13, 550, muted, 164);
  });
  ctx.strokeStyle = muted;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(193, 250);
  ctx.lineTo(217, 250);
  ctx.moveTo(210, 243);
  ctx.lineTo(217, 250);
  ctx.lineTo(210, 257);
  ctx.stroke();
  for (let x = 19; x < 390; x += 11) box(x, 374, 6, 2, 1, line);
  centered("Номер операции", 205, 405, 14, 560, muted, 366);
  centered(ticket.id, 205, 429, 15, 670, ink, 362);
  // Decorative pixel mosaic, not a machine-readable payment code.
  for (let i = 0; i < 60; i++) {
    const seed = ticket.id.charCodeAt(i % ticket.id.length) || 0;
    const h = 6 + ((seed + i * 7) % 5) * 6;
    box(26 + i * 6, 470 - h / 2, 4, h, 1, i % 9 === 0 ? accent : muted);
  }
}

export function TicketModal({
  ticket,
  close,
}: {
  ticket: Ticket;
  close: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [png, set] = useState("");
  const [failed, fail] = useState(false);
  useEffect(() => {
    let live = true;
    const canvas = document.createElement("canvas");
    canvas.width = 1230;
    canvas.height = 1542;
    const font = getComputedStyle(ref.current!).fontFamily;
    paint(canvas, ticket, font)
      .then(() => {
        if (!live) return;
        ref.current!.getContext("2d")!.drawImage(canvas, 0, 0);
        set(canvas.toDataURL("image/png"));
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [ticket]);
  const full = [
    ticket.title,
    ticket.amount,
    "Выполнено",
    ...ticket.parties.map((p) => [p.title, p.owner, p.card].join(" · ")),
    ticket.date,
    ticket.id,
  ].join(". ");
  return (
    <Modal variant="receipt" label="Чек перевода" onClose={close}>
      <div className="ticketFrame">
        <div className="ticketTools">
          <h2>Чек перевода</h2>
          <button aria-label="Закрыть" onClick={close}>
            <X size={18} />
          </button>
        </div>
        <div className="walletScroll">
          {failed ? (
            <p role="alert">{full} Не удалось создать изображение.</p>
          ) : (
            <canvas
              role="img"
              aria-label={full}
              ref={ref}
              width={1230}
              height={1542}
            />
          )}
        </div>
        <Button
          fullWidth
          disabled={!png}
          download={"Lumona-" + ticket.id + ".png"}
          href={png}
          startIcon={<Download size={16} />}
        >
          Скачать чек · PNG
        </Button>
      </div>
    </Modal>
  );
}

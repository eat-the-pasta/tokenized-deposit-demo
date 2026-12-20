import { els } from "../elements.js";
import { reducedMotion } from "../lib/timing.js";

const SVG_NS = "http://www.w3.org/2000/svg";

// A wire is drawn by animating its stroke over DRAW_MS; the finishing touches
// follow just after. A label fades in once the wire is mostly drawn.
const DRAW_MS = 650;
const DRAW_SETTLE_MS = 30;
const LABEL_DELAY_MS = 380;

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

function orthoPath(points, radius) {
  let d = `M${points[0].x},${points[0].y}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1];
    const cur = points[i];
    const next = points[i + 1];
    const d1 = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    const d2 = Math.hypot(next.x - cur.x, next.y - cur.y);
    const r = Math.min(radius, d1 / 2, d2 / 2);
    if (r < 1) {
      d += ` L${cur.x},${cur.y}`;
      continue;
    }
    const ax = cur.x - ((cur.x - prev.x) / d1) * r;
    const ay = cur.y - ((cur.y - prev.y) / d1) * r;
    const bx = cur.x + ((next.x - cur.x) / d2) * r;
    const by = cur.y + ((next.y - cur.y) / d2) * r;
    d += ` L${ax},${ay} Q${cur.x},${cur.y} ${bx},${by}`;
  }
  const last = points[points.length - 1];
  return `${d} L${last.x},${last.y}`;
}

class WireLayer {
  constructor(stage, svg) {
    this.stage = stage;
    this.svg = svg;
  }

  find(selector) {
    return this.stage.querySelector(selector);
  }

  rel(el) {
    const stage = this.stage.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    return {
      left: rect.left - stage.left,
      right: rect.right - stage.left,
      top: rect.top - stage.top,
      bottom: rect.bottom - stage.top,
      width: rect.width,
      height: rect.height,
      cx: rect.left - stage.left + rect.width / 2,
      cy: rect.top - stage.top + rect.height / 2,
    };
  }

  clear() {
    this.svg
      .querySelectorAll("path.wire, circle.wire-dot, text.wire-label")
      .forEach((node) => node.remove());
    this.svg.classList.remove("fade");
  }

  fadeAll() {
    this.svg.classList.add("fade");
  }

  drawLabel(at, text, className = "", anchor = "middle", rotate = false) {
    const label = document.createElementNS(SVG_NS, "text");
    label.setAttribute("x", String(at.x));
    label.setAttribute("y", String(at.y));
    if (rotate) {
      label.setAttribute("transform", `rotate(-90 ${at.x} ${at.y})`);
    }
    label.setAttribute("text-anchor", anchor);
    label.setAttribute("class", `wire-label${className ? ` ${className}` : ""}`);
    label.textContent = text;
    label.style.opacity = "0";
    this.svg.appendChild(label);
    window.setTimeout(
      () => {
        label.style.opacity = "1";
      },
      reducedMotion ? 0 : LABEL_DELAY_MS,
    );
  }

  drawPath(d, className, marker, origin) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    path.setAttribute("class", `wire${className ? ` ${className}` : ""}`);
    this.svg.appendChild(path);

    const wire = {
      path,
      dot: null,
      marker,
      labelAt: origin || { x: 0, y: 0 },
      side: false,
    };

    if (origin) {
      const dot = document.createElementNS(SVG_NS, "circle");
      dot.setAttribute("cx", String(origin.x));
      dot.setAttribute("cy", String(origin.y));
      dot.setAttribute("r", "4");
      dot.setAttribute(
        "class",
        `wire-dot${
          className === "ok-line"
            ? " ok-dot"
            : className === "ng-line"
              ? " ng-dot"
              : ""
        }`,
      );
      this.svg.appendChild(dot);
      wire.dot = dot;
    }

    if (!reducedMotion && typeof path.getTotalLength === "function") {
      const length = path.getTotalLength();
      path.style.strokeDasharray = String(length);
      path.style.strokeDashoffset = String(length);
      path.getBoundingClientRect();
      path.style.transition = `stroke-dashoffset ${DRAW_MS}ms ease`;
      path.style.strokeDashoffset = "0";
      window.setTimeout(() => {
        path.style.strokeDasharray = "none";
        path.style.strokeDashoffset = "0";
        path.style.transition = "";
        if (wire.marker) path.setAttribute("marker-end", `url(#${wire.marker})`);
      }, DRAW_MS + DRAW_SETTLE_MS);
    } else if (marker) {
      path.setAttribute("marker-end", `url(#${marker})`);
    }
    return wire;
  }

  recolor(wire, ok) {
    wire.path.setAttribute("class", `wire ${ok ? "ok-line" : "ng-line"}`);
    wire.marker = ok ? "arrow-ok" : "arrow-ng";
    wire.path.setAttribute("marker-end", `url(#${wire.marker})`);
    if (wire.dot) {
      wire.dot.setAttribute("class", `wire-dot ${ok ? "ok-dot" : "ng-dot"}`);
    }
  }

  fade(wire) {
    if (!wire) return;
    wire.path.style.opacity = "0";
    if (wire.dot) wire.dot.style.opacity = "0";
    window.setTimeout(() => {
      wire.path.remove();
      if (wire.dot) wire.dot.remove();
    }, 500);
  }

  ticketDynamicWire(back) {
    const ticket = this.find('[data-ticket="composer"]');
    const dynamic = this.find('[data-actor="dynamic"]');
    const sigRow = ticket?.querySelector('[data-field="signature"]');
    if (!ticket || !dynamic || !sigRow) return null;

    const card = this.rel(ticket);
    const dyn = this.rel(dynamic);
    const sig = this.rel(sigRow);

    if (dyn.left > card.right + 20) {
      const trunk = card.right + (back ? 46 : 22);
      const from = back
        ? { x: dyn.left, y: dyn.cy + 16 }
        : { x: card.right, y: sig.cy - 12 };
      const to = back
        ? { x: card.right, y: sig.cy + 12 }
        : { x: dyn.left, y: dyn.cy - 16 };
      const wire = this.drawPath(
        orthoPath([from, { x: trunk, y: from.y }, { x: trunk, y: to.y }, to], 10),
        back ? "ok-line" : "",
        back ? "arrow-ok" : "arrow-ink",
        from,
      );
      wire.labelAt = { x: trunk - 10, y: (from.y + to.y) / 2 };
      wire.side = true;
      return wire;
    }

    const x = card.cx + (back ? 34 : -34);
    const from = back ? { x, y: dyn.top } : { x, y: card.bottom };
    const to = back ? { x, y: card.bottom } : { x, y: dyn.top };
    const wire = this.drawPath(
      orthoPath([from, to], 10),
      back ? "ok-line" : "",
      back ? "arrow-ok" : "arrow-ink",
      from,
    );
    wire.labelAt = { x, y: (from.y + to.y) / 2 };
    return wire;
  }

  dynamicBankWire(up, ok = true) {
    const dynamic = this.find('[data-actor="dynamic"]');
    const bank = this.find('[data-actor="bank"]');
    if (!dynamic || !bank) return null;

    const dyn = this.rel(dynamic);
    const bnk = this.rel(bank);
    const x = dyn.cx + (up ? 18 : -18);
    const from = up ? { x, y: bnk.top } : { x, y: dyn.bottom };
    const to = up ? { x, y: dyn.bottom } : { x, y: bnk.top };
    const className = up ? (ok ? "ok-line" : "ng-line") : "";
    const wire = this.drawPath(
      orthoPath([from, to], 10),
      className,
      up ? (ok ? "arrow-ok" : "arrow-ng") : "arrow-ink",
      from,
    );
    wire.labelAt = { x, y: (from.y + to.y) / 2 };
    return wire;
  }

  checkWire(clone) {
    const row = clone.querySelector('[data-field="destination"]');
    const allow = this.find("[data-allow-box]");
    if (!row || !allow) return null;

    const rowRect = this.rel(row);
    const allowRect = this.rel(allow);
    const card = this.rel(clone);
    const origin = { x: card.right, y: rowRect.cy };

    if (allowRect.left > card.right + 40) {
      const list = this.find("[data-allow-list]");
      const end = {
        x: allowRect.left - 3,
        y: list ? this.rel(list).cy : allowRect.cy,
      };
      const bend = Math.max(36, (end.x - origin.x) * 0.45);
      const d =
        `M${origin.x},${origin.y}` +
        ` C${origin.x + bend},${origin.y} ${end.x - bend},${end.y} ${end.x},${end.y}`;
      return this.drawPath(d, "", "arrow-ink", origin);
    }

    const network = this.find("[data-network]");
    const netRight = network ? this.rel(network).right : card.right + 44;
    const x = card.right + clamp((netRight - card.right) * 0.5, 16, 44);
    const end = { x: allowRect.cx, y: allowRect.top - 3 };
    return this.drawPath(
      orthoPath(
        [
          origin,
          { x, y: origin.y },
          { x, y: allowRect.top - 26 },
          { x: end.x, y: allowRect.top - 26 },
          end,
        ],
        10,
      ),
      "",
      "arrow-ink",
      origin,
    );
  }

  execPlan(clone, src, dst) {
    const network = this.find("[data-network]");
    const allow = this.find("[data-allow-box]");
    const accounts = this.find("[data-accounts]");
    const srcBox = this.find(`[data-acct-box="${src}"]`);
    const dstBox = this.find(`[data-acct-box="${dst}"]`);
    if (!network || !accounts || !srcBox || !dstBox) return null;

    const card = this.rel(clone);
    const net = this.rel(network);
    const allowRect = allow && !allow.hidden ? this.rel(allow) : null;
    const accts = this.rel(accounts);
    const srcRect = this.rel(srcBox);
    const dstRect = this.rel(dstBox);
    const leftTrunk = card.left - clamp((card.left - net.left) * 0.5, 16, 26);
    const rightTrunk =
      allowRect && allowRect.left > card.right + 20
        ? card.right + clamp((allowRect.left - card.right) * 0.5, 18, 38)
        : card.right + clamp((net.right - card.right) * 0.5, 16, 30);

    const belowPoints = (field, box, left) => {
      const row = clone.querySelector(`[data-field="${field}"]`);
      const rowRect = row ? this.rel(row) : card;
      if (left) {
        const origin = { x: card.left, y: rowRect.cy };
        const laneY = accts.top - 13;
        return {
          origin,
          points: [
            origin,
            { x: leftTrunk, y: origin.y },
            { x: leftTrunk, y: laneY },
            { x: box.cx, y: laneY },
            { x: box.cx, y: box.top - 2 },
          ],
        };
      }
      const origin = { x: card.right, y: rowRect.cy };
      const laneY = accts.top - 29;
      return {
        origin,
        points: [
          origin,
          { x: rightTrunk, y: origin.y },
          { x: rightTrunk, y: laneY },
          { x: box.cx, y: laneY },
          { x: box.cx, y: box.top - 2 },
        ],
      };
    };

    const srcIsLeft = srcRect.cx < dstRect.cx;
    return {
      src: belowPoints("source", srcRect, srcIsLeft),
      dst: belowPoints("destination", dstRect, !srcIsLeft),
    };
  }

  drawExecWire(plan) {
    return this.drawPath(
      orthoPath(plan.points, 10),
      "ok-line",
      "arrow-ok",
      plan.origin,
    );
  }
}

export const wires = new WireLayer(els.stage, els.wires);

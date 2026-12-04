"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { SystemLayer } from "../content";
import "./showcase.css";

type IndexItem = {
  slug: string;
  name: string;
  type: string;
  tech: string[];
};

/**
 * Editorial table of contents for the case studies. On fine pointers a poster
 * trails the cursor; everywhere else the rows are plain in-page links.
 */
export function ProjectIndex({ items }: { items: IndexItem[] }) {
  const [active, setActive] = useState<string | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const host = wrap.current;
    const card = preview.current;
    if (!host || !card) return;
    let x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      raf = 0,
      placed = false;
    const tick = () => {
      const ease = reduce.matches ? 1 : 0.14;
      x += (tx - x) * ease;
      y += (ty - y) * ease;
      const tilt = reduce.matches ? 0 : Math.max(-7, Math.min(7, (tx - x) * 0.06));
      card.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg)`;
      raf =
        Math.abs(tx - x) + Math.abs(ty - y) > 0.4
          ? requestAnimationFrame(tick)
          : 0;
    };
    const move = (event: PointerEvent) => {
      if (!fine.matches || event.pointerType !== "mouse") return;
      const r = host.getBoundingClientRect();
      tx = event.clientX - r.left;
      ty = event.clientY - r.top;
      if (!placed) {
        x = tx;
        y = ty;
        placed = true;
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const leave = () => {
      placed = false;
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div
      className="case-index"
      ref={wrap}
      onPointerLeave={() => setActive(null)}
    >
      <ol>
        {items.map((item, i) => (
          <li key={item.slug} className="reveal" style={{ "--i": i } as React.CSSProperties}>
            <a
              href={"#case-" + item.slug}
              data-active={active === item.slug || undefined}
              onPointerEnter={() => setActive(item.slug)}
              onFocus={() => setActive(item.slug)}
              onBlur={() => setActive(null)}
            >
              <span className="case-index-num mono">0{i + 1}</span>
              <span className="case-index-name">{item.name}</span>
              <span className="case-index-type mono">{item.type}</span>
              <span className="case-index-stack mono">
                {item.tech.slice(0, 3).join(" · ")}
              </span>
              <span className="case-index-arrow" aria-hidden="true">
                ↘
              </span>
            </a>
          </li>
        ))}
      </ol>
      <div
        className="case-preview"
        ref={preview}
        aria-hidden="true"
        data-visible={active !== null || undefined}
      >
        {items.map((item, i) => (
          <div
            key={item.slug}
            className={"poster poster-" + item.slug}
            data-active={active === item.slug || undefined}
          >
            <span className="poster-num">0{i + 1}</span>
            <span className="poster-art" />
            <span className="poster-name">{item.name}</span>
            <span className="poster-type mono">{item.type}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Interface illustration and system sketch for one project, with a view switch. */
export function ProjectStage({
  slug,
  name,
  system,
  children,
}: {
  slug: string;
  name: string;
  system: SystemLayer[];
  children: React.ReactNode;
}) {
  const [view, setView] = useState<"interface" | "system">("interface");
  const ids = { ui: `stage-${slug}-ui`, sys: `stage-${slug}-sys` };
  return (
    <div className="stage" data-view={view}>
      <div
        className="stage-switch mono"
        role="group"
        aria-label={`${name} view`}
      >
        <button
          aria-pressed={view === "interface"}
          aria-controls={ids.ui}
          onClick={() => setView("interface")}
        >
          Interface
        </button>
        <button
          aria-pressed={view === "system"}
          aria-controls={ids.sys}
          onClick={() => setView("system")}
        >
          System
        </button>
        <span className="stage-switch-thumb" aria-hidden="true" />
      </div>
      <div className="stage-views" data-tilt>
        <div id={ids.ui} className="stage-view stage-view-ui">
          {children}
        </div>
        <div id={ids.sys} className="stage-view stage-view-sys">
          <SystemDiagram layers={system} name={name} />
        </div>
        <span className="stage-glare" aria-hidden="true" />
      </div>
    </div>
  );
}

function SystemDiagram({
  layers,
  name,
}: {
  layers: SystemLayer[];
  name: string;
}) {
  return (
    <figure className="system" aria-label={`${name} system sketch`}>
      <div className="window-bar">
        <span className="window-dots" aria-hidden="true">
          ● ● ●
        </span>
        <span>system / request path</span>
        <span aria-hidden="true">→</span>
      </div>
      <ol className="system-flow">
        {layers.map((layer, i) => (
          <li
            key={layer.label}
            className="system-layer"
            style={{ "--i": i } as React.CSSProperties}
          >
            <span className="system-label mono">
              0{i + 1} / {layer.label}
            </span>
            <ul className="system-nodes">
              {layer.nodes.map(([title, detail]) => (
                <li key={title} className="system-node">
                  <strong>{title}</strong>
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <figcaption className="demo-badge">
        SYSTEM SKETCH / FROM PROJECT NOTES, NOT A PRODUCTION TOPOLOGY
      </figcaption>
    </figure>
  );
}

/** Disclosure with an animated height transition; hidden content is removed from the tab order. */
export function Expandable({
  summary,
  children,
  className = "",
}: {
  summary: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={"expandable " + className} data-open={open || undefined}>
      <button
        className="expandable-toggle"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span>{summary}</span>
        <span className="expandable-icon" aria-hidden="true" />
      </button>
      <div id={id} className="expandable-panel">
        <div className="expandable-inner">{children}</div>
      </div>
    </div>
  );
}

/** Counts up to a server-rendered value once visible. Static under reduced motion. */
export function CountUp({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / 1400);
          const eased = 1 - Math.pow(1 - t, 4);
          el.textContent = (value * eased).toFixed(decimals);
          if (t < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, decimals]);
  return <span ref={ref}>{value.toFixed(decimals)}</span>;
}

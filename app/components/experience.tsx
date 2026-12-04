"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const navLinks = [
  ["Work", "work"],
  ["Approach", "approach"],
  ["About", "about"],
  ["Skills", "skills"],
  ["Contact ↗", "contact"],
] as const;

export function Navigation() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [indicator, setIndicator] = useState({ x: 0, w: 0 });
  const toggle = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  // Track the section crossing the middle of the viewport.
  useEffect(() => {
    const sections = navLinks
      .map(([, id]) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setCurrent(entry.target.id);
          else if (entry.target.id === "work" && entry.boundingClientRect.top > 0)
            setCurrent("");
        });
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const measure = () => {
      const link = nav.current?.querySelector<HTMLElement>(
        `a[href="#${current}"]`,
      );
      setIndicator(
        link && current !== "contact"
          ? { x: link.offsetLeft, w: link.offsetWidth }
          : { x: 0, w: 0 },
      );
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [current]);

  return (
    <header className="site-header">
      <a className="brand" href="#top" aria-label="Tushar Mishra home">
        tm<span>.</span>
      </a>
      <span className="header-note">ENGINEERING WITH INTENT</span>
      <button
        ref={toggle}
        className="menu-toggle"
        aria-expanded={open}
        aria-controls="navigation"
        onClick={() => setOpen(!open)}
      >
        {open ? "Close −" : "Menu +"}
      </button>
      <nav
        id="navigation"
        ref={nav}
        className={open ? "open" : ""}
        aria-label="Main navigation"
      >
        {navLinks.map(([label, id]) => (
          <a
            href={"#" + id}
            key={id}
            onClick={() => setOpen(false)}
            aria-current={current === id ? "location" : undefined}
            {...(id === "contact" ? { "data-magnetic": "" } : {})}
          >
            {label}
          </a>
        ))}
        <span
          className="nav-indicator"
          aria-hidden="true"
          style={
            {
              "--x": indicator.x + "px",
              "--w": indicator.w + "px",
            } as React.CSSProperties
          }
        />
      </nav>
    </header>
  );
}

const pointerProps = ["--mx", "--my", "--rx", "--ry", "--gx", "--gy"];

export function MotionLayer() {
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    let dispose = () => {};
    let dead = false;
    async function setup() {
      dispose();
      if (media.matches || dead) return;
      let lenis: import("lenis").default | undefined;
      let stopped = false;
      const progress = document.querySelector<HTMLElement>(".scroll-progress");
      const update = () => {
        progress?.style.setProperty(
          "--progress",
          String(
            window.scrollY /
              Math.max(1, document.documentElement.scrollHeight - innerHeight),
          ),
        );
      };
      // Reveals start clipped, and Chrome's IntersectionObserver treats a fully
      // clipped target as invisible, so entrances are checked against the
      // unclipped layout box on scroll instead.
      let pending = [...document.querySelectorAll<HTMLElement>(".reveal")];
      let frame = 0;
      const check = () => {
        frame = 0;
        const limit = innerHeight * 0.94;
        pending = pending.filter((el) => {
          const r = el.getBoundingClientRect();
          if (r.top < limit && r.bottom > 0) {
            el.classList.add("entered");
            return false;
          }
          return true;
        });
      };
      const schedule = () => {
        if (!frame && pending.length) frame = requestAnimationFrame(check);
      };
      check();
      root.classList.add("motion-ready");

      const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
      const elements = fine
        ? [
            ...document.querySelectorAll<HTMLElement>(
              "[data-magnetic], [data-tilt]",
            ),
          ]
        : [];
      const move = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const el = event.currentTarget as HTMLElement,
          r = el.getBoundingClientRect();
        const x = (event.clientX - r.left) / r.width - 0.5,
          y = (event.clientY - r.top) / r.height - 0.5;
        if (el.hasAttribute("data-magnetic")) {
          el.style.setProperty("--mx", x * 12 + "px");
          el.style.setProperty("--my", y * 10 + "px");
        } else {
          el.style.setProperty("--rx", -y * 4 + "deg");
          el.style.setProperty("--ry", x * 5 + "deg");
          el.style.setProperty("--gx", (x + 0.5) * 100 + "%");
          el.style.setProperty("--gy", (y + 0.5) * 100 + "%");
        }
      };
      const reset = (event: PointerEvent) => {
        const el = event.currentTarget as HTMLElement;
        pointerProps.forEach((prop) => el.style.removeProperty(prop));
      };
      elements.forEach((el) => {
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", reset);
      });
      const onScroll = () => {
        update();
        schedule();
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", schedule);
      update();
      dispose = () => {
        stopped = true;
        lenis?.destroy();
        cancelAnimationFrame(frame);
        root.classList.remove("motion-ready");
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", schedule);
        elements.forEach((el) => {
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", reset);
          pointerProps.forEach((prop) => el.style.removeProperty(prop));
        });
      };
      if (matchMedia("(pointer:fine)").matches) {
        const { default: Lenis } = await import("lenis");
        if (!stopped && !dead)
          lenis = new Lenis({
            autoRaf: true,
            anchors: { offset: -88 },
            duration: 0.85,
            smoothWheel: true,
          });
      }
    }
    void setup();
    media.addEventListener("change", setup);
    return () => {
      dead = true;
      dispose();
      media.removeEventListener("change", setup);
    };
  }, []);
  return <div className="scroll-progress" aria-hidden="true" />;
}

const steps = [
  {
    name: "Request",
    code: "01 / ENTRY POINT",
    title: "Start with a clear contract.",
    body: "A client requests a resource through a defined API. Explicit inputs and predictable responses make the interface easier to integrate and maintain.",
    note: "REST APIs · Node.js · Express.js",
  },
  {
    name: "Identity",
    code: "02 / AUTHENTICATION",
    title: "Know who is asking.",
    body: "Authentication establishes the caller’s identity. Co-Op Code combines JWT authentication with password hashing, login, signup, and password reset.",
    note: "Project connection: Co-Op Code",
  },
  {
    name: "Permission",
    code: "03 / AUTHORIZATION",
    title: "Identity is only the beginning.",
    body: "BuildCore separates access for administrators, supervisors, and engineers. Role checks and resource ownership are distinct concerns when working across construction sites.",
    note: "Project connection: BuildCore ERP",
  },
  {
    name: "Data",
    code: "04 / PERSISTENCE",
    title: "Make the data model do its job.",
    body: "BuildCore uses PostgreSQL and Prisma for construction workflows. Co-Op Code uses MongoDB for user management and persistent application data.",
    note: "PostgreSQL · Prisma · MongoDB",
  },
  {
    name: "Response",
    code: "05 / FEEDBACK",
    title: "Close the loop.",
    body: "Return a useful response to the caller. For collaborative editing, Socket.io carries live changes between connected clients.",
    note: "Project connection: Co-Op Code",
  },
];
export function Architecture() {
  const [active, setActive] = useState(0);
  return (
    <div className="architecture">
      <div
        className="flow"
        aria-label="Explore the request lifecycle"
        style={{ "--step": active } as React.CSSProperties}
      >
        {steps.map((step, i) => (
          <button
            key={step.name}
            onClick={() => setActive(i)}
            aria-pressed={active === i}
            aria-controls="flow-detail"
            data-passed={i < active || undefined}
          >
            <span className="node">{["↗", "◎", "◇", "▤", "↙"][i]}</span>
            <span className="mono">{step.name}</span>
            <small>0{i + 1}</small>
          </button>
        ))}
      </div>
      <div id="flow-detail" className="flow-detail" aria-live="polite">
        <span className="mono accent" key={"c" + active}>
          {steps[active].code}
        </span>
        <h3 key={"t" + active}>{steps[active].title}</h3>
        <p key={"b" + active}>{steps[active].body}</p>
        <span className="mono flow-note" key={"n" + active}>
          {steps[active].note}
        </span>
      </div>
      <p className="illustration-note">
        Conceptual request lifecycle, with examples from my projects. Not a
        production topology.
      </p>
    </div>
  );
}

const jobs = [
  {
    name: "PDF generation",
    id: "job_7f2a",
    status: "Completed",
    tone: "ok",
    attempts: ["Attempt 1 · worker finished"],
  },
  {
    name: "Email processing",
    id: "job_91c4",
    status: "Retry scheduled",
    tone: "wait",
    attempts: [
      "Attempt 1 · provider error",
      "Backoff with jitter · next attempt scheduled",
    ],
  },
  {
    name: "Video transcoding",
    id: "job_3d8e",
    status: "Queued",
    tone: "idle",
    attempts: ["Waiting for a free worker"],
  },
  {
    name: "Email processing",
    id: "job_c05b",
    status: "Dead-lettered",
    tone: "fail",
    attempts: [
      "Attempt 1 · failed",
      "Attempt 2 · failed",
      "Attempt 3 · failed",
      "Retry budget spent · moved to dead letters",
    ],
  },
];

function SchedulerDemo() {
  const [selected, setSelected] = useState(3);
  const [replayed, setReplayed] = useState(false);
  const job = jobs[selected];
  const dead = selected === 3;
  const status = (i: number) =>
    i === 3 && replayed ? "Replayed · queued" : jobs[i].status;
  return (
    <div className="product-demo scheduler-demo">
      <div className="window-bar">
        <span className="window-dots" aria-hidden="true">
          ● ● ●
        </span>
        <span>scheduler / job console</span>
        <span className="accent">● 3 queues</span>
      </div>
      <div className="scheduler-layout">
        <div className="scheduler-jobs">
          <h4>Job history</h4>
          <ul>
            {jobs.map((item, i) => (
              <li key={item.id}>
                <button
                  aria-pressed={selected === i}
                  onClick={() => setSelected(i)}
                >
                  <span>
                    {item.name}
                    <small className="mono">{item.id}</small>
                  </span>
                  <b
                    className="job-status"
                    data-tone={i === 3 && replayed ? "idle" : item.tone}
                  >
                    {status(i)}
                  </b>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="scheduler-detail" aria-live="polite">
          <span className="mono muted">ATTEMPT HISTORY / {job.id}</span>
          <ol key={job.id + replayed}>
            {job.attempts.map((attempt, i) => (
              <li key={attempt} style={{ "--i": i } as React.CSSProperties}>
                {attempt}
              </li>
            ))}
            {dead && replayed && (
              <li style={{ "--i": job.attempts.length } as React.CSSProperties}>
                Replayed from console · back in queue
              </li>
            )}
          </ol>
          {dead && (
            <button
              className="replay-button"
              onClick={() => setReplayed(!replayed)}
              aria-pressed={replayed}
            >
              {replayed ? "Reset example" : "Replay dead letter ↻"}
            </button>
          )}
        </div>
      </div>
      <span className="demo-badge">CONSOLE ILLUSTRATION / SAMPLE DATA</span>
    </div>
  );
}

export function ProjectDemo({ type }: { type: string }) {
  const [selected, setSelected] = useState(0);
  if (type === "buildcore")
    return (
      <div className="product-demo buildcore-demo">
        <div className="window-bar">
          <span className="window-dots" aria-hidden="true">
            ● ● ●
          </span>
          <span>buildcore / workspace</span>
          <span aria-hidden="true">↗</span>
        </div>
        <div className="erp-layout">
          <aside>
            <strong>
              B<span> / CORE</span>
            </strong>
            <span className={selected === 0 ? "selected" : ""}>▦ Sites</span>
            <span className={selected === 1 ? "selected" : ""}>▤ Inventory</span>
            <span className={selected === 2 ? "selected" : ""}>◎ Workforce</span>
            <span>↗ Reports</span>
            <small>
              WORKSPACE
              <br />
              Construction operations
            </small>
          </aside>
          <div className="erp-main">
            <div className="mono">WORKSPACE / OVERVIEW</div>
            <h4>
              Every site.
              <br />
              One source of truth.
            </h4>
            <div className="demo-tabs">
              {["Operations", "Inventory", "Workforce"].map((x, i) => (
                <button
                  key={x}
                  aria-pressed={selected === i}
                  onClick={() => setSelected(i)}
                >
                  {x}
                </button>
              ))}
            </div>
            <div className="erp-chart" aria-hidden="true">
              {[35, 65, 45, 80, 58, 92, 72, 100, 85, 65, 90, 110].map(
                (h, i) => (
                  <i
                    key={i}
                    style={
                      {
                        "--h":
                          h *
                          (selected === 1 ? 0.75 : selected === 2 ? 0.55 : 1),
                        "--i": i,
                      } as React.CSSProperties
                    }
                  />
                ),
              )}
            </div>
            <div className="erp-row">
              <span key={selected}>
                {
                  [
                    "Site workflows",
                    "Material requests",
                    "Attendance tracking",
                  ][selected]
                }
              </span>
              <b>Connected ↗</b>
            </div>
            <div className="erp-row">
              <span>Role-based workspace</span>
              <b>Protected ◇</b>
            </div>
          </div>
        </div>
        <span className="demo-badge">INTERFACE ILLUSTRATION / SAMPLE DATA</span>
      </div>
    );
  if (type === "scheduler") return <SchedulerDemo />;
  if (type === "coop")
    return (
      <div className="product-demo editor-demo">
        <div className="window-bar">
          <span className="window-dots" aria-hidden="true">
            ● ● ●
          </span>
          <span>co-op code / shared editor</span>
          <span className="accent">● connected</span>
        </div>
        <div className="editor-tabs">
          <div className="editor-tab">
            workspace.ts <span aria-hidden="true">×</span>
          </div>
          <div className="editor-presence mono" aria-hidden="true">
            <i>Y</i>
            <i>C</i>
          </div>
        </div>
        <pre aria-label="Illustrative collaborative editing code">
          <code>
            <span className="muted">01 </span>
            <span className="orange">const</span> workspace = &#123;{"\n"}
            <span className="muted">02 </span> idea:{" "}
            <span className="accent">&quot;Build together&quot;</span>,{"\n"}
            <span className="muted">03 </span> transport:{" "}
            <span className="accent">&quot;Socket.io&quot;</span>,{"\n"}
            <span className="muted">04 </span> collaboration:{" "}
            <span className="orange">true</span>
            <span className="typing-caret" aria-hidden="true" />
            {"\n"}
            <span className="muted">05 </span>&#125;;{"\n\n"}
            <span className="muted">07 // One workspace. Shared context.</span>
          </code>
        </pre>
        <span className="collab-cursor" aria-hidden="true">
          ↖ <b>Collaborator</b>
        </span>
        <div className="editor-status mono">
          <span>◉ Live synchronization</span>
          <span>TypeScript</span>
        </div>
        <span className="demo-badge">
          COLLABORATION ILLUSTRATION / SAMPLE CODE
        </span>
      </div>
    );
  return (
    <div className="product-demo terminal-demo">
      <div className="window-bar">
        <span className="window-dots" aria-hidden="true">
          ● ● ●
        </span>
        <span>hammy / developer toolkit</span>
        <span aria-hidden="true">_</span>
      </div>
      <div className="terminal-content">
        <span className="mono accent">LESS CONTEXT SWITCHING.</span>
        <h4>
          Meet your API.
          <br />
          From the terminal.
        </h4>
        <div
          className="terminal-options"
          style={{ "--sel": selected } as React.CSSProperties}
        >
          {["Execute", "Save", "Explain"].map((label, i) => (
            <button
              key={label}
              aria-pressed={selected === i}
              onClick={() => setSelected(i)}
            >
              <span>0{i + 1}</span>
              {label} ↗
            </button>
          ))}
        </div>
        <p key={selected} className="terminal-description">
          {
            [
              "Send HTTP requests directly from a command-line workflow.",
              "Keep requests and collections in persistent local storage.",
              "Use Groq-powered AI to review requests and explain responses.",
            ][selected]
          }
        </p>
      </div>
      <span className="demo-badge">CAPABILITY EXPLORER / NOT CLI OUTPUT</span>
    </div>
  );
}

export function SkillExplorer({
  groups,
}: {
  groups: Record<string, string[]>;
}) {
  const names = Object.keys(groups);
  const [active, setActive] = useState(names[0]);
  return (
    <div className="skill-explorer">
      <div className="skill-categories" aria-label="Skill categories">
        {names.map((name, i) => (
          <button
            aria-pressed={active === name}
            aria-controls="skill-content"
            key={name}
            onClick={() => setActive(name)}
          >
            <span className="mono">0{i + 1}</span>
            {name}
            <span aria-hidden="true">↗</span>
          </button>
        ))}
      </div>
      <div id="skill-content" className="skill-content">
        <span className="mono muted">MY TOOLBOX / {active.toUpperCase()}</span>
        <ul key={active}>
          {groups[active].map((item, i) => (
            <li key={item} style={{ "--i": i } as React.CSSProperties}>
              {item}
              <span aria-hidden="true">↗</span>
            </li>
          ))}
        </ul>
        <p>Chosen for the problem. Connected by strong fundamentals.</p>
      </div>
    </div>
  );
}

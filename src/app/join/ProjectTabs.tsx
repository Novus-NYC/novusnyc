"use client";

import { useEffect, useState, type ReactNode } from "react";

const projects = [
  { id: "team", label: "Marketing" },
  { id: "restaurant", label: "Tech" },
];

export default function ProjectTabs({ children }: { children: [ReactNode, ReactNode] }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    function openLinkedExample() {
      const index = projects.findIndex(({ id }) => location.hash === "#" + id);
      if (index === -1) return;
      setActive(index);
      document.getElementById("examples")?.scrollIntoView();
    }

    openLinkedExample();
    window.addEventListener("hashchange", openLinkedExample);
    return () => window.removeEventListener("hashchange", openLinkedExample);
  }, []);

  return (
    <section id="examples" className="student-team relative isolate scroll-mt-20 overflow-hidden bg-n-purple/10 py-14">
      <div className="mx-auto max-w-5xl px-5 md:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p id="examples-label" className="font-body text-xs font-bold uppercase tracking-widest text-n-purple-dark">
            Example projects
          </p>
          <div role="tablist" aria-labelledby="examples-label" className="flex rounded-full border border-n-border bg-white/80 p-1">
            {projects.map(({ id, label }, index) => (
              <button
                key={id}
                id={id + "-tab"}
                type="button"
                role="tab"
                aria-selected={active === index}
                aria-controls={id + "-panel"}
                tabIndex={active === index ? 0 : -1}
                onClick={() => setActive(index)}
                onKeyDown={(event) => {
                  const { key } = event;
                  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
                  event.preventDefault();
                  const next = key === "Home" ? 0 : key === "End" ? 1 : 1 - index;
                  setActive(next);
                  document.getElementById(projects[next].id + "-tab")?.focus();
                }}
                className="min-w-24 rounded-full px-4 py-2 font-body text-sm font-semibold text-n-muted transition-colors hover:text-n-ink focus-visible:outline-n-purple-dark aria-selected:bg-n-ink aria-selected:text-white"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {projects.map(({ id }, index) => (
          <div key={id} id={id + "-panel"} role="tabpanel" aria-labelledby={id + "-tab"} hidden={active !== index} tabIndex={0}>
            {children[index]}
          </div>
        ))}
      </div>
    </section>
  );
}

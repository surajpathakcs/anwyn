import type { ReactElement, ReactNode } from "react";
import { HoloScreen } from "anwyn/holo-card";

interface Skill {
  id: string;
  name: string;
  kind: string;
  /** What shows through the screen's squares. */
  art: string;
  /** The colour of the small print. */
  tone: string;
  about: string;
  tools: readonly string[];
  icon: ReactNode;
}

/* Sample data. In your app this comes from wherever your content lives. */
export const skills: readonly Skill[] = [
  {
    id: "ai",
    name: "Machine learning",
    kind: "Intelligence",
    art: "radial-gradient(circle at 30% 25%, #ffae5c, transparent 45%), linear-gradient(135deg, #1a1466, #7b3bf2 45%, #f43f8e)",
    tone: "#c9a6ff",
    about: "Models fitted to real problems, and measured there.",
    tools: ["Python", "PyTorch", "Transformers", "Embeddings", "Vector search", "Evaluation", "Fine-tuning"],
    icon: (
      <path d="m12 3 1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3Z" />
    ),
  },
  {
    id: "backend",
    name: "Backend",
    kind: "Systems",
    art: "radial-gradient(circle at 75% 20%, #ff7a3d, transparent 40%), linear-gradient(160deg, #3b32e8, #c63fc8 55%, #ff4d5e)",
    tone: "#f49ad8",
    about: "Services that stay up, and say so when they don't.",
    tools: ["Node.js", "NestJS", "FastAPI", "REST", "GraphQL", "Caching", "Queues", "Rate limiting"],
    icon: (
      <>
        <rect x="2" y="2" width="20" height="8" rx="2" />
        <rect x="2" y="14" width="20" height="8" rx="2" />
        <path d="M6 6h.01M6 18h.01" />
      </>
    ),
  },
  {
    id: "frontend",
    name: "Frontend",
    kind: "Interface",
    art: "radial-gradient(circle at 25% 80%, #7b3bf2, transparent 45%), linear-gradient(140deg, #f43f8e, #ff7a3d 55%, #ffae5c)",
    tone: "#ffb27a",
    about: "Interfaces that feel quick, and work for everybody.",
    tools: ["TypeScript", "React", "Next.js", "CSS", "WebGL", "Accessibility", "Motion", "Testing"],
    icon: (
      <>
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="M10 4v4M2 8h20M6 4v4" />
      </>
    ),
  },
  {
    id: "data",
    name: "Data",
    kind: "Storage",
    art: "radial-gradient(circle at 70% 75%, #f43f8e, transparent 40%), linear-gradient(150deg, #1a1466, #3b32e8 50%, #7b3bf2)",
    tone: "#9ea2ff",
    about: "Schemas that still make sense two years later.",
    tools: ["PostgreSQL", "Redis", "SQLite", "MongoDB", "Migrations", "Indexing", "Backups"],
    icon: (
      <>
        <ellipse cx="12" cy="5" rx="9" ry="3" />
        <path d="M3 5v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0" />
      </>
    ),
  },
  {
    id: "cloud",
    name: "Infrastructure",
    kind: "Delivery",
    art: "radial-gradient(circle at 20% 20%, #3b32e8, transparent 45%), linear-gradient(130deg, #7b3bf2, #ff4d5e 50%, #ffae5c)",
    tone: "#ff9b8a",
    about: "From a merged change to everybody's screen, unattended.",
    tools: ["Docker", "Linux", "AWS", "Terraform", "GitHub Actions", "Monitoring", "Nginx"],
    icon: <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />,
  },
];

const pad = (n: number): string => String(n).padStart(2, "0");

/** One example of a face: the layout is all yours. */
export function SkillFace({ skill, at }: { skill: Skill; at: number }): ReactElement {
  return (
    <>
      <div className="flex items-baseline justify-between gap-[1em]">
        <h3 className="text-[1.55em] font-medium leading-[1.15] tracking-[-0.02em]">{skill.name}</h3>
        <span className="font-mono text-[1em] opacity-55">{pad(at + 1)}</span>
      </div>
      <HoloScreen background={skill.art} className="mt-[1em]">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-[6em]"
          aria-hidden="true"
        >
          {skill.icon}
        </svg>
      </HoloScreen>
      <p className="mt-[1em] font-mono text-[0.85em] uppercase tracking-[0.16em]" style={{ color: skill.tone }}>
        {skill.kind} · {skill.tools.length} skills
      </p>
      <p className="mt-[0.45em] text-[1.05em] leading-[1.4] text-white/60">{skill.about}</p>
      <p className="mt-[0.9em] flex-1 border-t border-white/10 pt-[0.9em] text-[1.1em] leading-[1.55] text-white/90">
        {skill.tools.join(" · ")}
      </p>
      <div className="mt-[0.8em] flex justify-between font-mono text-[0.78em] uppercase tracking-[0.12em] opacity-45">
        <span>Ada Marlowe</span>
        <span>
          ◆ {pad(at + 1)}/{pad(skills.length)}
        </span>
      </div>
    </>
  );
}

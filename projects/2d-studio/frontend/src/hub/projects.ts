export type HubSectionId = "studios" | "apps" | "bots";

export type HubProjectId =
  | "2d-studio"
  | "3d-studio-character"
  | "titanic-blender"
  | "cash-war"
  | "status-app"
  | "live-drawing-game"
  | "gta-countdown"
  | "padrebot";

export type HubRoute =
  | { view: "home" }
  | { view: "project"; projectId: HubProjectId };

export interface HubSectionMeta {
  id: HubSectionId;
  label: string;
}

export const HUB_SECTIONS: HubSectionMeta[] = [
  { id: "studios", label: "Studios & 3D" },
  { id: "apps", label: "Web Apps & Games" },
  { id: "bots", label: "Bots & Extensions" },
];

export interface HubProject {
  id: HubProjectId;
  section: HubSectionId;
  name: string;
  subtitle: string;
  badge: string;
  accentColor: string;
  hash: string;
}

export interface HubProjectStatus {
  id: HubProjectId;
  section: HubSectionId;
  section_label: string;
  name: string;
  subtitle: string;
  badge: string;
  accent_color: string;
  kind: "native" | "web_embed" | "gallery" | "runnable_app" | "web_embed_runnable" | "extension";
  folder: string;
  path: string;
  exists: boolean;
  file_count: number;
  size_mb: number;
  last_modified: string | null;
  port: number | null;
  live_url: string | null;
  embed_url: string | null;
  runnable: boolean;
  running: boolean;
  managed_by_hub: boolean;
  extra?: {
    renders?: { name: string; url: string; size_kb: number }[];
    manifest?: {
      manifest_version?: number;
      name?: string;
      version?: string;
      host_permissions?: string[];
      content_scripts?: { matches?: string[]; js?: string[] }[];
    };
  };
}

export const HUB_PROJECTS: HubProject[] = [
  {
    id: "2d-studio",
    section: "studios",
    name: "2D Studio",
    subtitle: "Autonomous 9:16 stick-figure motion graphics & -14 LUFS audio studio",
    badge: "9:16 ENGINE",
    accentColor: "#00E5FF",
    hash: "#studio/2d-studio",
  },
  {
    id: "3d-studio-character",
    section: "studios",
    name: "3D Character Dev",
    subtitle: "Interactive Samurai Starry Night 3D viewer, GLB mesh & Blender script",
    badge: "THREE.JS / BLENDER",
    accentColor: "#38BDF8",
    hash: "#project/3d-studio-character",
  },
  {
    id: "titanic-blender",
    section: "studios",
    name: "Titanic — Blender",
    subtitle: "Titanic exterior Blender scene, Python generators & 6 high-res renders",
    badge: "3D RENDERS",
    accentColor: "#F59E0B",
    hash: "#project/titanic-blender",
  },
  {
    id: "cash-war",
    section: "apps",
    name: "Cash War",
    subtitle: "Next.js 15 + Drizzle ORM full-stack web application",
    badge: "NEXT.JS 15",
    accentColor: "#10B981",
    hash: "#project/cash-war",
  },
  {
    id: "status-app",
    section: "apps",
    name: "STATUS NI",
    subtitle: "Northern Ireland live CCTV, air/rail, fuel & environmental operations monitor",
    badge: "LIVE INTEL",
    accentColor: "#6366F1",
    hash: "#project/status-app",
  },
  {
    id: "live-drawing-game",
    section: "apps",
    name: "DoodleDash.io",
    subtitle: "Live 3D multiplayer drawing & guessing game (Three.js + Socket.IO)",
    badge: "3D MULTIPLAYER",
    accentColor: "#EC4899",
    hash: "#project/live-drawing-game",
  },
  {
    id: "gta-countdown",
    section: "apps",
    name: "GTA VI Countdown",
    subtitle: "Interactive Vice City countdown & telemetry experience",
    badge: "WEB APP",
    accentColor: "#F97316",
    hash: "#project/gta-countdown",
  },
  {
    id: "padrebot",
    section: "bots",
    name: "Padrebot v10",
    subtitle: "Chrome MV3 Apex Meta, wallet & price alert extension for padre.gg",
    badge: "CHROME MV3",
    accentColor: "#A855F7",
    hash: "#project/padrebot",
  },
];

export function parseHubHash(hash: string): HubRoute {
  const clean = hash.replace(/^#\/?/, "").trim().toLowerCase();
  if (clean === "studio/2d-studio" || clean === "2d-studio" || clean === "project/2d-studio") {
    return { view: "project", projectId: "2d-studio" };
  }
  const match = HUB_PROJECTS.find(
    (p) => clean === `project/${p.id}` || clean === p.id
  );
  if (match) {
    return { view: "project", projectId: match.id };
  }
  return { view: "home" };
}

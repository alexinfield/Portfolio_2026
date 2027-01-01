import type { ComponentType } from "react";
import type { ProjectSlug } from "@/lib/portfolio";
import "./blocks.css";
import Luma from "./luma";
import Folio from "./mode";
import MolekuleGo from "./molekule-go";
import Ping from "./ping";
import HyphaeLight from "./hyphae";

export const nativeCases: Partial<Record<ProjectSlug, ComponentType>> = {
  luma: Luma,
  mode: Folio,
  "molekule-go": MolekuleGo,
  ping: Ping,
  hyphae: HyphaeLight,
};

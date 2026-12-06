"use client";

import { LiveRegion } from "components/hairline/LiveRegion/LiveRegion";
import { useAnnouncement } from "features/playground/architecture/viz/announcer";

export const LabAnnouncer = () => <LiveRegion visuallyHidden>{useAnnouncement()}</LiveRegion>;

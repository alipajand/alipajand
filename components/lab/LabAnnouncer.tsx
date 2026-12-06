"use client";

import { LiveRegion } from "components/hairline/LiveRegion/LiveRegion";
import { useAnnouncement } from "components/lab/announcer";

export const LabAnnouncer = () => <LiveRegion visuallyHidden>{useAnnouncement()}</LiveRegion>;

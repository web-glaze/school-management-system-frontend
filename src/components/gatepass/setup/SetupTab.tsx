"use client";

import { useState } from "react";
import { PillTabs } from "../shared";
import GatesPanel from "./GatesPanel";
import HostelStudentsPanel from "./HostelStudentsPanel";
import HostelsPanel from "./HostelsPanel";

const PANELS = [
  { value: "hostels", label: "Hostels" },
  { value: "students", label: "Students" },
  { value: "gates", label: "Gates" },
];

export default function SetupTab() {
  const [panel, setPanel] = useState("hostels");

  return (
    <div className="space-y-4">
      <PillTabs size="sub" tabs={PANELS} value={panel} onChange={setPanel} />

      {panel === "hostels" && <HostelsPanel />}
      {panel === "students" && <HostelStudentsPanel />}
      {panel === "gates" && <GatesPanel />}
    </div>
  );
}
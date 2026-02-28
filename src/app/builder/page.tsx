"use client";

import dynamic from "next/dynamic";

const BuilderShell = dynamic(
  () => import("@/components/builder/builder-shell").then((m) => m.BuilderShell),
  { ssr: false },
);

export default function BuilderPage() {
  return <BuilderShell />;
}

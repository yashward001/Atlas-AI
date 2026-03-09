import { Component } from "@/components/ui/etheral-shadow";

export default function DemoEtheralShadow() {
  return (
    <div className="flex h-screen w-full items-center justify-center">
      <Component
        animation={{ scale: 100, speed: 90 }}
        color="rgba(128, 128, 128, 1)"
        noise={{ opacity: 1, scale: 1.2 }}
        sizing="fill"
      />
    </div>
  );
}


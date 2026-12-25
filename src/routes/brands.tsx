import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/brands")({
  head: () => ({ meta: [{ title: "For Brands — Hire AI Filmmakers & Creators | JOMOVERSE" }, { name: "description", content: "Your Next Big Campaign Could Be AI-Powered. Discover and hire talented AI creators and filmmakers." }, { property: "og:title", content: "For Brands — Hire AI Filmmakers & Creators | JOMOVERSE" }, { property: "og:description", content: "Your Next Big Campaign Could Be AI-Powered. Discover and hire talented AI creators and filmmakers." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  beforeLoad: () => { throw redirect({ to: '/dashboard/brand', statusCode: 301 }); },
});

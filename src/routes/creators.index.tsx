import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/creators/")({
  head: () => ({ meta: [{ title: "For AI Creators — Join and Get Hired | JOMOVERSE" }, { name: "description", content: "Your Creativity Deserves a Global Stage Build your AI portfolio, get discovered by brands and get hired." }, { property: "og:title", content: "For AI Creators — Join and Get Hired | JOMOVERSE" }, { property: "og:description", content: "Your Creativity Deserves a Global Stage Build your AI portfolio, get discovered by brands and get hired." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  beforeLoad: () => { throw redirect({ to: '/dashboard/creator', statusCode: 301 }); },
});

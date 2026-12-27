import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PlayToCourse — Turn YouTube videos into courses you finish",
    short_name: "PlayToCourse",
    description:
      "PlayToCourse turns long YouTube videos into structured, finishable courses with lessons, study notes, quizzes, placement checks, a daily plan and trophies for finishing.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#FCFCFA",
    theme_color: "#FCFCFA",
    categories: ["education", "productivity"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}

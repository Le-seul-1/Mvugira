import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mvugira — Votre voix compte" },
      {
        name: "description",
        content:
          "Mvugira : plateforme pour les jeunes du Burundi permettant de signaler abus et corruption en toute sécurité.",
      },
      { property: "og:title", content: "Mvugira — Votre voix compte" },
      {
        property: "og:description",
        content:
          "Signaler abus et corruption en toute sécurité — promouvoir la paix et la justice.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  useEffect(() => {
    window.location.replace("/mvugira/index.html");
  }, []);
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        fontFamily: "system-ui",
        color: "#0B6E4F",
      }}
    >
      Chargement de Mvugira…
    </div>
  );
}

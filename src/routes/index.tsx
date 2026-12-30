import { createFileRoute } from "@tanstack/react-router";
import { Calculator } from "@/components/solar/Calculator";
import { Day } from "@/components/solar/Day";
import { Nav } from "@/components/solar/Nav";
import { Process } from "@/components/solar/Process";
import { Contact, FAQ, Solutions } from "@/components/solar/Sections";
import { Stage } from "@/components/solar/Stage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Suryavan Solar | Rooftop Solar for Homes & Businesses in India" },
      {
        name: "description",
        content:
          "Generate your own clean energy and cut electricity bills. Calculate your solar savings and get a free consultation.",
      },
      { property: "og:title", content: "Suryavan Solar | Your roof can pay the bill" },
      {
        property: "og:description",
        content: "Calculate your solar savings and get a free rooftop solar consultation in India.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div id="top">
      <a href="#day" className="skip">
        Skip the animation
      </a>
      <Nav />
      <main>
        <Stage />
        <Day />
        <Calculator />
        <Solutions />
        <Process />
        <FAQ />
        <Contact />
      </main>
    </div>
  );
}

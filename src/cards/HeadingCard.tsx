import { defineCard, type CardProps } from "./types";

type Options = { text: string };

function Heading({ options }: CardProps<Options>) {
  return <h2 className="card-heading">{options.text || "Heading"}</h2>;
}

export const headingCard = defineCard<Options>({
  type: "heading",
  name: "Heading",
  group: "At a glance",
  description: "A label above a group of cards",
  size: { w: 12, h: 1 },
  minSize: { w: 2, h: 1 },
  defaults: { text: "Heading" },
  fields: [{ key: "text", label: "Text", kind: "text", placeholder: "Lights" }],
  Component: Heading,
});

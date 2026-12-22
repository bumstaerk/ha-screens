// The ha-screens API for demo mode: screens kept in this browser's localStorage.
import type { Api } from "../ha/api";
import { layoutSchema, type Screen } from "../../shared/screen";

const KEY = "ha-screens:demo-screens";
const load = (): Screen[] => JSON.parse(localStorage.getItem(KEY) ?? "[]");
const store = (list: Screen[]) => localStorage.setItem(KEY, JSON.stringify(list));

const slugFor = (name: string, taken: string[]) => {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "screen";
  let slug = base;
  for (let i = 2; taken.includes(slug); i++) slug = `${base}-${i}`;
  return slug;
};

export const demoApi: Api = {
  async listScreens() {
    return load().sort((a, b) => a.name.localeCompare(b.name));
  },
  async getScreen(id) {
    const s = load().find((x) => x.id === id);
    if (!s) throw new Error("No such screen.");
    return s;
  },
  async createScreen(input) {
    const list = load();
    const at = new Date().toISOString();
    const s: Screen = {
      id: crypto.randomUUID(), slug: slugFor(input.name, list.map((x) => x.slug)), name: input.name,
      layout: layoutSchema.parse(input.layout ?? {}), createdAt: at, updatedAt: at,
    };
    store([...list, s]);
    return s;
  },
  async updateScreen(id, patch) {
    const list = load();
    const s = list.find((x) => x.id === id);
    if (!s) throw new Error("No such screen.");
    if (patch.name !== undefined && patch.name !== s.name) {
      s.name = patch.name;
      s.slug = slugFor(patch.name, list.filter((x) => x.id !== id).map((x) => x.slug));
    }
    if (patch.layout) s.layout = layoutSchema.parse(patch.layout);
    s.updatedAt = new Date().toISOString();
    store(list);
    return s;
  },
  async deleteScreen(id) {
    store(load().filter((x) => x.id !== id));
  },
};

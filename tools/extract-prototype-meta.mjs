import fs from "node:fs";
import vm from "node:vm";

const appCode = fs.readFileSync("docs/prototypes/high-fidelity/app.js", "utf8");
const sandbox = {
    console,
    document: {
        querySelector: () => ({
            innerHTML: "",
            textContent: "",
            dataset: {},
            classList: { toggle() {}, add() {}, remove() {} },
            addEventListener() {},
            querySelectorAll() {
                return [];
            },
        }),
        querySelectorAll: () => [],
        addEventListener() {},
    },
    window: { location: { hash: "" }, addEventListener() {} },
};
vm.createContext(sandbox);
vm.runInContext(
    `${appCode}\nglobalThis.__screens = screens; globalThis.__screenCatalog = screenCatalog; globalThis.__extras = extraScreenDefinitions;`,
    sandbox,
);

const screens = sandbox.__screens;
const screenCatalog = sandbox.__screenCatalog;
const extras = sandbox.__extras;

const navByKey = {};
for (const item of screenCatalog) {
    if (Array.isArray(item)) navByKey[item[0]] = item[2] || "home";
}

const meta = {};

for (const row of extras) {
    const [key, _label, id, title, priority, summary, _image, nav, back] = row;
    meta[key] = { id, title, priority, summary, nav, back };
}

for (const key of Object.keys(screens)) {
    const s = screens[key];
    if (!meta[key]) {
        meta[key] = {
            id: s.id || "",
            title: s.title || key,
            priority: s.priority || "P1",
            summary: s.summary || "",
            nav: navByKey[key] || "home",
            back: "home",
        };
    }
}

const bs = String.fromCharCode(92);
const esc = (s) => (s || "").split(bs).join(bs + bs).split('"').join(bs + '"');

const order = Object.keys(meta).sort();
const lines = order.map((k) => {
    const m = meta[k];
    return `    "${k}": { id: "${esc(m.id)}", title: "${esc(m.title)}", priority: "${esc(m.priority)}", summary: "${esc(m.summary)}", nav: "${esc(m.nav)}", back: "${esc(m.back)}" },`;
});

const out =
    `const PROTOTYPE_SCREEN_META: Record<string, { id: string; title: string; priority: string; summary: string; nav: string; back: string }> = {\n` +
    lines.join("\n") +
    `\n};\n`;

process.stdout.write(out);

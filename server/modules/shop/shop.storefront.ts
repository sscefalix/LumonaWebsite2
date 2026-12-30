export type StorefrontNames = Map<number, string>;

type Tag = { closing: boolean; name: string; attrs: Record<string, string> };

function parseAttributes(source: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const pattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source))) {
    const key = match[1].toLowerCase();
    attrs[key] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  return attrs;
}

function readTag(raw: string): Tag | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("!")) return null;
  const closing = trimmed.startsWith("/");
  const body = closing ? trimmed.slice(1).trim() : trimmed;
  const spaceIndex = body.search(/[\s/>]/);
  const name = (
    spaceIndex === -1 ? body : body.slice(0, spaceIndex)
  ).toLowerCase();
  if (!name) return null;
  if (!closing && body.endsWith("/")) {
    return {
      closing: false,
      name,
      attrs: parseAttributes(body.slice(name.length, -1)),
    };
  }
  return {
    closing,
    name,
    attrs: parseAttributes(body.slice(name.length)),
  };
}

/** Разбор HTML витрины Colibri: категории и привязка товаров к ним. */
export function parseStorefrontNames(html: string): StorefrontNames {
  const labels = new Map<string, string>();
  const cards = new Map<number, string[]>();
  let activeFilter: string | null = null;

  const tokenPattern = /<([^>]+)>|([^<]+)/g;
  let token: RegExpExecArray | null;
  while ((token = tokenPattern.exec(html))) {
    if (token[2] !== undefined) {
      const text = token[2].trim();
      if (activeFilter !== null && text) labels.set(activeFilter, text);
      continue;
    }
    const tag = readTag(token[1]);
    if (!tag) continue;
    if (tag.closing) {
      if (tag.name === "span") {
        activeFilter = null;
      }
      continue;
    }
    const classes = (tag.attrs.class ?? "").split(/\s+/).filter(Boolean);
    const selector = tag.attrs["data-filter"] ?? "";
    if (
      tag.name === "span" &&
      classes.includes("category") &&
      selector.startsWith(".")
    ) {
      activeFilter = selector.slice(1);
    }
    const rawId = (tag.attrs.id ?? "").replace(/^product-/, "");
    if (classes.includes("filter-item") && /^\d+$/.test(rawId)) {
      cards.set(Number(rawId), classes);
    }
  }

  const names: StorefrontNames = new Map();
  for (const [productId, classes] of cards) {
    let label: string | undefined;
    for (const className of classes) {
      const value = labels.get(className);
      if (value !== undefined) label = value;
    }
    if (label !== undefined) names.set(productId, label);
  }
  return names;
}

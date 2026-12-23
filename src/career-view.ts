// Contracts, the locker and the report of a run on the menu.
import { bonus, locker, rankOf, type career } from "./career";

type Career = ReturnType<typeof career>;
export type Report = { title: string; lines: [string, string][] };
const el = (tag: string, name = "", text = "") => {
  const e = document.createElement(tag);
  if (name) e.className = name;
  if (text) e.textContent = text;
  return e;
};
export function careerView(
  root: HTMLElement,
  mine: Career,
  change: () => void,
  signal: AbortSignal,
) {
  let open = false,
    report: Report | undefined,
    share = "";
  const track = (part: number) => {
    const t = el("div", "track"),
      f = el("i");
    f.style.width = Math.min(100, part * 100) + "%";
    t.append(f);
    return t;
  };
  function draw() {
    const { state } = mine,
      rank = rankOf(state.earned);
    root.replaceChildren();
    if (report) {
      const box = el("div", "report");
      box.append(el("strong", "", report.title));
      const grid = el("dl");
      for (const [k, v] of report.lines)
        grid.append(el("dt", "", k), el("dd", "", v));
      box.append(grid);
      const button = el("button", "", share || "Share this run");
      button.dataset.act = "share";
      box.append(button);
      root.append(box);
    }
    const head = el("div", "rank");
    head.append(
      el("strong", "", rank.name),
      el("span", "", state.tags + " tags"),
    );
    if (rank.next) {
      head.append(
        track((state.earned - rank.from) / (rank.next[0] - rank.from)),
        el(
          "small",
          "",
          `${rank.next[0] - state.earned} more to ${rank.next[1]}`,
        ),
      );
    }
    root.append(head);
    const jobs = el("div", "jobs");
    jobs.append(
      el("strong", "", "Today’s contracts"),
      el("small", "", `All three pay ${bonus} extra`),
    );
    mine.today.forEach((c, i) => {
      const row = el("div", state.paid[i] ? "job done" : "job");
      row.append(
        el("span", "", (state.paid[i] ? "✓ " : "") + c.text),
        el(
          "em",
          "",
          state.paid[i]
            ? "Paid"
            : c.goal > 1
              ? `${Math.floor(state.progress[i])} / ${c.goal} · ${c.pay}`
              : String(c.pay),
        ),
        track(state.progress[i] / c.goal),
      );
      jobs.append(row);
    });
    root.append(jobs);
    const toggle = el(
      "button",
      "toggle",
      open
        ? "Close locker"
        : `Locker · ${state.owned.length} / ${locker.length}`,
    );
    toggle.dataset.act = "locker";
    toggle.setAttribute("aria-expanded", String(open));
    root.append(toggle);
    if (!open) return;
    const shelf = el("div", "shelf");
    for (const item of locker) {
      const own = state.owned.includes(item.id),
        used = state.used.includes(item.id),
        b = el("button", own ? "own" : "") as HTMLButtonElement;
      b.dataset.item = item.id;
      b.disabled = !own && state.tags < item.cost;
      if (own) b.setAttribute("aria-pressed", String(used));
      if (item.color !== undefined)
        b.style.setProperty(
          "--chip",
          "#" + item.color.toString(16).padStart(6, "0"),
        );
      b.append(
        el("strong", item.color === undefined ? "" : "chip", item.name),
        el("span", "", item.text),
        el("em", "", used ? "In use" : own ? "Use" : item.cost + " tags"),
      );
      shelf.append(b);
    }
    shelf.append(
      el(
        "small",
        "",
        "Used from the next new run. Daily runs start the same for everyone.",
      ),
    );
    root.append(shelf);
  }
  root.addEventListener(
    "click",
    (e) => {
      const b = (e.target as HTMLElement).closest("button");
      if (!b) return;
      if (b.dataset.act === "locker") open = !open;
      else if (b.dataset.act === "share") return void send();
      else if (b.dataset.item && mine.use(b.dataset.item)) change();
      draw();
    },
    { signal },
  );
  // Only when asked: the phone's share sheet, or the clipboard.
  async function send() {
    if (!report) return;
    const text = [
      "Worlds Beyond · Dead Streets",
      report.title,
      ...report.lines.map(([k, v]) => `${k}: ${v}`),
      location.origin + "/?world=zombie",
    ].join("\n");
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        share = "Copied";
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") share = "Could not share";
    }
    draw();
  }
  return {
    draw,
    show(next: Report | undefined) {
      report = next;
      share = "";
      draw();
    },
  };
}

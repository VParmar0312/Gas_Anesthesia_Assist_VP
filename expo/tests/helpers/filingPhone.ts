/**
 * The filing screen's own code (app/file/[id].tsx) with a Playwright page as its ACGME tab, on the mock host
 * (tests/mock-acgme). For the browser tests in tests/e2e. Synthetic cases only.
 */
import type { TestContext } from "node:test";
import assert from "node:assert/strict";
import { chromium, type Page } from "playwright";
import { readyToFile } from "../../content/acgme/batch";
import * as devSite from "../../content/acgme/devSite";
import { fieldMap } from "../../content/acgme/fieldmap";
import type { FilingState } from "../../content/acgme/filingStatus";
import { defaultLists, startMockAcgme } from "../mock-acgme/server";
import { PATHS, type ProgramLists } from "../mock-acgme/pages";
import { row } from "./cases";
import { Disk, IosStorage } from "./iosStorage";
import { appStores, button, press, screen, textIn } from "./screen";

/** The day of every case here. */
export const DAY = "2026-12-20";

export async function until(what: string, ok: () => unknown) {
  for (let i = 0; i < 200; i++) {
    if (ok()) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  assert.fail(`never: ${what}`);
}

/** The resident's own keys choose option `n` of a list: Playwright's selectOption fires events as a script does. */
export async function pickByKeys(page: Page, label: string, n: number) {
  const list = page.locator(`label:text-is("${label}") + select`);
  const [first, now] = await list.evaluate((s: HTMLSelectElement, i) => [s.options[i].text[0], s.selectedIndex] as const, n);
  await list.focus();
  for (let at = now, i = 0; at !== n; i++) {
    assert.ok(i < 20, `${label} never reached option ${n}`);
    await page.keyboard.press(first);
    at = await list.evaluate((s: HTMLSelectElement) => s.selectedIndex);
  }
}

type Options = {
  /** ACGME answers Submit on the form's own address. */
  direct?: boolean;
  /** The kind of message from the page that is lost. */
  lost?: string;
  /** The names on ACGME's form. */
  lists?: ProgramLists;
  /** What the resident's own phone already knows of its filings. */
  filing?: Record<string, FilingState>;
  /** Changes ACGME's form, or its list, as it is sent to the tab. */
  form?: (html: string) => string;
  list?: (html: string) => string;
  /** This phone after Gas was closed: what it had saved, and no more. */
  disk?: Disk;
  /** A phone still on the old stores, with its own cases: the move to the new store is refused (ADR-007). */
  old?: Disk;
};

export async function phone(t: TestContext, ids: string[], { direct = false, lost = "", lists = defaultLists, filing, form, list, disk, old }: Options = {}) {
  const mock = await startMockAcgme(0, fieldMap, lists, direct);
  const browser = await chromium.launch();
  const drawnScreens: { close: () => void }[] = [];
  t.after(async () => {
    // A screen still open would keep the app's clock, and this test process, running.
    drawnScreens.forEach((s) => s.close());
    await browser.close();
    await mock.close();
  });
  const raw = new IosStorage(old ?? disk);
  const { data } = appStores(t, raw.disk, raw);
  if (old) {
    raw.refuse = () => true;
    await data.caseRecords.load();
    raw.refuse = () => false;
  }
  await Promise.all(
    [data.acgmeCaseStore, data.filingStore, data.acgmeSiteStore, data.workspaceStore].map((s) => (s as { load(): Promise<unknown> }).load()),
  );
  if (!old && !disk) await data.acgmeCaseStore.update(() => ids.map((id) => row(id, DAY)));
  if (filing) await data.filingStore.update(() => filing);
  const mode = devSite.hostModeFor(true, mock.url);
  const context = await browser.newContext();
  for (const [path, change] of [[PATHS.entry, form], [PATHS.list, list]] as const)
    if (change)
      await context.route(`**${path}`, async (r) => {
        if (r.request().method() !== "GET") return r.continue();
        const answer = await r.fetch({ maxRedirects: 0 });
        await r.fulfill(answer.status() === 200 ? { response: answer, body: change(await answer.text()) } : { response: answer });
      });
  const status = (id = ids[0]) => data.filingStore.snapshot().data[id];
  const replaced: string[] = [];
  const ready = () => readyToFile(data.acgmeCaseStore.snapshot().data, data.filingStore.snapshot().data, undefined, "2026-12-23").map((c) => c.caseId);
  /** The question before "Not on ACGME" is taken: how often it was asked, and the answer. */
  const asked = { times: 0, yes: false };
  /** The lock cover, over every screen. */
  const cover = { on: false };

  /** The filing screen of one case, and the page in its tab. */
  const file = (id: string, params: object = {}) => {
    const el = (type: unknown, props: object, key?: string) => ({ type, props, key });
    const s = screen(
      "app/file/[id].tsx",
      data,
      {
        "react/jsx-runtime": { jsx: el, jsxs: el, Fragment: "Fragment" },
        "expo-router": {
          useIsFocused: () => true,
          useRouter: () => ({ replace: (to: string) => replaced.push(to) }),
          useLocalSearchParams: () => ({ id, ...params }),
        },
        "features/filing/AcgmeTab": { __esModule: true, default: "AcgmeTab", webViewAvailable: () => true, ACGME_START: "https://apps.acgme.org/ads/" },
        "features/filing/MatchCardView": { __esModule: true, default: "MatchCardView" },
        "content/acgme/devSite": { ...devSite, acgmeHostMode: () => mode },
        "features/AppLock": { lockedNow: () => false, useScreenCover: () => cover.on },
        "features/filing/confirmForget": { NOT_ON_LIST: {}, browserConfirm: () => undefined, confirmForget: async () => (asked.times++, asked.yes) },
      },
      true,
    );
    drawnScreens.push(s);
    const drawn = (type: string) => s.draw().find((n) => n.type === type) as any;
    const tab = () => drawn("AcgmeTab");
    const card = () => drawn("MatchCardView")?.props;
    const said = () => s.draw().map(textIn).join(" ");
    const ran: string[] = [];
    let key: unknown = "none";
    let page!: Page;
    /** Draws the tab: a new key is a new web view at its start address. */
    const mount = async () => {
      const x = tab();
      assert.notEqual(x.key, key, "a new tab, not the dead one");
      key = x.key;
      const p = (page = await context.newPage());
      await p.exposeFunction("__gasBridge", (m: string) => {
        if (!lost || !m.includes(`"${lost}"`)) tab().props.onMessage(m);
      });
      x.props.ref.current = {
        inject: (code: string) => {
          ran.push(code);
          void p.evaluate(code).catch(() => {});
        },
        reload: () => void p.reload().catch(() => {}),
      };
      await p.goto(devSite.firstAddress(mode, x.props.start, () => false, ""));
    };
    const loaded = () => tab().props.onLoaded(page.url());
    return {
      card, said, ran, tab, mount, loaded,
      spoken: s.spoken,
      /** The resident leaves the filing screen. */
      leave: s.close,
      page: () => page,
      titles: () => s.draw().map((n) => n.props.title).filter(Boolean) as string[],
      press: (title: string) => press(s.draw(), title),
      off: (title: string) => !!button(s.draw(), title).disabled,
      signIn: async () => {
        assert.ok(page.url().endsWith(PATHS.signIn), page.url());
        loaded();
        await page.fill("#u", "a");
        await page.fill("#p", "b");
        await page.click("button[type=submit]");
        await page.waitForURL(`**${PATHS.entry}`);
        // A page changed on its way here is not served after a redirect.
        if (form) await page.goto(mock.url + PATHS.entry);
        loaded();
      },
      ready: () => until("a ready card", () => card()?.card.ready),
      pick: (label: string, n: number) => pickByKeys(page, label, n),
      /** The resident's own keys in a date or text field. */
      type: async (selector: string, keys: string) => {
        await page.focus(selector);
        await page.keyboard.type(keys);
      },
      go: async (path: string) => {
        await page.goto(mock.url + path);
        loaded();
      },
      /** The page's process ends, and ACGME asks for the sign-in again. */
      die: async () => {
        await context.clearCookies();
        const gone = page.waitForEvent("crash");
        const cdp = await context.newCDPSession(page);
        cdp.send("Page.crash").catch(() => {});
        await gone;
        tab().props.onClosed();
      },
    };
  };
  return { raw, mock, context, data, status, ready, asked, cover, replaced, file, lose: (kind: string) => void (lost = kind) };
}

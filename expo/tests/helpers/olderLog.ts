/** The older-log offer on the Log tab, answered as a resident does: its button, the ACGME question, then the button that adds. */
import type { Answer } from "../../content/acgme/onAcgme";
import * as logListsModel from "../../features/log/logListsModel";
import * as olderLogModel from "../../features/log/olderLogModel";
import { press, screen } from "./screen";

export function olderLog(data: Parameters<typeof screen>[1], place = "banner", more: Record<string, object> = {}) {
  const s = screen("features/log/OlderLog.tsx", data, { ...more, "features/log/logListsModel": logListsModel, "features/log/olderLogModel": olderLogModel });
  const draw = () => s.draw("OlderLog", { place });
  const titles = () => draw().map((n) => n.props.title).filter(Boolean) as string[];
  const question = () => draw().find((n) => n.type === "OnAcgmeQuestion")?.props;
  const settled = () => data.caseRecords.change((lists) => ({ next: lists, result: undefined }));
  return {
    draw,
    titles,
    question,
    offer: () => titles().find((x) => /older case/.test(x)),
    /** Taps the button whose title starts with this, and waits for the write. */
    tap: async (start: string) => {
      const title = titles().find((x) => x.startsWith(start));
      await press(draw(), title ?? start);
      await settled();
    },
    bring: async (answer: Answer = "No") => {
      const title = titles().find((x) => /older case/.test(x));
      if (!title) return;
      await press(draw(), title);
      question()!.onAnswer(answer);
      await press(draw(), titles().find((x) => /^Bring \d+ in/.test(x))!);
      await settled();
    },
  };
}

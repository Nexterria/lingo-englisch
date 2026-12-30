import assert from "node:assert/strict";
import test from "node:test";

import {
  dailyText,
  DIALOGS,
  FAMILIES,
  GRAMMAR,
  PHRASES,
  READING,
} from "./content";
import { diffWords, mistakeSpots, mostlySame, sameSentence } from "./diff";
import { accuracyOf, topicPassed, topicState, weakTopics } from "./progress";
import {
  nearlySame,
  SITUATIONS,
  situationById,
  situationOpen,
  understand,
} from "./situations";

test("dictation: case and punctuation do not count, words do", () => {
  assert.ok(sameSentence("I don't know.", "i don’t know"));
  assert.deepEqual(
    diffWords("She is at home.", "she at the home").map((p) => p.state),
    ["ok", "missing", "ok", "extra", "ok"]
  );
});

test("a dictation is only a mistake to practise when half of it is there", () => {
  assert.ok(mostlySame("My brother likes tea", "my brother like tea"));
  assert.ok(!mostlySame("My brother likes tea", "this is a test"));
});

test("every grammar mistake can be tapped", () => {
  assert.deepEqual([...mistakeSpots("He are my friend.", "He is my friend.")], [1]);
  assert.deepEqual([...mistakeSpots("She working today.", "She is working today.")], [0, 1]);
  for (const [slug, topic] of Object.entries(GRAMMAR))
    for (const e of topic!.errors)
      assert.ok(mistakeSpots(e.wrong, e.right).size > 0, `${slug}: ${e.wrong}`);
});

test("grammar practice is complete and its order has no circle", () => {
  for (const [slug, topic] of Object.entries(GRAMMAR)) {
    const visit = (s: string, path: string[]) => {
      assert.ok(GRAMMAR[s], `${slug}: ${s}`);
      assert.ok(!path.includes(s), `circle at ${s}`);
      GRAMMAR[s]!.requires.forEach((r) => visit(r, [...path, s]));
    };
    visit(slug, []);
    for (const gap of topic!.gaps) {
      assert.equal(new Set(gap.options).size, 3, gap.sentence);
      assert.equal(gap.sentence.split("___").length, 2);
    }
  }
});

test("a topic is never safe after one round", () => {
  const day = (activityDate: string, correct = true) => ({ activityDate, correct });
  const one = Array.from({ length: 12 }, () => day("2026-12-30"));
  assert.equal(topicState([], true), "open");
  assert.equal(topicState([], false), "locked");
  assert.equal(topicState(one, true), "practised");
  assert.equal(topicState([...one, day("2026-12-31")], true), "safe");
  assert.equal(
    topicState([...one, ...Array.from({ length: 3 }, () => day("2026-12-31", false))], true),
    "practised"
  );
  assert.equal(topicPassed(one), true);
  assert.equal(topicPassed(one.slice(0, 4)), false);
});

test("weak topics and accuracy come from real answers only", () => {
  const row = (topic: string, correct: boolean) => ({
    skill: "grammar" as const, topic, term: null, active: false, correct, activityDate: "2026-12-30",
  });
  const rows = [row("a", false), row("a", false), row("a", true), row("b", true), row("b", true), row("b", true), row("c", false)];
  assert.deepEqual(weakTopics(rows).map((w) => w.topic), ["a"]);
  assert.equal(accuracyOf([]), null);
  assert.equal(accuracyOf(rows.slice(0, 3)), 33);
});

test("texts, dialogues and phrases are complete", () => {
  for (const source of [...READING, ...DIALOGS])
    for (const q of source.questions)
      if (q.order) assert.equal(new Set(q.order).size, q.order.length);
      else assert.ok(q.options![q.answer!], `${source.id}: ${q.q}`);
  assert.equal(new Set(READING.map((r) => r.id)).size, READING.length);
  assert.ok(FAMILIES.every((f) => f.members.length > 1));
  assert.ok(Object.values(PHRASES).flat().every((p) => p.fa && p.example));
  assert.equal(dailyText("A1", "2026-12-30").level, "A1");
  assert.notEqual(dailyText("A1", "2026-12-30").id, dailyText("A1", "2026-12-31").id);
});

test("situations: every step can be reached, every sample answer works", () => {
  for (const s of SITUATIONS) {
    const reached = new Set(["start"]);
    for (const id of reached) {
      const step = s.steps[id];
      assert.ok(step, `${s.id}/${id}`);
      if (step.end) continue;
      for (const branch of step.branches!) {
        reached.add(branch.next);
        for (const say of branch.say)
          assert.equal(understand(step, say)?.branch.next, branch.next, `${s.id}/${id}: ${say}`);
      }
      assert.equal(step.wrong!.length, 2, `${s.id}/${id}`);
    }
    assert.deepEqual([...reached].sort(), Object.keys(s.steps).sort(), s.id);
  }
});

test("situations: typing mistakes, politeness and no", () => {
  const cafe = situationById("cafe")!;
  assert.equal(understand(cafe.steps.start, "a cofee")?.branch.next, "milk");
  assert.equal(understand(cafe.steps.start, "coffee")?.impolite, true);
  assert.equal(understand(cafe.steps.start, "I am tall"), null);
  assert.equal(understand(situationById("shopping")!.steps.other, "No, it is not good"), null);
  assert.ok(nearlySame("staiton", "station"));
  assert.ok(!nearlySame("tea", "ten"));
  const doctor = situationById("doctor")!;
  assert.equal(situationOpen(doctor, "A1", new Set()), false);
  assert.equal(situationOpen(doctor, "A2", new Set()), true);
  assert.equal(situationOpen(doctor, "A1", new Set(["hello", "cafe", "shopping"])), true);
});

// Builds the six design references as static HTML (example texts, no real data).
// 1. node docs/design/mockups/build.mjs
// 2. npx tailwindcss -c docs/design/mockups/tailwind.config.ts -i app/globals.css -o docs/design/mockups/style.css
// 3. open the files in a browser at 1440x900 and take a picture
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const card = "rounded-2xl border border-border bg-card p-5 shadow-card";
const btn = "inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-b-[3px] px-6 font-bold";
const primary = `${btn} border-lingo-primaryPressed bg-lingo-primary text-white`;
const plain = `${btn} border-border bg-card`;
const bar = (p, c = "bg-lingo-primary", h = "h-2.5") =>
  `<div class="${h} w-full overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full ${c}" style="width:${p}%"></div></div>`;
const badge = (t, c = "bg-lingo-primarySoft text-brand-700") => `<span class="rounded-full px-2.5 py-0.5 text-xs font-bold ${c}">${t}</span>`;
const gold = "bg-lingo-goldSoft text-lingo-goldForeground";
const en = (t, c = "") => `<bdi lang="en" dir="ltr" class="${c}">${t}</bdi>`;

const shell = (title, body, { dark = false, nav = true, main = "max-w-[1080px]" } = {}) => `<!doctype html>
<html lang="fa" dir="rtl" class="${dark ? "dark" : ""}"><head><meta charset="utf-8"><title>${title}</title>
<link rel="stylesheet" href="../../../node_modules/vazirmatn/Vazirmatn-Variable-font-face.css"><link rel="stylesheet" href="style.css"></head>
<body class="font-fa"><p class="fixed bottom-2 left-3 z-10 text-[11px] text-muted-foreground">نمونهٔ طراحی – داده‌ها ساختگی هستند</p>
${nav ? `<header class="flex h-14 items-center gap-4 border-b border-border bg-card px-6"><b class="text-xl font-extrabold text-brand-600">لینگو</b>
<span class="ms-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ${gold}">🔥 ۱۲ روز</span><span class="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm font-bold">⭐ ۲٬۴۶۰</span><span class="grid h-10 w-10 place-items-center rounded-full border border-border">${dark ? "☀️" : "🌙"}</span></header>
<span class="fixed right-5 top-[430px] z-20 grid h-14 w-14 place-items-center rounded-full border border-b-[3px] border-brand-300 bg-card text-[26px] shadow-float">📚</span>` : ""}
<main class="mx-auto ${main} px-6 py-7">${body}</main></body></html>`;

const skills = [["📖", "خواندن", 62], ["🎧", "شنیدن", 48], ["🗣️", "صحبت کردن", 21], ["🧩", "گرامر", 55]];
const week = [["ش", 60], ["ی", 85], ["د", 40], ["س", 100], ["چ", 70], ["پ", 30], ["ج", 8]];

const dashboard = `
<h1 class="text-3xl font-extrabold">سلام! آمادهٔ ده دقیقه انگلیسی هستی؟</h1>
<p class="mt-1 text-muted-foreground">سطح تو: ${en("A2")} · درس ۱۸ از ۹۶</p>
<div class="mt-6 grid grid-cols-3 gap-5">
 <section class="col-span-2 flex items-center gap-6 rounded-2xl bg-lingo-primary p-7 text-white shadow-card">
  <span class="grid h-24 w-24 shrink-0 place-items-center rounded-2xl bg-white/15 text-5xl">🏠</span>
  <div class="flex-1"><p class="text-sm font-bold opacity-90">ادامه بده · خانه و زندگی</p><h2 class="mt-1 text-2xl font-extrabold">${en("kitchen, window, clean, open")}</h2>
  <div class="mt-3 flex items-center gap-3"><div class="h-2.5 flex-1 rounded-full bg-white/25"><div class="h-full w-2/5 rounded-full bg-white"></div></div><span class="text-sm font-bold">۴ از ۱۰</span></div></div>
  <span class="inline-flex h-14 items-center rounded-xl bg-white px-7 text-lg font-extrabold text-[#0f5c40]">ادامهٔ درس</span></section>
 <section class="${card}"><h2 class="font-extrabold">هدف امروز</h2><p class="mt-3 text-3xl font-extrabold">۳۰ <span class="text-base font-bold text-muted-foreground">از ۵۰ امتیاز</span></p><div class="mt-3">${bar(60, "bg-lingo-gold")}</div><p class="mt-3 text-sm text-muted-foreground">دو تمرین کوتاه دیگر کافی است.</p></section>
</div>
<div class="mt-5 grid grid-cols-3 gap-5">
 <section class="${card} col-span-2"><h2 class="font-extrabold">مهارت‌های تو</h2><div class="mt-4 grid grid-cols-4 gap-4">${skills.map(([e, n, p]) => `<div class="rounded-xl bg-muted/60 p-4"><p class="text-2xl">${e}</p><p class="mt-1 font-bold">${n}</p><p class="mb-2 text-sm text-muted-foreground">${p.toLocaleString("fa")}٪</p>${bar(p)}</div>`).join("")}</div></section>
 <section class="${card}"><h2 class="font-extrabold">کارهای امروز</h2><ul class="mt-3 space-y-3 text-[15px]"><li class="flex items-center gap-3"><span class="grid h-7 w-7 place-items-center rounded-full bg-lingo-success text-sm text-white">✓</span>یک درس تازه</li><li class="flex items-center gap-3"><span class="grid h-7 w-7 place-items-center rounded-full border border-input"></span>مرور ۱۴ کارت<span class="ms-auto">${badge("سررسید", gold)}</span></li><li class="flex items-center gap-3"><span class="grid h-7 w-7 place-items-center rounded-full border border-input"></span>یک گفت‌وگو در رستوران</li></ul></section>
</div>
<div class="mt-5 grid grid-cols-3 gap-5">
 <section class="${card} col-span-2"><div class="flex justify-between"><h2 class="font-extrabold">این هفته</h2><span class="text-sm text-muted-foreground">۷۴ دقیقه</span></div><div class="mt-4 flex h-24 items-end gap-4">${week.map(([d, h]) => `<div class="flex h-full flex-1 flex-col justify-end gap-1 text-center text-xs text-muted-foreground"><div class="rounded-t-md ${h === 100 ? "bg-lingo-primary" : "bg-brand-300"}" style="height:${h * 0.72}%"></div>${d}</div>`).join("")}</div></section>
 <section class="${card}"><h2 class="font-extrabold">تازه به دست آوردی</h2><div class="mt-3 flex items-center gap-4"><span class="grid h-14 w-14 place-items-center rounded-full text-2xl ${gold}">🏅</span><div><p class="font-bold">۵۰ واژهٔ ماندگار</p><p class="text-sm text-muted-foreground">بعد از ۱۵ روز هم یادت بود.</p></div></div></section>
</div>`;

const node = (state, label, x) => {
  const c = { done: "bg-lingo-primary text-white border-lingo-primaryPressed", now: "bg-card text-brand-600 border-brand-500 ring-8 ring-brand-100", lock: "bg-muted text-muted-foreground border-border", check: "bg-lingo-goldSoft border-lingo-gold" }[state];
  return `<div class="relative flex flex-col items-center" style="transform:translateX(${x}px)"><span class="grid h-[68px] w-[68px] place-items-center rounded-full border-2 border-b-[5px] text-2xl font-bold ${c}">${{ done: "✓", now: "▶", lock: "🔒", check: "🏁" }[state]}</span><span class="mt-1.5 text-sm font-bold ${state === "lock" ? "text-muted-foreground" : ""}">${label}</span></div>`;
};
const pathPage = `<div class="flex items-end justify-between"><div><h1 class="text-3xl font-extrabold">مسیر یادگیری</h1><p class="text-muted-foreground">${en("A2")} · ۱۸ از ۹۶ درس</p></div>
<div class="flex gap-2">${["A1", "A2", "B1", "B2", "C1"].map((l, i) => `<span class="rounded-xl border px-5 py-2 text-center font-bold ${i === 1 ? "border-brand-500 bg-lingo-primarySoft text-brand-700" : "border-border bg-card"}">${l}<small class="block text-xs font-normal text-muted-foreground">${["۱۰۰", "۱۹", "۰", "۰", "۰"][i]}٪</small></span>`).join("")}</div></div>
<div class="mt-6 grid grid-cols-[1fr_300px] gap-8"><div>
<section class="flex items-center gap-4 rounded-2xl border border-brand-300 bg-lingo-primarySoft p-5"><span class="text-4xl">🏠</span><div class="flex-1"><p class="text-sm font-bold text-brand-700">فصل ۳</p><h2 class="text-xl font-extrabold">خانه و زندگی</h2></div><span class="font-bold">۲ از ۶ درس</span></section>
<div class="relative flex flex-col items-center gap-5 py-6">
${node("done", "درس ۱", 0)}${node("done", "درس ۲", 70)}
<div class="flex items-center gap-4" style="transform:translateX(100px)">${node("now", "درس ۳", 0)}<div class="${card} w-64 p-4"><p class="text-sm font-bold text-brand-600">درس بعدی</p><p class="font-bold">${en("kitchen, window, clean")}</p><span class="${primary} mt-3 h-11 w-full">شروع</span></div></div>
${node("lock", "درس ۴", 60)}${node("check", "ایستگاه مرور", 0)}</div></div>
<aside class="space-y-5"><section class="${card}"><h2 class="font-extrabold">ایستگاه مرور</h2><p class="mt-2 text-sm text-muted-foreground">۸ پرسش از درس‌های این فصل. هر وقت خواستی دوباره امتحان کن.</p></section><section class="${card}"><h2 class="font-extrabold">آزمون پایان فصل</h2><p class="mt-2 text-sm text-muted-foreground">بعد از ۶ درس باز می‌شود. ۸۰٪ درست یعنی این فصل را بلدی.</p><div class="mt-3">${bar(33)}</div></section></aside></div>`;

const tile = (t, c = "border-border bg-card") => `<span lang="en" class="rounded-xl border border-b-[3px] px-5 py-2.5 text-lg font-bold ${c}">${t}</span>`;
const exercise = `<div class="flex items-center gap-5"><span class="grid h-11 w-11 place-items-center text-2xl text-muted-foreground">✕</span>${bar(45, "bg-lingo-primary", "h-3.5")}<span class="font-bold text-lingo-danger">❤ ۴</span></div>
<div class="mx-auto mt-12 max-w-[680px]"><div class="flex items-center justify-between">${badge("ترجمه")}<span class="${plain} h-11 px-4 text-sm">💡 راهنما</span></div>
<h1 class="mt-4 text-2xl font-extrabold">این جمله را به انگلیسی بساز</h1><p class="mt-5 rounded-2xl bg-muted p-5 text-xl font-bold">پنجرهٔ آشپزخانه باز است.</p>
<div dir="ltr" class="mt-6 flex min-h-[76px] flex-wrap items-center gap-2.5 rounded-2xl border-2 border-dashed border-input p-3">${["The", "kitchen", "window", "is"].map((w) => tile(w)).join("")}</div>
<div dir="ltr" class="mt-6 flex flex-wrap justify-center gap-2.5">${["door", "open", "close"].map((w) => tile(w)).join("")}</div></div>
<div class="fixed inset-x-0 bottom-0 border-t border-border bg-lingo-successSoft"><div class="mx-auto flex max-w-[900px] items-center gap-5 px-6 py-6"><span class="grid h-12 w-12 place-items-center rounded-full bg-lingo-success text-xl text-white">✓</span><div class="flex-1 text-lingo-successForeground"><p class="text-lg font-extrabold">درست است!</p><p class="text-[15px]">در انگلیسی اسم اول، اسم دوم را توضیح می‌دهد: ${en("kitchen window", "font-bold")} یعنی پنجرهٔ آشپزخانه.</p></div><span class="${primary} h-14 px-10 text-lg">ادامه</span></div></div>`;

const bubble = (me, who, text, note = "") => `<div class="flex gap-3 ${me ? "flex-row-reverse" : ""}" dir="ltr"><span class="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-muted text-2xl">${who}</span><div class="max-w-[70%]"><p lang="en" class="rounded-2xl px-5 py-3 text-lg ${me ? "bg-lingo-primarySoft" : "border border-border bg-card"}">${text}${me ? "" : ' <span class="text-base">🔊</span>'}</p>${note}</div></div>`;
const conversation = `<div class="flex items-center gap-4"><span class="font-bold text-brand-600">→ موقعیت‌ها</span><div class="mx-6 flex-1">${bar(60)}</div><span class="text-sm font-bold">گام ۳ از ۵</span></div>
<div class="mt-5 grid grid-cols-[300px_1fr] gap-7"><aside class="space-y-4"><div class="grid h-44 place-items-center rounded-2xl bg-lingo-goldSoft text-6xl">🍽️<span class="-mt-10 text-3xl">🧑‍🍳 🪑 🕯️</span></div><section class="${card}"><div class="flex justify-between"><h1 class="text-xl font-extrabold">در رستوران</h1>${badge("A2")}</div><p class="mt-2 text-[15px] text-muted-foreground">گرسنه‌ای و می‌خواهی شام سفارش بدهی.</p><h2 class="mt-4 text-sm font-extrabold">هدف تو</h2><p class="text-[15px]">یک غذا و یک نوشیدنی سفارش بده و صورت‌حساب را بخواه.</p></section></aside>
<section class="flex flex-col gap-5">${bubble(false, "🧑‍🍳", "Good evening! Are you ready to order?")}${bubble(true, "🙂", "Yes, I would like the fish, please.")}${bubble(false, "🧑‍🍳", "Good choice. What would you like to drink?")}${bubble(true, "🙂", "I take a water.", `<p dir="rtl" class="mt-2 rounded-xl px-4 py-2 text-[15px] ${gold}">فهمیده شد! طبیعی‌تر: ${en("I'll have a water, please.", "font-bold")}</p>`)}
<div class="${card} mt-auto"><p class="font-bold">حالا بگو آب با گاز می‌خواهی یا بدون گاز.</p><div class="mt-3 flex gap-3" dir="ltr"><span lang="en" class="flex h-14 flex-1 items-center rounded-xl border border-input px-4 text-muted-foreground">Write in English …</span><span class="${plain} h-14 w-14 px-0 text-xl">🎤</span><span class="${primary} h-14">ارسال</span></div><div class="mt-3 flex flex-wrap items-center gap-2" dir="ltr"><span dir="rtl" class="text-sm text-muted-foreground">کمک:</span>${["Still water, please.", "Sparkling, please."].map((x) => `<span lang="en" class="rounded-full bg-muted px-4 py-1.5 text-sm font-bold">${x}</span>`).join("")}</div></div></section></div>`;

const row = (n, p, v) => `<div class="grid grid-cols-[110px_1fr_90px] items-center gap-4"><span class="font-bold">${n}</span>${bar(p)}<span class="text-sm text-muted-foreground">${v}</span></div>`;
const analytics = `<h1 class="text-3xl font-extrabold">آمار یادگیری</h1><p class="text-muted-foreground">فقط از پاسخ‌های واقعی تو حساب می‌شود.</p>
<div class="mt-6 grid grid-cols-4 gap-5">${[["⏱️ زمان این هفته", "۷۴ دقیقه"], ["🎯 پاسخ درست", "۸۲٪"], ["📚 واژه‌های آموخته", "۳۱۸"], ["🏠 واژه‌های ماندگار", "۵۶"]].map(([l, v]) => `<div class="${card}"><p class="text-sm text-muted-foreground">${l}</p><p class="mt-1 text-3xl font-extrabold">${v}</p></div>`).join("")}</div>
<div class="mt-5 grid grid-cols-[1fr_340px] gap-5"><section class="${card}"><h2 class="font-extrabold">مهارت‌ها</h2><div class="mt-4 space-y-4">${row("واژگان", 71, "۲۱۰ پاسخ")}${row("گرامر", 55, "۹۴ پاسخ")}${row("خواندن", 62, "۳۰ پاسخ")}${row("شنیدن", 48, "۶۱ پاسخ")}${row("نوشتن", 44, "۵۲ پاسخ")}${row("صحبت کردن", 21, "۱۲ پاسخ")}</div></section>
<section class="rounded-2xl bg-lingo-primary p-6 text-white shadow-card"><p class="text-sm font-bold opacity-90">پیشنهاد بعدی</p><h2 class="mt-2 text-xl font-extrabold">گذشتهٔ ساده را تمرین کن</h2><p class="mt-2 text-[15px] opacity-90">در ۵ پاسخ از ۹ پاسخ آخر، شکل فعل اشتباه بود.</p><span class="mt-6 inline-flex h-12 w-full items-center justify-center rounded-xl bg-white font-extrabold text-[#0f5c40]">شروع تمرین</span></section></div>
<div class="mt-5 grid grid-cols-[1fr_340px] gap-5"><section class="${card}"><h2 class="font-extrabold">فعالیت این هفته (دقیقه)</h2><div class="mt-4 flex h-32 items-end gap-5">${week.map(([d, h]) => `<div class="flex h-full flex-1 flex-col justify-end gap-1 text-center text-xs text-muted-foreground"><b class="text-foreground">${Math.round(h / 5).toLocaleString("fa")}</b><div class="rounded-t-md bg-brand-400" style="height:${h * 0.62}%"></div>${d}</div>`).join("")}</div></section>
<section class="${card}"><h2 class="font-extrabold">هنوز سخت است</h2><ul class="mt-3 space-y-3 text-[15px]">${[["Past simple", "۴۴٪"], ["a / an / the", "۵۸٪"], ["Comparatives", "۶۱٪"]].map(([a, b]) => `<li class="flex justify-between">${en(a, "font-bold")}<span class="text-lingo-danger">${b}</span></li>`).join("")}</ul></section></div>`;

const pages = { dashboard: [dashboard], "learning-path": [pathPage], exercise: [exercise, { nav: false }], conversation: [conversation], analytics: [analytics], "dark-mode": [dashboard, { dark: true }] };
for (const [name, [body, options]] of Object.entries(pages))
  writeFileSync(path.join(here, `${name}.html`), shell(name, body, options));

/** Role plays with the AI. The learner wins by reaching all three goals. */
type Text = { de: string; fa: string };

export type Mission = {
  id: string;
  emoji: string;
  level: "A1" | "A2" | "B1";
  title: Text;
  scene: Text;
  /** who the AI plays, for the prompt */
  role: string;
  opening: string;
  /** shown to the learner, and in English for the AI that checks them */
  goals: (Text & { en: string })[];
  phrases: string[];
};

export const MISSIONS: Mission[] = [
  {
    id: "cafe",
    emoji: "☕",
    level: "A1",
    title: { de: "Im Café", fa: "در کافه" },
    scene: {
      de: "Du hast Hunger und Durst. Bestelle bei der Bedienung.",
      fa: "گرسنه و تشنه‌ای. از پیشخدمت سفارش بده.",
    },
    role: "a friendly waiter in a small café in London",
    opening: "Hello! Welcome to our café. What would you like to drink?",
    goals: [
      { de: "Bestelle ein Getränk", fa: "یک نوشیدنی سفارش بده", en: "ordered a drink" },
      { de: "Bestelle etwas zu essen", fa: "یک خوراکی سفارش بده", en: "ordered something to eat" },
      { de: "Frag nach dem Preis", fa: "قیمت را بپرس", en: "asked how much it costs or asked for the bill" },
    ],
    phrases: ["I would like a …", "Can I have …, please?", "How much is it?"],
  },
  {
    id: "meet",
    emoji: "👋",
    level: "A1",
    title: { de: "Neue Leute treffen", fa: "آشنایی با آدم‌های جدید" },
    scene: {
      de: "Auf einer Feier spricht dich jemand an. Lernt euch kennen.",
      fa: "در یک مهمانی کسی با تو حرف می‌زند. با هم آشنا شوید.",
    },
    role: "Sam, a friendly guest at a party who wants to meet new people",
    opening: "Hi! I am Sam. Nice to meet you. What is your name?",
    goals: [
      { de: "Stell dich vor", fa: "خودت را معرفی کن", en: "said a name (it may be invented)" },
      { de: "Erzähl von einem Hobby", fa: "از یک سرگرمی‌ات بگو", en: "said something about a hobby or what they like" },
      { de: "Stell Sam eine Frage", fa: "از سم یک سؤال بپرس", en: "asked Sam a question" },
    ],
    phrases: ["My name is …", "I like …", "What do you like?"],
  },
  {
    id: "shop",
    emoji: "🛒",
    level: "A1",
    title: { de: "Im Supermarkt", fa: "در سوپرمارکت" },
    scene: {
      de: "Du willst heute Abend kochen, findest aber die Zutaten nicht.",
      fa: "می‌خواهی امشب آشپزی کنی، ولی مواد لازم را پیدا نمی‌کنی.",
    },
    role: "a helpful shop assistant in a supermarket",
    opening: "Good evening! Can I help you?",
    goals: [
      { de: "Frag, wo etwas ist", fa: "بپرس یک چیز کجاست", en: "asked where a product is" },
      { de: "Sag, was du kochst", fa: "بگو چه می‌پزی", en: "said what they want to cook" },
      { de: "Frag nach einem Preis", fa: "یک قیمت را بپرس", en: "asked for a price" },
    ],
    phrases: ["Where is the …?", "I want to cook …", "How much is the …?"],
  },
  {
    id: "way",
    emoji: "🗺️",
    level: "A1",
    title: { de: "Nach dem Weg fragen", fa: "پرسیدن راه" },
    scene: {
      de: "Du hast dich verlaufen und musst zum Bahnhof.",
      fa: "گم شده‌ای و باید به ایستگاه قطار بروی.",
    },
    role: "a passer-by in the street who knows the town well",
    opening: "Hello! You look lost. Are you okay?",
    goals: [
      { de: "Frag nach dem Bahnhof", fa: "سراغ ایستگاه را بگیر", en: "asked for the way to the station" },
      { de: "Frag, wie weit es ist", fa: "بپرس چقدر دور است", en: "asked how far it is or how long it takes" },
      { de: "Bedanke dich", fa: "تشکر کن", en: "said thank you" },
    ],
    phrases: ["Excuse me, where is …?", "How far is it?", "Thank you very much!"],
  },
  {
    id: "doctor",
    emoji: "🩺",
    level: "A2",
    title: { de: "Beim Arzt", fa: "پیش دکتر" },
    scene: {
      de: "Du fühlst dich nicht gut. Erkläre, was dir fehlt.",
      fa: "حالت خوب نیست. توضیح بده چه مشکلی داری.",
    },
    role: "a calm, kind doctor in a surgery (never give real medical advice beyond rest, water and coming back)",
    opening: "Good morning. Please sit down. What is the problem?",
    goals: [
      { de: "Sag, was dir wehtut", fa: "بگو کجایت درد می‌کند", en: "said what hurts or what is wrong" },
      { de: "Sag, seit wann", fa: "بگو از کی", en: "said since when or for how long" },
      { de: "Frag, was du tun sollst", fa: "بپرس چه کار باید بکنی", en: "asked what to do or about medicine" },
    ],
    phrases: ["My … hurts.", "Since yesterday.", "What should I do?"],
  },
  {
    id: "flat",
    emoji: "🏠",
    level: "A2",
    title: { de: "Wohnung suchen", fa: "پیدا کردن خانه" },
    scene: {
      de: "Du besichtigst eine Wohnung und sprichst mit der Vermieterin.",
      fa: "برای دیدن یک آپارتمان رفته‌ای و با صاحبخانه حرف می‌زنی.",
    },
    role: "a landlady showing a two-room flat (rent 800 pounds, free from next month, no smoking)",
    opening: "Hello, come in! This is the flat. What would you like to know?",
    goals: [
      { de: "Frag nach der Miete", fa: "اجاره را بپرس", en: "asked about the rent" },
      { de: "Frag, wann sie frei ist", fa: "بپرس از کی خالی است", en: "asked when they can move in or when it is free" },
      { de: "Erzähl etwas über dich", fa: "کمی از خودت بگو", en: "said something about themselves (job, family, habits)" },
    ],
    phrases: ["How much is the rent?", "When can I move in?", "I work as a …"],
  },
  {
    id: "phone",
    emoji: "📞",
    level: "A2",
    title: { de: "Termin am Telefon", fa: "وقت گرفتن تلفنی" },
    scene: {
      de: "Du rufst beim Friseur an und brauchst einen Termin.",
      fa: "به آرایشگاه زنگ می‌زنی و وقت می‌خواهی.",
    },
    role: "the receptionist of a hair salon on the phone (Monday is full)",
    opening: "Good afternoon, Star Hair Salon. How can I help you?",
    goals: [
      { de: "Bitte um einen Termin", fa: "یک وقت بخواه", en: "asked for an appointment" },
      { de: "Mach einen Tag und eine Uhrzeit aus", fa: "روز و ساعت را هماهنگ کن", en: "agreed on a day and a time" },
      { de: "Verabschiede dich", fa: "خداحافظی کن", en: "said goodbye" },
    ],
    phrases: ["I need an appointment.", "Is Tuesday at four okay?", "See you then. Goodbye!"],
  },
  {
    id: "return",
    emoji: "👟",
    level: "A2",
    title: { de: "Schuhe umtauschen", fa: "پس دادن کفش" },
    scene: {
      de: "Deine neuen Schuhe passen nicht. Bring sie zurück.",
      fa: "کفش‌های نو اندازه‌ات نیستند. آن‌ها را پس بده.",
    },
    role: "a shop assistant in a shoe shop who first asks what is wrong and for the receipt",
    opening: "Hi there! What can I do for you?",
    goals: [
      { de: "Erkläre das Problem", fa: "مشکل را توضیح بده", en: "explained what is wrong with the shoes" },
      { de: "Sag, wann du sie gekauft hast", fa: "بگو کی خریده‌ای", en: "said when they bought them" },
      { de: "Bitte um Geld oder andere Schuhe", fa: "پول یا کفش دیگری بخواه", en: "asked for the money back or another size or pair" },
    ],
    phrases: ["They are too small.", "I bought them last week.", "Can I have my money back?"],
  },
  {
    id: "job",
    emoji: "💼",
    level: "B1",
    title: { de: "Vorstellungsgespräch", fa: "مصاحبهٔ شغلی" },
    scene: {
      de: "Du bewirbst dich um eine Stelle. Überzeuge die Chefin.",
      fa: "برای یک شغل درخواست داده‌ای. مدیر را قانع کن.",
    },
    role: "a polite manager interviewing the learner for a job of the learner's choice",
    opening: "Good morning, thank you for coming. Which job are you interested in, and why?",
    goals: [
      { de: "Sag, warum du die Stelle willst", fa: "بگو چرا این شغل را می‌خواهی", en: "said why they want the job" },
      { de: "Erzähl von deiner Erfahrung", fa: "از تجربه‌ات بگو", en: "described work experience or what they have learned" },
      { de: "Stell eine Frage zur Arbeit", fa: "دربارهٔ کار یک سؤال بپرس", en: "asked a question about the job" },
    ],
    phrases: ["I am interested because …", "I have worked as …", "What are the working hours?"],
  },
  {
    id: "hotel",
    emoji: "🏨",
    level: "B1",
    title: { de: "Ärger im Hotel", fa: "مشکل در هتل" },
    scene: {
      de: "Dein Zimmer ist laut und die Dusche ist kaputt. Beschwere dich höflich.",
      fa: "اتاقت پرسروصداست و دوش خراب است. مؤدبانه شکایت کن.",
    },
    role: "a hotel receptionist who apologises but first offers only a small solution",
    opening: "Good evening. I hope you are enjoying your stay with us.",
    goals: [
      { de: "Erkläre beide Probleme", fa: "هر دو مشکل را توضیح بده", en: "explained that the room is loud and the shower is broken" },
      { de: "Verlange eine Lösung", fa: "یک راه‌حل بخواه", en: "asked for a solution such as another room or a repair" },
      { de: "Nimm ein Angebot an oder lehne es ab", fa: "پیشنهادی را بپذیر یا رد کن", en: "accepted or refused an offer" },
    ],
    phrases: ["I am afraid there is a problem.", "Could I have another room?", "That would be great."],
  },
];

export const missionById = (id: string) => MISSIONS.find((m) => m.id === id);

export const MISSION_XP = 30;

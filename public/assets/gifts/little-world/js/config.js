/* ============================================================
   A LITTLE DIGITAL WORLD — make it yours
   ------------------------------------------------------------
   Everything personal lives in this one object. Change a value,
   save, refresh — the whole website follows.

   You can also edit most of this inside the website itself
   ("✎ make it yours" on the first screen). Changes made there are
   kept in that browser and override the values below.

   Tokens you can use inside any text:  {name1}  {name2}
   ============================================================ */

const coupleData = {

  /* --- the two of you ------------------------------------------ */
  name1: "Aarav",                 // you — the one sending this
  name2: "Meera",                 // your favourite person
  relationshipDate: "2023-02-14", // YYYY-MM-DD
  tagline: "our little world",

  /* --- our song ------------------------------------------------ */
  // Relative path, so it works from any folder (and from file://).
  // Swap the mp3 for yours, keep the same name — or change the path.
  music: "assets/music/our-song.mp3",
  songTitle: "our song",
  songArtist: "the one that always sounds like us",

  /* --- the secret file ----------------------------------------- */
  password: "143",                // any digits, 3–6 long
  passwordHint: "three little numbers that mean “I love you”",

  /* --- our memories (6–10 work best) ---------------------------- */
  // src: a path inside this folder, or a full https:// link
  memories: [
    { src: "assets/photos/memory-1.webp", caption: "one of my favourites ♡" },
    { src: "assets/photos/memory-2.webp", caption: "remember this?" },
    { src: "assets/photos/memory-3.webp", caption: "that day..." },
    { src: "assets/photos/memory-4.webp", caption: "us being us" },
    { src: "assets/photos/memory-5.webp", caption: "still makes me smile" },
    { src: "assets/photos/memory-6.webp", caption: "best view in the city" },
    { src: "assets/photos/memory-7.webp", caption: "chaos, but make it cute" },
    { src: "assets/photos/memory-8.webp", caption: "wishing on the same star" }
  ],

  /* --- the letter ---------------------------------------------- */
  letterTitle: "For my favourite person ♡",
  letterGreeting: "Dear {name2},",
  // Blank lines start a new paragraph.
  letter: `I wanted to make you something that wasn't just a message you'd scroll past. So I made you a tiny world instead — one with only us in it.

Thank you for the ordinary days. The late-night calls that were supposed to be five minutes, the food we argued about and ate anyway, the way you laugh at my worst jokes like they're good ones.

You make the loud parts of life quieter and the quiet parts feel like home. I don't say it enough, so I'm saying it here, where it gets to stay: I'm so glad it's you.

Whatever comes next, I want to find out with you.`,
  letterSignoff: "always yours,",
  letterSigner: "{name1} ♡",       // who signs it — {name1} or anything

  /* --- one more thing ------------------------------------------ */
  notification: "You are my favourite notification. ♡",

  /* --- inside the secret file ---------------------------------- */
  secretIntro: "One thing I never want you to forget...",
  secretMessage: `On the days you feel like too much — you're not. On the days you feel like not enough — you are. I choose you on the easy days and I'll choose you on the hard ones too. That part isn't a secret. It's a promise.`,

  /* --- the mini couple quiz ------------------------------------ */
  // answer: index of the right option (0, 1, 2 …) — or null if every
  // answer counts. reply: a little reaction shown after answering.
  quiz: [
    { q: "Who fell first?",               options: ["{name1}", "{name2}"],            answer: null, reply: "we both know the answer. we're just not saying it." },
    { q: "Who is more annoying?",         options: ["{name1}", "{name2}", "equally"], answer: null, reply: "annoying, but make it adorable." },
    { q: "Who says sorry first?",         options: ["{name1}", "{name2}"],            answer: null, reply: "noted. (I'm keeping score ♡)" },
    { q: "Who replies faster?",           options: ["{name1}", "{name2}"],            answer: null, reply: "left on read? never heard of it." },
    { q: "Who loves the other more?",     options: ["{name1}", "{name2}"],            answer: null, reply: "wrong — it's me. but I'll let you have this one." }
  ],

  /* --- the final screen ---------------------------------------- */
  finalLines: [
    "Before you go...",
    "I just wanted to remind you...",
    "You're my favourite person."
  ],
  finalMessage: "Here's to all the little moments still waiting for us.",

  /* --- extras -------------------------------------------------- */
  editor: true                    // false hides "✎ make it yours"
};

window.coupleData = coupleData;

(function hydrateLwFromGift() {
  var BASE = String(window.__LW_ASSETS__ || "").replace(/\/?$/, "/");
  window.__lwAbs = function (p) {
    if (!p) return p;
    p = String(p);
    if (/^(https?:|data:|blob:|\/)/i.test(p)) return p;
    return BASE + p.replace(/^\.\//, "");
  };
  var data = (typeof coupleData === "object" && coupleData) ? coupleData : window.coupleData;
  if (!data) return;
  data.music = window.__lwAbs(data.music);
  (data.memories || []).forEach(function (m) {
    if (m && m.src) m.src = window.__lwAbs(m.src);
  });
  var cfg = window.__GIFT_CFG__;
  var hosted = !!(cfg && (window.__GIFT_TOKEN__ || window.__GIFT_PREVIEW__ || window.__GIFT_DEMO__ || (cfg && (cfg.to || cfg.from))));
  if (!hosted || !cfg) return;
  var str = function (v, fb) { return (typeof v === "string" && v.trim() !== "") ? v.trim() : fb; };
  var list = function (v) {
    if (Array.isArray(v)) return v;
    if (typeof v === "string") { try { var p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch (e) { return []; } }
    return [];
  };
  data.name1 = str(cfg.from, data.name1);
  data.name2 = str(cfg.to, data.name2);
  data.relationshipDate = str(cfg.date, data.relationshipDate);
  data.tagline = str(cfg.tagline, data.tagline);
  data.password = str(cfg.password, data.password);
  data.passwordHint = str(cfg.password_hint, data.passwordHint);
  if (cfg.song_url) data.music = cfg.song_url;
  data.songTitle = str(cfg.song_title, data.songTitle);
  data.songArtist = str(cfg.song_artist, data.songArtist);
  var urls = list(cfg.photos).filter(function (u) { return typeof u === "string" && u; });
  var caps = list(cfg.photo_captions);
  if (urls.length) {
    data.memories = urls.slice(0, 8).map(function (src, i) {
      var prev = data.memories[i] || {};
      return { src: src, caption: str(caps[i], prev.caption || "") };
    });
  }
  data.letterTitle = str(cfg.letter_title, data.letterTitle);
  data.letterGreeting = str(cfg.letter_hello, data.letterGreeting);
  data.letter = str(cfg.letter, data.letter);
  data.letterSignoff = str(cfg.letter_signoff, data.letterSignoff);
  data.letterSigner = str(cfg.from, data.letterSigner);
  data.notification = str(cfg.notification, data.notification);
  data.secretIntro = str(cfg.secret_intro, data.secretIntro);
  data.secretMessage = str(cfg.secret_message, data.secretMessage);
  var quiz = list(cfg.quiz);
  if (quiz.length) data.quiz = quiz;
  var finals = list(cfg.final_lines);
  if (finals.length) data.finalLines = finals;
  if (cfg.final_message) data.finalMessage = cfg.final_message;
  data.editor = false;
  window.coupleData = data;
  document.documentElement.dataset.hosted = "1";
})();


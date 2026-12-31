import Link from "next/link";
import type { EnglishPost } from "@/lib/english";
import { Prose } from "@/components/blog/prose";

export const post: EnglishPost = {
  slug: "how-to-quit-porn-muslim",
  title: "How to quit porn as a Muslim: a calm, practical plan",
  description: "Close the way in first, learn your weak hour, prepare your first ten minutes, and don't walk alone. A 7-day plan for Muslims, with research and no shame.",
  excerpt: "Block access while you are calm, learn the hour you are weakest, prepare what you'll do instead, and tell one person you trust. If you slip, come back the same day.",
  keywords: ["how to quit porn as a Muslim", "stop watching porn Islam", "Muslim porn addiction help", "quit haram content"],
  category: "Quitting",
  tags: ["quit porn", "Islam", "recovery"],
  publishedAt: "2026-12-31",
  readingMinutes: 5,
  arabic: "/blog/how-to-quit-porn",
  faq: [
    {
      q: "How long does it take to quit porn?",
      a: "There is no fixed number of days. The first days are the hardest for many people, and urges usually ease as the gaps grow and empty hours fill up. Measure progress by longer gaps and quicker returns, not by one number.",
    },
    {
      q: "What should I do when the urge hits?",
      a: "Leave the room and the phone at once, even for ten minutes. Make wudu, step outside or call someone. An urge rises and then settles. Your job is to let it pass, not to argue with it.",
    },
    {
      q: "I slipped after weeks of doing well. Did I lose everything?",
      a: "No. What you learned is still yours. Come back the same day, ask how it got in this time, and close that one door. The Qur'an tells those who have wronged themselves not to despair of Allah's mercy (39:53).",
    },
    {
      q: "When should I see a professional?",
      a: "When you keep trying and can't stop, when it affects your marriage, studies or work, or when it comes with deep sadness or anxiety. If you think about harming yourself, call your local emergency number or someone close to you now.",
    },
  ],
  sources: [
    { title: "Crosby & Twohig (2016), Behavior Therapy: Acceptance and Commitment Therapy for problematic Internet pornography use, a randomized trial", url: "https://pubmed.ncbi.nlm.nih.gov/27157029/" },
    { title: "Reed et al. (2022), World Psychiatry: new categories in the ICD-11, including compulsive sexual behaviour disorder", url: "https://pubmed.ncbi.nlm.nih.gov/35524599/" },
    { title: "Qur'an 24:30", url: "https://quran.com/24/30" },
    { title: "Qur'an 39:53", url: "https://quran.com/39/53" },
  ],
  body: (
    <Prose>
      <p>
        If you searched for this, there is good in your heart and you have already started. The plan rests on one idea: <strong>don&apos;t rely on being strong every night. Close the way in before you are weak.</strong>
      </p>

      <h2>1. Close the way in while you are calm</h2>
      <ul>
        <li>Block porn sites on every device you use alone. Our <Link href="/en/best-porn-blockers-for-muslims">comparison of porn blockers for Muslims</Link> can help you choose one.</li>
        <li>Pick a block that is slow to undo. In Weekaya, for example, turning off a chosen block takes 3 days, so the moment passes first.</li>
        <li>Remove what usually leads you there: an account you follow, a group chat, an app.</li>
      </ul>

      <h2>2. Learn your hour and your place</h2>
      <p>
        It is often the same scene: late, in bed, tired or lonely. Write down the last three times: where, when, and what you felt. Then change one thing in the scene. The easiest and most useful is to let the phone <strong>sleep outside your bedroom</strong>.
      </p>

      <h2>3. Prepare your first ten minutes</h2>
      <p>Write one sentence in the form &quot;if this happens, I will do that&quot;:</p>
      <ul>
        <li>If it comes at night, I will get up, make wudu and pray two rak&apos;ahs.</li>
        <li>If I am home alone, I will go for a ten-minute walk.</li>
        <li>If I pick up the phone out of boredom, I will call a friend.</li>
      </ul>

      <h2>4. Take strength from your faith, not fear</h2>
      <p>
        The Qur&apos;an asks believers to lower their gaze and says that this is purer for them (24:30). Keep one small act steady: a prayer on time, a page of Qur&apos;an before sleep, good company at the mosque. For a religious question that weighs on you, ask a scholar you trust.
      </p>

      <h2>5. Don&apos;t walk alone</h2>
      <p>Choose one trustworthy person. They don&apos;t need details. &quot;I&apos;m trying to leave a habit. Please ask me about it every week&quot; is enough.</p>

      <h2>A plan for the first 7 days</h2>
      <ol>
        <li>Turn on blocking on every device you use alone.</li>
        <li>Write down the time, place and feeling of the last three times.</li>
        <li>Move the phone out of the bedroom.</li>
        <li>Write your &quot;if this, then that&quot; sentence where you will see it.</li>
        <li>Talk to the person you chose.</li>
        <li>Fill the weak hour with something fixed: sport, a class, a visit.</li>
        <li>Look back. What helped? Which door is still open?</li>
      </ol>

      <h2>When to get professional help</h2>
      <p>
        Not everyone who has watched porn is addicted. But lasting loss of control that harms your life is something doctors recognise: the World Health Organization lists compulsive sexual behaviour disorder in its ICD-11. Therapy can help. In one small trial of 28 men, viewing fell by 93% among those given 12 sessions of Acceptance and Commitment Therapy, against 21% on a waiting list. It is a small study and not a promise, but it is a reason for hope.
      </p>
      <p>This article is for awareness and doesn&apos;t replace a doctor or therapist.</p>
    </Prose>
  ),
};

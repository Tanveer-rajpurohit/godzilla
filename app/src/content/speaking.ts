import type { DrillId } from "../backend";

export interface Phase {
  label: string;
  seconds: number;
  topic?: string;
}

export const topics = [
  "A small thing that made you happy this week",
  "Something you changed your mind about",
  "The best meal you ever had",
  "Why people should sleep more",
  "A skill everyone should learn",
  "Your town, to someone who has never seen it",
  "A mistake that taught you something",
  "Should phones be allowed at dinner?",
  "A person you respect, and why",
  "What you would do with one free day",
  "Is it better to plan or to just start?",
  "A film everybody should watch",
  "How you make a hard decision",
  "Something people get wrong about your work",
  "The most useful thing you own",
  "Mountains or the sea?",
  "A tradition you would keep forever",
  "What makes someone easy to talk to",
  "A time you were nervous and did it anyway",
  "Is it good to be busy?",
  "Something you want to learn next year",
  "What a good friend does",
  "Explain your job to a ten-year-old",
  "One rule you would add to every meeting",
  "A place you would go back to",
  "What makes a good leader",
  "Is it better to live in a city or a small town?",
  "A habit that changed something for you",
  "The best advice you ever got",
  "Something you are proud of",
  "Should everyone learn to cook?",
  "A book or video that stayed with you",
  "What you were like at school",
  "How you relax after a hard day",
  "Is money or time worth more?",
  "A festival, to someone who has never seen it",
  "Something small that annoys you",
  "What you would tell yourself five years ago",
  "A person who makes you laugh, and how",
  "Is social media good for friendship?",
  "The hardest thing you have learned",
  "Your perfect Sunday",
  "A problem you solved in a clever way",
  "What makes a wedding fun",
  "Tea or coffee? Convince me",
  "Something old that is better than the new one",
  "How to make a new person feel welcome",
  "What confidence means to you",
];

/** A few different topics, picked at random. */
export function pickTopics(count: number, random = Math.random): string[] {
  const left = [...topics];
  return Array.from({ length: count }, () => left.splice(Math.floor(random() * left.length), 1)[0]!);
}

export const drills: Record<DrillId, { name: string; how: string; phases: () => Phase[] }> = {
  CopySpeaker: {
    name: "Copy a speaker",
    how: "Play a short clip of a speaker you like and speak along with it. Match the rhythm, not the accent.",
    phases: () => [{ label: "Speak along", seconds: 360 }],
  },
  ThreeTwoOne: {
    name: "3-2-1 story",
    how: "Tell one story three times: in 3 minutes, then 2, then 1. Then fix one weak sentence.",
    phases: () => {
      const [topic] = pickTopics(1);
      return [
        { label: "Tell it in 3 minutes", seconds: 180, topic },
        { label: "Same story in 2 minutes", seconds: 120, topic },
        { label: "Same story in 1 minute", seconds: 60, topic },
        { label: "Fix one weak sentence. Say it right three times", seconds: 60 },
      ];
    },
  },
  OnTheSpot: {
    name: "On the spot",
    how: "Four surprise topics. Think for 10 seconds, then speak for a minute.",
    phases: () =>
      pickTopics(4).flatMap((topic) => [
        { label: "Think", seconds: 10, topic },
        { label: "Speak", seconds: 60, topic },
      ]),
  },
  LookBack: {
    name: "Look back",
    how: "Record two minutes about your week. Then play your first recording and hear the difference.",
    phases: () => [{ label: "Talk about your week", seconds: 120 }],
  },
};

/** The steps that give any answer a shape. */
export const shape = [
  ["What", "Say your point first."],
  ["So what", "Say why it matters."],
  ["Now what", "Say what should happen next."],
] as const;

export const challenges = [
  "Make eye contact and greet someone",
  "Ask a stranger a small question",
  "Give an honest compliment",
  "Keep a chat going for five minutes",
  "Share your opinion in a group",
  "Speak to a group for two minutes",
] as const;

export const walkIn = [
  ["Stop outside", "Breathe out slowly. Drop your shoulders. Put your phone away."],
  ["Walk in at a normal pace", "Head level, hands out of your pockets."],
  ["Look at people and smile", "Greet the first person near you."],
  ["Learn one name", "Use it once."],
  ["Find someone standing alone", "Ask, \"How do you know everyone here?\" Then ask about their answer."],
] as const;

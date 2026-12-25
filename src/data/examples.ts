// Three worked audits for the home page, written ahead of time (no model at runtime).
// Source: supporting-docs/worked-examples.md.

import type { Bias } from "./biases";

/** Words in the decision where a bias shows up, and the argument against them. */
export interface Mark {
  text: string;
  bias: Bias["id"];
  why: string;
  ask: string;
}

export interface WorkedExample {
  id: string;
  /** what the tab says */
  label: string;
  /** the decision in the person's own words: plain text and marked lines, in order */
  said: (string | Mark)[];
  call: string;
  sure: string;
  usual: string;
  fails: string;
  better: string;
}

export const isMark = (part: string | Mark): part is Mark =>
  typeof part !== "string";

export const EXAMPLES: WorkedExample[] = [
  {
    id: "quit",
    label: "Quit my job",
    said: [
      "I should quit my stable job and go full-time on my startup this quarter. I’ve thought about it for two years. ",
      {
        text: "Friends love the idea.",
        bias: "wysiati",
        why: "Friends are not the market, and liking an idea is not the same as paying for it. That is politeness, not demand.",
        ask: "What would a stranger pay for this today?",
      },
      " I keep reading about ",
      {
        text: "founders who quit and made it big",
        bias: "survivorship",
        why: "You are reading the winners. Far more people quit and quietly failed, and they never wrote the posts you are learning from.",
        ask: "Who is missing from the stories you read?",
      },
      ", and I’ll regret it forever if I don’t try. I’ve got ",
      {
        text: "eight months of runway",
        bias: "planning-fallacy",
        why: "Your savings have quietly become your timeline. Eight months may be the best case, not the likely one.",
        ask: "How long did it take others like you?",
      },
      ". ",
      {
        text: "I just know it’ll take off.",
        bias: "optimism",
        why: "This certainty comes from how badly you want it. The market has not given you any sign yet.",
        ask: "What is the cheapest test that could prove you wrong in six weeks?",
      },
    ],
    call: "Don’t quit cold. Get paying users first, not friends, and save for longer.",
    sure: "About 15 to 20% for quitting now. Much higher if you take the safer path.",
    usual:
      "Most startups don’t get real traction in eight months. Many founders you admire first had savings, a co-founder or a side project.",
    fails:
      "A year from now, people were kind about the idea but nobody paid. The money ran out, and you took a worse job under pressure.",
    better:
      "Quit when you have paying users, 12 months or more of money, and a clear test that could prove you wrong.",
  },
  {
    id: "rewrite",
    label: "Rewrite the old system",
    said: [
      "We should rewrite our 6-year-old backend from scratch this year. The codebase is a mess and the team hates it. ",
      {
        text: "We’ve spent two months on a proof-of-concept",
        bias: "sunk-cost",
        why: "Those two months are gone either way, but they are driving this choice. You are arguing from what you spent, not from what you will get.",
        ask: "If you had never built it, would you still choose a rewrite?",
      },
      " that went well, so I’m confident we can ",
      {
        text: "finish in six months",
        bias: "planning-fallacy",
        why: "This is a best case with nothing to compare it to. The trial covered the fun 20%, not six years of odd cases.",
        ask: "How long did your last big project really take?",
      },
      ". ",
      {
        text: "Stripe and others did big rewrites and won.",
        bias: "survivorship",
        why: "You can see the ones that worked. You can’t see the rewrites that ran over or were dropped.",
        ask: "Which rewrites failed, and why?",
      },
      " ",
      {
        text: "The old thing is beyond saving.",
        bias: "wysiati",
        why: "This verdict rests on what annoys you today. It skips the business rules that live only in the old code.",
        ask: "What does the old code know that nobody wrote down?",
      },
    ],
    call: "Don’t rewrite it all at once. Replace the worst part first, and review in three months.",
    sure: "About 25% for the full rewrite. Moderate to high for the step-by-step path.",
    usual:
      "Big rewrites of working systems often take two to three times the estimate, and some never fully replace the original.",
    fails:
      "A year from now, hidden rules turned up halfway. You are running both systems, six months became eighteen, and the project was stopped half done.",
    better:
      "Replace one part at a time behind the same interface. Set the timeline from your own track record.",
  },
  {
    id: "sell",
    label: "Hold a falling stock",
    said: [
      "I won’t sell my shares even though they’re down 40%. I’ll hold till they’re ",
      {
        text: "back to what I paid",
        bias: "anchoring",
        why: "The price you paid is just a number you remember. The share does not remember it.",
        ask: "If you had never seen that price, what would you say it is worth?",
      },
      ". ",
      {
        text: "I bought at $100, it’s $60.",
        bias: "sunk-cost",
        why: "You are holding because of money already spent, not because of what the next dollar here is likely to earn.",
        ask: "If you had $60 in cash today, would you buy this share?",
      },
      " ",
      {
        text: "Selling locks in the loss.",
        bias: "loss-aversion",
        why: "You are avoiding the pain of making the loss real. That says nothing about what the share will do next.",
        ask: "Are you choosing a better result, or dodging a bad feeling?",
      },
      " ",
      {
        text: "I’ve read up and there are reasons it’ll bounce back.",
        bias: "confirmation",
        why: "You may have looked for these reasons after you had already decided to hold.",
        ask: "Did you find these reasons before you decided, or after?",
      },
      " It was $100 once, so it can be again. I’d feel like an idiot selling at the bottom.",
    ],
    call: "Forget the price you paid. With fresh cash, would you buy this at $60 today?",
    sure: "Low, for the plan to hold until you break even.",
    usual:
      "A share price has no memory. “It was $100 once” does not tell you if $60 is cheap today.",
    fails:
      "A year from now, it slid to $40 while you waited to break even. The money could have been growing somewhere else.",
    better:
      "Hold only if you would buy it today at $60. If not, sell and put the money to better use.",
  },
];

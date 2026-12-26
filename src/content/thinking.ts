/**
 * My Thinking (owner, 2026-12-26): the static page behind "More about me". Each entry is one
 * full-width card on /my-thinking, in this order. To change a card, change its text here.
 */
export type ThinkingCard = {
  /** The card's address on the page: /my-thinking#the-mindset. */
  id: string;
  title: string;
  summary: string;
  sections: { heading: string; paragraphs?: string[]; points?: string[] }[];
};

/** Update when the text below changes; the sitemap reads it. */
export const thinkingUpdated = '2026-12-26';

export const thinkingCards: ThinkingCard[] = [
  {
    id: 'how-i-think',
    title: 'How I Think',
    summary: 'How I approach a problem before I open the code editor, and how I decide what is worth building.',
    sections: [
      {
        heading: 'Start with the problem',
        paragraphs: [
          'A client usually comes to me with a solution in mind: a website, an app, a dashboard. I like to go one step back and ask what should be different once it exists. More orders? Fewer phone calls? Less time spent on paperwork?',
          'The answer often changes what we build. Sometimes it makes the project smaller, and that is good news for everyone.',
        ],
      },
      {
        heading: 'Use what already exists',
        paragraphs: [
          'If a good solution is already out there, I would rather use it than build it again. A regular business website can run well on WordPress. Custom work makes sense when nothing solves the problem yet, or when nothing solves it the way you need.',
          'I build custom software, and I still say this. Spending more is only worth it when you get something for it.',
        ],
      },
      {
        heading: 'Break it into parts',
        paragraphs: [
          'I studied electrical and electronic engineering. One habit from engineering carries over well: when a system is too big to understand, split it into parts, understand each part, and then look at how they connect.',
        ],
      },
      {
        heading: 'Questions I ask before I start',
        points: [
          'Who will use this, and on what device?',
          'What is the one thing it has to do well?',
          'What can we leave out of the first version?',
          'Who will look after it once it is live?',
        ],
      },
    ],
  },
  {
    id: 'the-mindset',
    title: 'The Mindset',
    summary: 'The habits I try to work by: keep learning, be honest about what I know, and finish what I start.',
    sections: [
      {
        heading: 'Keep learning',
        paragraphs: [
          'I have been building websites since 2017. The tools have changed many times since then, and they will change again. So I try not to tie my identity to one tool. What I want to be good at is learning the next one.',
        ],
      },
      {
        heading: 'Say "I don\'t know yet"',
        paragraphs: [
          'Nobody knows everything in this field. When I am unsure, I say so, go and find out, and come back with an answer. A guess that sounds confident can cost a client far more than a day of checking.',
        ],
      },
      {
        heading: 'Small steps, every day',
        paragraphs: [
          'Big improvements are hard to plan. Small ones are easy to start. Read one page of documentation, fix one thing that annoys you, or write down one lesson from today. Do that for a year and you will notice the difference.',
        ],
      },
      {
        heading: 'What I hold myself to',
        points: [
          'Finish the work, including the boring last part.',
          'Tell people early when something will be late.',
          'Own my mistakes and fix them.',
          'Leave the code easier to read than I found it.',
        ],
      },
    ],
  },
  {
    id: 'ideas-and-insights',
    title: 'Ideas and Insights',
    summary: 'Ideas about websites, small businesses and software that I keep coming back to.',
    sections: [
      {
        heading: 'One good page can beat a big website',
        paragraphs: [
          'A new business does not always need ten pages. One product, one clear landing page and one simple order form can be enough to find out if people want to buy. If they do, there is time to build the rest.',
        ],
      },
      {
        heading: 'Speed is part of the design',
        paragraphs: [
          'Many visitors arrive on a phone with an average connection. If the page takes too long, they never see how nice it looks. I treat loading time as a design decision, and I make it early.',
        ],
      },
      {
        heading: 'The owner should be able to run it',
        paragraphs: [
          'A website is only finished when its owner can use it. If changing a price means calling a developer, something is missing. That is why I care about the admin side as much as the part visitors see.',
        ],
      },
      {
        heading: 'Simple is harder than it looks',
        paragraphs: [
          'Adding a feature is easy to agree on. Leaving one out takes a conversation. But each extra button is one more thing to learn, test and look after, so I like to ask what would happen if we did without it.',
        ],
      },
    ],
  },
  {
    id: 'beyond-the-code',
    title: 'Beyond the Code',
    summary: 'Good software depends on more than good code. It also takes listening, clear words and trust.',
    sections: [
      {
        heading: 'Listening is part of the job',
        paragraphs: [
          'The person who runs the business knows things that will never appear in a requirements document. I learn more from hearing how they spend a normal working day than from a list of features.',
        ],
      },
      {
        heading: 'Explain it in plain words',
        paragraphs: [
          'If I can only explain a decision in technical terms, the client cannot really agree to it. So I try to say what it means for them: what it costs, what it saves, and what could go wrong.',
        ],
      },
      {
        heading: 'Trust is built in small moments',
        paragraphs: [
          'People remember whether you replied, whether you told them about a problem before they found it, and whether the final price matched what you said. Good code matters, but it cannot make up for those.',
        ],
      },
      {
        heading: 'Someone else will read this',
        paragraphs: [
          'Most code is read many more times than it is written. I write for the next person who has to change it. Quite often, that person is me a few months later.',
        ],
      },
    ],
  },
  {
    id: 'future-notes',
    title: 'Future Notes',
    summary: 'How to keep pace with technology today without chasing every new thing.',
    sections: [
      {
        heading: 'You do not have to follow everything',
        paragraphs: [
          'Something new comes out every week. Trying to keep up with all of it is tiring, and most of it will not matter to your work. I look for the changes that solve a problem I already have, and I let the rest go by.',
        ],
      },
      {
        heading: 'AI is a tool, so learn to use it well',
        paragraphs: [
          'AI can write a draft, explain an error or handle repetitive work. It can also be wrong while sounding sure of itself. The useful skill is knowing what to ask for and how to check what comes back.',
          'I think people who understand their own field will get the most from it, because they can tell a good answer from a bad one.',
        ],
      },
      {
        heading: 'The basics last longer',
        paragraphs: [
          'Frameworks come and go. Knowing how the web works, how data is stored, and how to break down a problem stays useful through all of it. When you are not sure what to learn next, go deeper into the basics.',
        ],
      },
      {
        heading: 'How to keep pace, step by step',
        points: [
          'Pick one new thing at a time and build something small with it.',
          'Set aside a fixed time each week for learning.',
          'Try a new tool on a small project before you trust it with a big one.',
          'Ask what problem it solves. If you cannot answer, wait.',
          'Share what you learn. Explaining it shows you what you have not understood yet.',
        ],
      },
    ],
  },
];

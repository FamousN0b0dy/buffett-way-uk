/*
 * The Snowball — story, chapters, companies and life events.
 * Pure data plus small effect functions. The engine passes an `api`
 * object into every effect so this file never touches the DOM.
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------------------
  // Chapters: each is a stage of Buffett's life, mapped onto the player's age.
  // ---------------------------------------------------------------------------
  const CHAPTERS = [
    {
      id: 1, name: 'The paper round', from: 18, to: 21,
      buffett: 'Warren Buffett, 1930 to 1949',
      story: [
        'Warren Buffett was born in Omaha, Nebraska, in 1930. As a boy he sold chewing gum and bottles of Coca-Cola door to door, and later delivered thousands of newspapers on several rounds at once.',
        'At 11 he bought his first shares: three shares of Cities Service at $38 each. They fell to $27, and when they crept back to $40 he sold, relieved. Soon after they rose to around $200. He never forgot the lesson.',
        'He filed his first tax return at 14, claiming his bicycle as a business expense, and was buying farmland with his savings while still at school.'
      ],
      lesson: 'Start early, spend less than you earn, and once you buy something good, be patient.',
      guide: 'You are 18 with a little money saved from a Saturday job. That head start is worth more than you think, because compounding needs time more than it needs money.'
    },
    {
      id: 2, name: 'The student of value', from: 22, to: 29,
      buffett: 'Warren Buffett, 1949 to 1956',
      story: [
        'At 19 Buffett read Benjamin Graham’s book The Intelligent Investor and later called it by far the best book about investing ever written. He went to Columbia Business School to study under Graham himself.',
        'Graham taught two ideas Buffett used for life. Mr Market is a moody business partner who offers you silly prices; you can ignore him or take advantage of him, but never let him tell you what something is worth. And always buy with a margin of safety.',
        'Terrified of public speaking, he also paid $100 for a Dale Carnegie course. He kept the certificate on his office wall, not his degrees.'
      ],
      lesson: 'Invest in yourself first. Then let the market serve you, not lead you.',
      guide: 'Your career is your biggest asset right now. Your workplace pension and a Stocks and Shares ISA are the two best tools a UK investor has, so start using both.'
    },
    {
      id: 3, name: 'The partnership', from: 30, to: 39,
      buffett: 'Warren Buffett, 1956 to 1969',
      story: [
        'In 1956, aged 26, Buffett started an investment partnership in Omaha with money from family and friends. It never had a losing year.',
        'He hunted for "cigar butts": dull, unloved companies so cheap they had one last free puff left in them. In 1958 he bought a house in Omaha for $31,500, and he still lives there today.',
        'In 1969 he closed the partnership, telling his partners he could no longer find bargains in a market that had got carried away.'
      ],
      lesson: 'Price is what you pay; value is what you get. Know the difference, and live below your means.',
      guide: 'This decade usually brings the first real market crash of your investing life. How you behave in it matters more than which fund you picked.'
    },
    {
      id: 4, name: 'Building Berkshire', from: 40, to: 54,
      buffett: 'Warren Buffett, 1965 to 1990',
      story: [
        'In 1965 Buffett took control of Berkshire Hathaway, a struggling textile mill. He later called it one of his worst mistakes: a cheap business that kept eating cash.',
        'His partner Charlie Munger pushed him to a better idea: it is far better to buy a wonderful company at a fair price than a fair company at a wonderful price. In 1972 Berkshire bought See’s Candies for $25 million. Its loyal customers let it raise prices year after year, and it paid for itself many times over.',
        'On Black Monday in October 1987, the US market fell 22.6% in a single day. Buffett sold nothing. Within a year he was buying Coca-Cola shares, which he held for decades. "Our favourite holding period is forever," he wrote.'
      ],
      lesson: 'Own wonderful businesses with a moat, and hold them through the storms.',
      guide: 'Your pot is big enough now that a crash will hurt to look at. That is exactly when patient owners get rewarded.'
    },
    {
      id: 5, name: 'The oracle holds his nerve', from: 55, to: 66,
      buffett: 'Warren Buffett, 1999 to 2017',
      story: [
        'In 1999 everyone was getting rich from internet shares. Buffett refused to buy businesses he did not understand, and critics said he had lost his touch. When the bubble burst in 2000, they went quiet. He called it staying inside his circle of competence.',
        'In October 2008, at the depth of the financial crisis, he wrote in the New York Times: "Buy American. I am." Be fearful when others are greedy, he said, and greedy when others are fearful.',
        'In 2008 he also made a $1 million bet that a plain, low-cost S&P 500 index fund would beat a hand-picked group of hedge funds over ten years. The index fund won by a wide margin. Fees, he said, are the quiet killer of returns.'
      ],
      lesson: 'Avoid what you do not understand, keep costs low, and be brave when others panic.',
      guide: 'Retirement is coming into view. Your State Pension starts at 67 and you can reach your own pension from 57. Do not let a late bubble tempt you.'
    },
    {
      id: 6, name: 'Giving it back', from: 67, to: 80,
      buffett: 'Warren Buffett, 2006 to today',
      story: [
        'In 2006 Buffett pledged the vast majority of his fortune to charity. In 2010 he helped start the Giving Pledge, asking the world’s richest people to give away at least half of their wealth.',
        'In his 2013 letter he described the instructions for money left to his wife: put 10% in short-term government bonds and 90% in a very low-cost S&P 500 index fund. That is the advice he gives most people.',
        'Most of his fortune arrived after his 60th birthday, because compounding does its heaviest lifting at the end. At the end of 2025, aged 95, he handed the chief executive job at Berkshire to Greg Abel.'
      ],
      lesson: 'Wealth is a tool. Keep it simple, keep it cheap, and decide what it is for.',
      guide: 'You have stopped working. Now your pot pays your bills, and the question becomes what you want your money to do once you have enough.'
    }
  ];

  // ---------------------------------------------------------------------------
  // Real, well-known Buffett quotes, attributed. Used as the guide's sayings.
  // ---------------------------------------------------------------------------
  const QUOTES = [
    'Rule No. 1: Never lose money. Rule No. 2: Never forget rule No. 1.',
    'Price is what you pay; value is what you get.',
    'Be fearful when others are greedy and greedy when others are fearful.',
    'Our favourite holding period is forever.',
    'Someone’s sitting in the shade today because someone planted a tree a long time ago.',
    'Risk comes from not knowing what you’re doing.',
    'The stock market is a device for transferring money from the impatient to the patient.',
    'It’s far better to buy a wonderful company at a fair price than a fair company at a wonderful price.',
    'Only when the tide goes out do you discover who’s been swimming naked.',
    'Life is like a snowball. The important thing is finding wet snow and a really long hill.'
  ];

  // ---------------------------------------------------------------------------
  // Lessons the player can unlock. Shown in the journal and final scorecard.
  // ---------------------------------------------------------------------------
  const LESSONS = {
    startEarly: { title: 'Start early', text: 'Time in the market is the main ingredient of compounding. Money invested at 18 has about 50 years to grow.' },
    isa: { title: 'Use your ISA', text: 'Gains and dividends inside a Stocks and Shares ISA are free of UK tax. You can put in up to £20,000 a year.' },
    pension: { title: 'Take the free money', text: 'Workplace pension contributions get tax relief and your employer adds money too. Turning down an employer match is turning down a pay rise.' },
    emergency: { title: 'Keep an emergency fund', text: 'Three to six months of spending in cash means a broken boiler never forces you to sell investments or borrow on a credit card.' },
    debt: { title: 'Kill expensive debt first', text: 'Paying off a card charging 22% is a guaranteed 22% return. No investment reliably beats that.' },
    fees: { title: 'Fees compound too', text: 'A 1.5% yearly fee sounds small, but over 40 years it can eat around a third of your final pot. Low-cost index funds keep that money working for you.' },
    mrMarket: { title: 'Mr Market is moody', text: 'Prices swing far more than the value of the businesses underneath. A crash is a sale, not a verdict.' },
    panic: { title: 'Selling in a panic locks in losses', text: 'Selling after a fall turns a paper loss into a real one, and you usually miss the rebound.' },
    hype: { title: 'Stay inside your circle of competence', text: 'If you cannot explain how something makes money, you are speculating, not investing.' },
    moat: { title: 'Look for a moat', text: 'A brand, network or cost advantage that competitors cannot easily copy lets a business earn high returns for decades.' },
    margin: { title: 'Margin of safety', text: 'Even a great business is a poor investment if you pay far too much for it.' },
    diversify: { title: 'Diversify', text: 'A global index fund owns thousands of companies. No single failure can sink you.' },
    lifestyle: { title: 'Watch lifestyle creep', text: 'Spending every pay rise keeps you on the treadmill. Saving half of each rise builds wealth without feeling poorer.' },
    selfInvest: { title: 'Invest in yourself', text: 'Skills that raise your earnings compound for your whole career and cannot be taxed away or inflated away.' },
    scam: { title: 'If it sounds too good to be true...', text: 'Guaranteed high returns are the hallmark of a scam. Check the FCA register and the FCA warning list before you hand anyone money.' },
    bonds: { title: 'Steady the ship near the end', text: 'Holding some bonds or cash as you start drawing on your pot means you are not forced to sell shares in a crash.' },
    giving: { title: 'Decide what it is for', text: 'Buffett has given most of his fortune away. Knowing what your wealth is for makes it easier to stay patient.' }
  };

  // ---------------------------------------------------------------------------
  // Fictional companies for the "read the annual report" mini-game.
  // archetype drives hidden returns: wonderful > fair > cigar > pricey > story.
  // ---------------------------------------------------------------------------
  const COMPANY_POOLS = {
    wonderful: [
      { name: 'Kettlewell’s Fudge', what: 'Makes boxed fudge sold in every seaside town. People queue for it at Christmas.' },
      { name: 'Hartley Rail Freight', what: 'Owns the only freight line into three big ports. Customers have no real alternative.' },
      { name: 'Brightwater Insurance', what: 'Sells car insurance cheaply because its costs are the lowest in the country.' },
      { name: 'Penrose Paints', what: 'The paint brand decorators trust. Its tins cost a little more and nobody minds.' }
    ],
    cigar: [
      { name: 'Pennine Woollen Mills', what: 'An old textile mill. The factory and land are worth more than the share price, but sales shrink every year.' },
      { name: 'Ashby Video Rental', what: 'A chain of video shops with cash in the bank. Streaming is eating its customers.' },
      { name: 'Corran Coal Haulage', what: 'Trucks coal to power stations that are closing. Very cheap, very unloved.' }
    ],
    pricey: [
      { name: 'Lumen Lifestyle', what: 'A wonderful, much-loved trainer brand. Everyone already knows it, and the share price assumes perfection.' },
      { name: 'Greyfriars Software', what: 'Excellent accounting software with loyal customers, but the shares cost 70 years of profits.' }
    ],
    story: [
      { name: 'QuantumLeaf AI', what: 'Promises to reinvent everything with AI. No profits yet, and the plan changes each quarter.' },
      { name: 'HyperLoop Logistics', what: 'Says it will deliver parcels by drone within a year. It has said that for four years.' },
      { name: 'MetaVerse Estates', what: 'Sells virtual land. Revenue doubled last year to £200,000; it is valued at £3 billion.' }
    ]
  };

  const ARCHETYPES = {
    wonderful: { mu: 0.105, sd: 0.2, bust: 0.003, signals: { moat: 'Wide', debt: 'Low', mgmt: 'Honest, owns shares', pe: [16, 22], understand: 'Easy' } },
    cigar: { mu: 0.03, sd: 0.28, bust: 0.03, signals: { moat: 'None', debt: 'Medium', mgmt: 'Tired', pe: [4, 7], understand: 'Easy' } },
    pricey: { mu: 0.035, sd: 0.25, bust: 0.004, signals: { moat: 'Wide', debt: 'Low', mgmt: 'Excellent', pe: [55, 80], understand: 'Easy' } },
    story: { mu: -0.04, sd: 0.65, bust: 0.09, signals: { moat: 'Unclear', debt: 'High', mgmt: 'Promotional', pe: [0, 0], understand: 'Hard' } }
  };

  // ---------------------------------------------------------------------------
  // Life events. `when` decides eligibility, `weight` how likely it is picked.
  // Effects receive (s, api) and return a short outcome sentence.
  // ---------------------------------------------------------------------------
  const LIFE_EVENTS = [
    {
      id: 'car', weight: 3, repeat: true,
      when: (s) => s.age >= 19 && s.age < 75,
      title: 'The car fails its MOT',
      body: (s, api) => `The garage wants ${api.money(api.real(s, 1400))} for repairs.`,
      choices: [
        { label: 'Pay the bill', effect: (s, api) => api.spend(s, api.real(s, 1400), 'Car repairs') }
      ]
    },
    {
      id: 'boiler', weight: 2, repeat: true,
      when: (s) => s.age >= 26,
      title: 'The boiler gives up in January',
      body: (s, api) => `A new boiler costs ${api.money(api.real(s, 3200))}. It is not optional.`,
      choices: [
        { label: 'Replace it', effect: (s, api) => api.spend(s, api.real(s, 3200), 'New boiler') }
      ]
    },
    {
      id: 'redundancy', weight: 1.4, repeat: true,
      when: (s) => s.working && s.age >= 24 && s.age < 64 && !s.flags.redundantRecently,
      title: 'Your job is made redundant',
      body: (s, api) => `Your employer is restructuring. You get ${api.money(s.salary * 0.15)} redundancy pay, but it may take months to find work.`,
      choices: [
        {
          label: 'Look for work and live on savings',
          effect: (s, api) => {
            s.flags.redundantRecently = 6;
            api.receive(s, s.salary * 0.15, 'Redundancy pay');
            s.monthsOut = 5;
            api.learn(s, 'emergency');
            return 'You will earn nothing for about five months this year. Your emergency fund has to carry you.';
          }
        }
      ]
    },
    {
      id: 'payrise', weight: 2.2, repeat: true,
      when: (s) => s.working && s.age >= 22 && s.age < 60,
      title: 'A promotion and a 12% pay rise',
      body: () => 'Well earned. Your friends suggest a nicer flat and a new car to celebrate.',
      choices: [
        {
          label: 'Save half of the rise',
          effect: (s, api) => {
            s.salary *= 1.12; s.plan.saveRate = Math.min(0.6, s.plan.saveRate + 0.04);
            api.learn(s, 'lifestyle'); s.stats.wise++;
            return 'Your saving rate goes up by 4 points and you still feel richer.';
          }
        },
        {
          label: 'Upgrade the lifestyle',
          effect: (s, api) => {
            s.salary *= 1.12; s.plan.saveRate = Math.max(0, s.plan.saveRate - 0.03);
            return 'Life feels great. Your saving rate slips by 3 points, and the new car loses value every year.';
          }
        }
      ]
    },
    {
      id: 'course', weight: 1.5, once: true,
      when: (s) => s.working && s.age >= 21 && s.age < 40,
      title: 'A public speaking course',
      body: (s, api) => `A ${api.money(api.real(s, 900))} evening course could help you present at work. Buffett said his $100 Dale Carnegie course was one of his best investments.`,
      choices: [
        {
          label: 'Sign up',
          effect: (s, api) => {
            api.spend(s, api.real(s, 900), 'Public speaking course');
            s.salary *= 1.08; s.growthBoost += 0.004; api.learn(s, 'selfInvest'); s.stats.wise++;
            return 'You are terrified for six weeks, then promoted. Salary up 8% and your career grows a little faster.';
          }
        },
        { label: 'Maybe next year', effect: () => 'You keep the money. Your career carries on as before.' }
      ]
    },
    {
      id: 'qualification', weight: 1.2, once: true,
      when: (s) => s.working && s.age >= 25 && s.age < 45,
      title: 'A professional qualification',
      body: (s, api) => `Evening study for three years and ${api.money(api.real(s, 4000))} in fees. People with it earn more.`,
      choices: [
        {
          label: 'Do it',
          effect: (s, api) => {
            api.spend(s, api.real(s, 4000), 'Qualification fees');
            s.salary *= 1.1; s.growthBoost += 0.006; api.learn(s, 'selfInvest'); s.stats.wise++;
            return 'Long evenings pay off. Salary up 10% and faster growth for the rest of your career.';
          }
        },
        { label: 'Not for me', effect: () => 'You keep your evenings free.' }
      ]
    },
    {
      id: 'wedding', weight: 2, once: true,
      when: (s) => s.age >= 26 && s.age <= 38,
      title: 'You are getting married',
      body: (s, api) => `Congratulations! The average UK wedding costs about ${api.money(api.real(s, 20000))}. A small one costs about ${api.money(api.real(s, 6000))}.`,
      choices: [
        { label: 'Small and lovely', effect: (s, api) => { api.spend(s, api.real(s, 6000), 'Wedding'); s.stats.wise++; return 'A brilliant day with the people who matter.'; } },
        { label: 'The full works', effect: (s, api) => api.spend(s, api.real(s, 22000), 'Wedding') }
      ]
    },
    {
      id: 'inheritance', weight: 1, once: true,
      when: (s) => s.age >= 35 && s.age < 65,
      title: 'An unexpected inheritance',
      body: (s, api) => `A great aunt leaves you ${api.money(api.real(s, 15000))}.`,
      choices: [
        {
          label: 'Invest it in my ISA',
          effect: (s, api) => { api.receive(s, api.real(s, 15000), 'Inheritance'); api.investCash(s, api.real(s, 15000)); s.stats.wise++; return 'Into the ISA it goes, to compound for decades.'; }
        },
        { label: 'Treat the family to a big holiday', effect: (s, api) => 'A wonderful trip. The money is gone.' }
      ]
    },
    {
      id: 'adviser', weight: 1.3, repeat: true,
      when: (s) => s.age >= 25 && s.age < 70 && api_hasPot(s, 10000) && !s.flags.adviserAsked,
      title: 'A smooth adviser calls',
      body: () => 'He offers to move your money into his "premium managed fund". It costs 1.5% a year plus 0.5% for his advice. "You get what you pay for," he says.',
      choices: [
        {
          label: 'Sign up and switch my mix',
          effect: (s, api) => {
            s.flags.adviserAsked = true; s.plan.mix = { global: 0, uk: 0, bonds: 0, active: 100, cash: 0 };
            s.adviceFee = 0.005; api.rebalance(s); s.stats.highFee++;
            return 'Your money now sits in the managed fund. You will pay around 2% a year, every year.';
          }
        },
        {
          label: 'No thanks, I’ll stay in low-cost trackers',
          effect: (s, api) => { s.flags.adviserAsked = true; api.learn(s, 'fees'); s.stats.wise++; return 'Buffett’s ten-year hedge fund bet showed that cheap trackers usually win.'; }
        }
      ]
    },
    {
      id: 'scam', weight: 1, once: true,
      when: (s) => s.age >= 30 && api_hasPot(s, 8000),
      title: '"Guaranteed 2% a week"',
      body: () => 'A slick website with celebrity endorsements promises guaranteed returns of 2% a week through "AI forex trading". Your neighbour says it has paid out for months.',
      choices: [
        {
          label: 'Put in £5,000',
          effect: (s, api) => { api.spend(s, 5000, 'Investment scam'); s.stats.scammed++; api.learn(s, 'scam'); return 'The website vanishes three weeks later, with your money.'; }
        },
        { label: 'Check the FCA warning list', effect: (s, api) => { api.learn(s, 'scam'); s.stats.wise++; return 'It is on the list. You walk away with your money and your dignity.'; } }
      ]
    },
    {
      id: 'tip', weight: 1.4, repeat: true,
      when: (s) => s.age >= 21 && s.age < 70 && api_hasPot(s, 3000),
      title: 'A hot tip down the pub',
      body: () => 'Your mate swears a tiny mining company is about to strike gold. "Get in before Monday."',
      choices: [
        {
          label: 'Put 10% of my ISA in',
          effect: (s, api) => {
            const amt = api.wrapperValue(s, 'isa') * 0.1;
            const won = api.rand(s) < 0.15;
            api.moveWithinIsa(s, amt, won ? 2.0 : -0.85);
            s.stats.hype++;
            if (won) return `Lucky! It doubled. Your mate will never let you forget it, and next time you might not be so lucky.`;
            api.learn(s, 'hype');
            return 'No gold. The shares fall 85% and the company is suspended.';
          }
        },
        { label: 'Stick to the plan', effect: (s, api) => { api.learn(s, 'hype'); s.stats.wise++; return 'You buy your mate a pint instead.'; } }
      ]
    },
    {
      id: 'card', weight: 1.2, once: true,
      when: (s) => s.age >= 19 && s.age < 30,
      title: 'A shiny new credit card',
      body: () => 'The bank offers you a £5,000 limit at 22.9% APR. A new phone, sofa and holiday are suddenly one tap away.',
      choices: [
        { label: 'Treat myself', effect: (s, api) => { s.debt += 4000; return '£4,000 goes on the card. At 22.9% it will cost you almost £900 a year just in interest.'; } },
        { label: 'Use it only for things I can pay off', effect: (s, api) => { api.learn(s, 'debt'); s.stats.wise++; return 'You clear it in full every month. No interest, ever.'; } }
      ]
    }
  ];

  function api_hasPot(s, n) {
    const a = s.accounts;
    let v = 0;
    for (const w of ['isa', 'gia']) for (const k in a[w]) v += a[w][k].v;
    return v >= n * s.cpi;
  }

  root.BW_CONTENT = { CHAPTERS, QUOTES, LESSONS, COMPANY_POOLS, ARCHETYPES, LIFE_EVENTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.BW_CONTENT;
})(typeof window !== 'undefined' ? window : globalThis);

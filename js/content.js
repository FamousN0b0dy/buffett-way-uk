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
      id: 1, name: 'The paper round', from: 1948, to: 1949,
      buffett: 'Warren Buffett, 1930 to 1949',
      story: [
        'Warren Buffett was born in Omaha, Nebraska, in 1930. As a boy he sold chewing gum and bottles of Coca-Cola door to door, and later delivered thousands of newspapers on several rounds at once.',
        'At 11 he bought his first shares: three shares of Cities Service at $38 each. They fell to $27, and when they crept back to $40 he sold, relieved. Soon after they rose to around $200. He never forgot the lesson.',
        'He filed his first tax return at 13, claiming his bicycle as a business expense, and was buying farmland with his savings while still at school.'
      ],
      lesson: 'Start early, spend less than you earn, and once you buy something good, be patient.',
      guide: 'You are 18 with a little money saved from a Saturday job. That head start is worth more than you think, because compounding needs time more than it needs money.'
    },
    {
      id: 2, name: 'The student of value', from: 1950, to: 1955,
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
      id: 3, name: 'The partnership', from: 1956, to: 1969,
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
      id: 4, name: 'Building Berkshire', from: 1970, to: 1989,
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
      id: 5, name: 'The oracle holds his nerve', from: 1990, to: 2009,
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
      id: 6, name: 'Giving it back', from: 2010, to: 2026,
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
      id: 'payrise', weight: 1.1, repeat: true,
      when: (s) => s.working && s.age >= 22 && s.age < 60,
      title: 'A promotion and a 12% pay rise',
      body: () => 'Well earned. Your friends suggest a nicer flat and a new car to celebrate.',
      choices: [
        {
          label: 'Save half of the rise',
          effect: (s, api) => {
            s.salary *= 1.12; s.plan.saveRate = Math.min(0.6, s.plan.saveRate + 0.02);
            api.learn(s, 'lifestyle'); s.stats.wise++;
            return 'Your saving rate goes up by 2 points and you still feel richer.';
          }
        },
        {
          label: 'Upgrade the lifestyle',
          effect: (s, api) => {
            s.salary *= 1.12; s.plan.saveRate = Math.max(0, s.plan.saveRate - 0.02);
            return 'Life feels great. Your saving rate slips by 2 points, and the new car loses value every year.';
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


  // ---------------------------------------------------------------------------
  // Real history. `year` is when it happened; recaps (default) show the
  // following January so they never spoil the year ahead. `when: 'start'`
  // shows at the start of that year (used for temptations).
  // ---------------------------------------------------------------------------
  const HISTORY = [
    { year: 1950, title: 'War in Korea', body: ['War broke out in Korea in June 1950 and shares dipped sharply. By the end of the year they were higher than before it started.'], lesson: 'mrMarket', guide: 'Scary headlines rarely change what good businesses earn over ten years.' },
    { year: 1954, title: 'Back above the 1929 peak', body: ['In 1954 the US market price index finally climbed past its 1929 peak, 25 years after the Great Crash.', 'Investors who reinvested their dividends got back to even years earlier. Dividends matter far more than most people think.'], lesson: 'diversify' },
    { year: 1962, title: 'The Kennedy slide', body: ['In the first half of 1962 shares fell by more than a quarter after a row between the President and the steel industry. By the end of the next year they had recovered.'], lesson: 'mrMarket' },
    { year: 1968, when: 'start', title: 'The go-go years', body: ['Everyone is talking about the new "go-go" funds and conglomerates, which have doubled in a couple of years. Your friend says index investing is for dinosaurs.', 'Buffett is about to close his partnership because he cannot find anything sensibly priced.'], guide: 'When everyone is sure, prices already assume the best.',
      choices: [
        { label: 'Put 20% of my ISA in a hot go-go fund', effect: (s, api) => { api.moveToHot(s, 0.2); s.stats.hype++; return 'You buy the hot fund. Let’s see how it does.'; } },
        { label: 'Stay in my boring tracker', effect: (s, api) => { s.stats.wise++; api.learn(s, 'hype'); return 'You stay put. Boring is a feature.'; } }
      ] },
    { year: 1974, title: 'The worst crash since the 1930s', body: ['Between 1973 and 1974 an oil embargo and rampant inflation crushed shares. US shares lost around half their real value. In Britain it was worse: the FT 30 index fell about 70% from its 1972 peak.', 'Buffett told an interviewer in 1974 that it was the time to start investing.'], lesson: 'mrMarket', guide: 'The people who sold at the bottom in 1974 locked in the worst losses of their lives.' },
    { year: 1975, title: 'The great rebound', body: ['In January 1975 British shares began one of the fastest rallies ever recorded, more than doubling within a year. Investors who had sold in the panic missed it.'], lesson: 'panic' },
    { year: 1976, title: 'The first index fund', body: ['In 1976 John Bogle launched the first index fund for ordinary investors. Critics called it "Bogle’s folly" because it did not even try to beat the market.', 'Decades later, cheap index funds hold trillions and beat most professional managers after costs. Buffett has said Bogle did more for ordinary investors than anyone.'], lesson: 'fees' },
    { year: 1979, title: 'Inflation hits double digits', body: ['Prices in Britain rose by over 13% in 1979 and by 18% in 1980. Cash in the bank lost real value fast, and long-dated bonds were called "certificates of confiscation".', 'In October 1979 Britain also abolished exchange controls, so UK savers could finally invest abroad freely.'], lesson: 'bonds' },
    { year: 1982, title: 'The great bull market begins', body: ['In August 1982 interest rates started to fall and one of the longest bull markets in history began. Over the next 18 years shares rose more than tenfold.'], lesson: 'startEarly' },
    { year: 1986, title: 'Big Bang and "Tell Sid"', body: ['The City of London was deregulated in the "Big Bang" of October 1986. The same year, British Gas shares were sold to the public with the famous "If you see Sid, tell him" adverts, and millions of people bought shares for the first time.', 'From 1987 they could use a Personal Equity Plan (PEP), the tax-free ancestor of the ISA.'], lesson: 'isa' },
    { year: 1987, title: 'Black Monday', body: ['On 19 October 1987 the US market fell 22.6% in a single day. The FTSE 100 lost about a quarter over two days, in the week after the Great Storm.', 'Buffett sold nothing. Despite the crash, US shares ended the year slightly up.'], lesson: 'mrMarket', guide: 'If you sold on Black Monday, you sold at the bottom.' },
    { year: 1992, title: 'Black Wednesday', body: ['On 16 September 1992 Britain crashed out of the European Exchange Rate Mechanism. Interest rates were raised to 15% for a few hours, then cut. UK shares rallied afterwards.'], lesson: 'mrMarket' },
    { year: 1998, when: 'start', title: 'The internet changes everything', body: ['Internet shares are doubling every few months. A colleague has quit to day-trade. Buffett is being mocked for refusing to buy tech.', 'A new "Internet Opportunities Fund" is advertised on every bus.'], guide: 'If you cannot explain how it makes money, you are not investing.',
      choices: [
        { label: 'Put 20% of my ISA in the internet fund', effect: (s, api) => { api.moveToHot(s, 0.2); s.stats.hype++; return 'You are in. Everyone at work is jealous.'; } },
        { label: 'Stay inside my circle of competence', effect: (s, api) => { s.stats.wise++; api.learn(s, 'hype'); return 'You stay boring. Some friends laugh at you.'; } }
      ] },
    { year: 1999, title: 'The ISA is born', body: ['In April 1999 the Individual Savings Account replaced PEPs and TESSAs. Everything earned inside it is free of UK tax. Today you can put in up to £20,000 a year.'], lesson: 'isa' },
    { year: 2000, title: 'The dot-com bubble bursts', body: ['From March 2000, technology shares collapsed. The tech-heavy Nasdaq index eventually fell about 78%. Many internet companies vanished completely.', 'Buffett’s critics went quiet.'], lesson: 'hype' },
    { year: 2002, title: 'Three bad years in a row', body: ['Shares fell in 2000, 2001 and 2002, the first three-year fall since the Second World War. The FTSE 100 halved from its peak. Patient index investors who kept buying were buying at a big discount.'], lesson: 'mrMarket' },
    { year: 2007, title: 'A run on Northern Rock', body: ['In September 2007 savers queued outside Northern Rock branches to take their money out: the first run on a British bank for well over a century. Savings up to the protection limit were guaranteed.', 'Today the Financial Services Compensation Scheme protects £85,000 per person per banking group.'], lesson: 'emergency' },
    { year: 2008, title: 'The financial crisis', body: ['Lehman Brothers collapsed in September 2008. Banks across the world were rescued, including RBS and Lloyds in Britain. Shares fell by roughly half from their peak.', 'In October Buffett wrote: "Buy American. I am." He invested billions in companies others were dumping.'], lesson: 'panic', guide: 'Be greedy when others are fearful. Easy to say, very hard to do.' },
    { year: 2009, title: 'The bottom nobody rang a bell for', body: ['Shares hit bottom in March 2009, when the news was at its very worst, then rose by more than 60% within a year.'], lesson: 'mrMarket' },
    { year: 2012, title: 'Commission is banned', body: ['From the end of 2012, UK financial advisers could no longer take hidden commission from fund companies. Charges became clearer, and cheap index funds took off in Britain.'], lesson: 'fees' },
    { year: 2015, title: 'Pension freedoms', body: ['From April 2015, UK savers could take their pension pot however they liked from age 55 (rising to 57 in 2028), instead of having to buy an annuity.'], lesson: 'pension' },
    { year: 2017, title: 'Buffett wins his bet', body: ['Buffett’s ten-year bet ended. His plain S&P 500 index fund returned about 7% a year. The hedge funds picked against him returned about 2% a year. The prize went to charity.'], lesson: 'fees' },
    { year: 2020, title: 'The pandemic crash', body: ['In February and March 2020 shares fell about a third in a few weeks as the world locked down. By August, US shares were back at new highs.'], lesson: 'panic' },
    { year: 2021, when: 'start', title: 'Meme stocks and moonshots', body: ['Some "disruptive innovation" funds more than doubled last year. Online forums are buying meme stocks and crypto tokens with funny names.', 'Your nephew says your index fund is "boomer investing".'], guide: 'Price is what you pay; value is what you get.',
      choices: [
        { label: 'Put 20% of my ISA in the innovation fund', effect: (s, api) => { api.moveToHot(s, 0.2); s.stats.hype++; return 'You join the rocket. Fasten your seat belt.'; } },
        { label: 'Keep it boring', effect: (s, api) => { s.stats.wise++; api.learn(s, 'hype'); return 'You stay put.'; } }
      ] },
    { year: 2022, title: 'Inflation returns', body: ['UK inflation passed 11% in October 2022, the highest in four decades. After the September mini-budget, government bond prices crashed and some pension funds had to be rescued.', 'Shares and bonds fell together, which is rare.'], lesson: 'bonds' },
    { year: 2025, title: 'Buffett hands over', body: ['At Berkshire’s meeting in May 2025, aged 94, Buffett announced he would step down as chief executive at the end of the year. Greg Abel took over in January 2026.', 'Berkshire had grown from a failing textile mill into one of the largest companies in the world.'], lesson: 'giving' }
  ];

  // ---------------------------------------------------------------------------
  // The fundamentals course: short lessons with a question, early in life.
  // ---------------------------------------------------------------------------
  const COURSE = [
    { year: 1948, key: 'compound', title: 'Compounding', lesson: 'startEarly',
      body: ['Compounding means your returns earn returns. £1,000 growing 7% a year becomes about £2,000 in 10 years, £7,600 in 30 years and £29,500 in 50 years.', 'Most of the growth comes at the end. That is why starting young matters more than starting rich.'],
      guide: 'Life is like a snowball. You need wet snow and a really long hill. You are standing at the top of the hill.',
      quiz: { q: 'Two friends each invest £3,000 a year at 7%. Ana starts at 25 and stops at 35. Ben starts at 35 and keeps going until 65. At 65, who has more?', options: ['Ana, despite investing for only ten years', 'Ben, because he invested three times as much', 'They have about the same'], answer: 0, why: 'Ana’s ten early years compound for 40 years and beat Ben’s 30 years of contributions.' } },
    { year: 1949, key: 'index', title: 'What an index fund is', lesson: 'diversify',
      body: ['An index fund (or tracker) buys every company in a market, in proportion to its size. You get the market’s return, minus a tiny fee.', 'A global tracker owns thousands of companies in dozens of countries. If one goes bust, you barely notice.'],
      guide: 'Buffett’s advice for most people: buy a very low-cost index fund and keep buying it, through good times and bad.',
      quiz: { q: 'Why does a global index fund rarely suffer a total loss?', options: ['It is guaranteed by the government', 'It owns thousands of companies, so no single failure matters much', 'Its manager sells before crashes'], answer: 1, why: 'Diversification spreads your money over so many businesses that one failure is a rounding error.' } },
    { year: 1950, key: 'isa', title: 'Your ISA: a tax-free wrapper', lesson: 'isa',
      body: ['A Stocks and Shares ISA is not an investment itself. It is a wrapper you put investments inside, and nothing earned inside it is ever taxed.', 'You can add up to £20,000 each tax year (6 April to 5 April). Unused allowance does not roll over. In this game your saving goes into your ISA first.'],
      quiz: { q: 'You have £5,000 of gains inside your ISA and sell. How much capital gains tax do you pay?', options: ['Nothing', '18% of the gain', 'Only on gains above £3,000'], answer: 0, why: 'Gains and dividends inside an ISA are completely tax-free.' } },
    { year: 1951, key: 'pension', title: 'Your pension: free money', lesson: 'pension',
      body: ['If you are employed, your workplace pension takes 5% of your pay and your employer adds at least 3%. Contributions get tax relief, so £80 from your pay becomes £100 in the pot for a basic-rate taxpayer.', 'The catch: you cannot touch it until 57. On the Plan tab you can pay in more, and your employer matches up to 2% extra.'],
      quiz: { q: 'Your employer matches extra pension contributions up to 2% of salary. What return is the match on that money?', options: ['About 7% a year', 'An instant 100% before any growth', 'Nothing until you retire'], answer: 1, why: 'Every pound you add (up to the cap) gets another pound from your employer straight away.' } },
    { year: 1952, key: 'buffer', title: 'Emergency fund and expensive debt', lesson: 'emergency',
      body: ['Keep three to six months of spending in an easy-access savings account. It stops a broken boiler or lost job from forcing you to sell shares at a bad time.', 'Credit cards often charge over 20% a year. Clearing them is a guaranteed return no investment can match.'],
      quiz: { q: 'You have £2,000 on a card at 23% and £2,000 spare. What gives the best guaranteed return?', options: ['Invest it in a tracker', 'Pay off the card', 'Keep it in a 4% savings account'], answer: 1, why: 'Clearing 23% debt is a certain 23% return.' } },
    { year: 1953, key: 'fees', title: 'Fees: the quiet killer', lesson: 'fees',
      body: ['A tracker might charge 0.1% a year. A managed fund often charges 1% to 1.5%, plus platform and advice fees.', 'Over 40 years, a 1.5% yearly fee can take around a third of your final pot. Most managed funds trail their index over the long run after fees.'],
      quiz: { q: 'Over 40 years at 7% growth, roughly how much smaller is a pot paying 1.5% a year in fees than one paying 0.1%?', options: ['About 5% smaller', 'About 15% smaller', 'About 40% smaller'], answer: 2, why: '1.06^40 vs 1.069^40 is a big gap: around 40% less money.' } },
    { year: 1955, key: 'business', title: 'Reading a business like Buffett', lesson: 'moat',
      body: ['Buffett asks four questions: Can I understand it? Does it have a durable advantage (a moat)? Is management honest and able? Is the price sensible?', 'The price/earnings ratio (P/E) tells you how many years of today’s profits you are paying. A P/E of 15 means £15 for every £1 of yearly profit.'],
      quiz: { q: 'Which of these is a moat?', options: ['A popular product launched last month', 'A brand people pay more for, year after year', 'A share price that has doubled'], answer: 1, why: 'Pricing power from a trusted brand is a classic moat.' } },
    { year: 1957, key: 'mrmarket', title: 'Mr Market and volatility', lesson: 'mrMarket',
      body: ['Shares fall by 10% or more most years at some point, and by 30% or more every decade or so. This is normal, and it is the price you pay for higher long-run returns.', 'Benjamin Graham’s Mr Market offers you a price every day. Some days he is euphoric, some days he is depressed. You never have to trade with him.'],
      quiz: { q: 'Your tracker is down 30% in a year. What does that tell you about the long-run value of the companies it owns?', options: ['They are worth 30% less forever', 'Very little on its own; prices swing far more than value', 'It is time to sell before it falls further'], answer: 1, why: 'Prices move with mood. Profits move much more slowly.' } },
    { year: 1960, key: 'inflation', title: 'Inflation and real returns', lesson: 'bonds',
      body: ['Inflation is the rise in prices. At 3% a year, prices double in about 24 years. A savings account paying 2% when inflation is 4% loses 2% of buying power a year.', 'This game shows all money in today’s pounds, so you always see what your money could actually buy.'],
      quiz: { q: 'Your savings pay 5% while inflation is 7%. What is your real return?', options: ['+5%', '+12%', 'About -2%'], answer: 2, why: 'Real return is roughly the interest rate minus inflation.' } },
    { year: 1962, key: 'dividends', title: 'Dividends', lesson: 'diversify',
      body: ['Many companies pay out part of their profits as dividends. Reinvested, they have provided a big share of the stock market’s total return over the last century.', 'Outside an ISA or pension, dividends above £500 a year are taxed.'],
      quiz: { q: 'What is the dividend yield of a £20 share paying £1 a year?', options: ['5%', '20%', '1%'], answer: 0, why: '£1 divided by £20 is 5%.' } },
    { year: 1965, key: 'allocation', title: 'Shares, bonds and cash', lesson: 'bonds',
      body: ['Shares grow most over decades but swing a lot. Bonds are loans that swing less and earn less. Cash is steady but usually just about keeps up with inflation.', 'Young investors can usually afford mostly shares. Nearer the time you need the money, adding bonds or cash softens the blows.'],
      quiz: { q: 'You need a house deposit in 18 months. Where should it be?', options: ['100% shares for growth', 'Cash savings', 'A hot tech fund'], answer: 1, why: 'Money needed within a few years should not be exposed to a crash.' } },
    { year: 1970, key: 'rebalance', title: 'Rebalancing', lesson: 'diversify',
      body: ['If you choose 80% shares and 20% bonds, a boom in shares will push you to 90/10. Rebalancing once a year sells a little of what did well and buys what did badly.', 'It forces you to buy low and sell high, without predicting anything. Use the Rebalance button on the Plan tab.'],
      quiz: { q: 'Shares had a great year and are now above your target. Rebalancing means...', options: ['Buying more shares', 'Selling some shares to buy bonds', 'Doing nothing ever'], answer: 1, why: 'You trim the winner back to your target.' } },
    { year: 1977, key: 'behaviour', title: 'Your worst enemy is you', lesson: 'panic',
      body: ['Studies of real investors find they earn less than the funds they own, because they buy after rises and sell after falls.', 'Write down your plan and stick to it. Buffett: "The stock market is a device for transferring money from the impatient to the patient."'],
      quiz: { q: 'Which habit costs ordinary investors the most?', options: ['Holding through crashes', 'Selling after falls and buying after rises', 'Paying into an ISA every month'], answer: 1, why: 'Chasing performance means buying high and selling low.' } },
    { year: 1985, key: 'tax', title: 'Tax outside your wrappers', lesson: 'isa',
      body: ['Money above your ISA allowance goes into a General Investment Account (GIA). There, dividends above £500 are taxed, and gains above £3,000 a year are taxed at 18% or 24% when you sell.', 'Fill your pension and ISA first. "Bed and ISA" each April moves GIA money into your ISA.'],
      quiz: { q: 'Which order is usually most tax-efficient for a basic-rate saver?', options: ['GIA, then ISA, then pension', 'Pension match, ISA, then GIA', 'Cash only'], answer: 1, why: 'Take the employer match first, then fill tax-free wrappers before taxable ones.' } },
    { year: 1995, key: 'drawdown', title: 'Spending your pot', lesson: 'bonds',
      body: ['When you retire, you start selling investments to live on. A crash early in retirement hurts most, because you sell more shares at low prices. This is sequence risk.', 'A cash or bond buffer of a few years’ spending lets you avoid selling shares in a crash.'],
      quiz: { q: 'Why is a crash in the first year of retirement worse than one 20 years in?', options: ['It is not worse', 'You must sell more shares at low prices just when your pot is biggest', 'Pensions stop paying out'], answer: 1, why: 'Selling at low prices early permanently shrinks the pot that has to last.' } }
  ];

  // ---------------------------------------------------------------------------
  // Text and effects for engine-driven events.
  // ---------------------------------------------------------------------------
  const EVENT_TEXT = {
    tutorial: {
      title: 'Welcome to 1948',
      body: ['You are 18. You were born in 1930, the same year as Warren Buffett, and you will live through the same 78 years of real market history he did, right up to today.', 'Each turn is one year. Set your plan, press Play the year, and deal with what life throws at you. Money is always shown in today’s pounds, and you play with today’s UK rules: ISAs, pensions and tax.', 'Your goal: reach high net worth, £1 million in today’s money, by investing patiently. Keep an eye on the line that shows what a plain index fund would have done with the same savings.'],
      guide: 'Hello! I’m Warren, your guide. Rule No. 1: never lose money. Rule No. 2: never forget rule No. 1.'
    },
    sandboxIntro: {
      title: 'Welcome to the sandbox',
      body: ['It is 2027 and you are 25, with a job paying \u00a332,000 and \u00a35,000 in savings. The companies on the stock market here are invented, but their share prices follow their real business results: revenue, margins, returns on capital, debt and cash.', 'Read their annual reports the way Buffett would. Over a few years prices wander with the crowd\u2019s mood. Over decades they follow the fundamentals. You have 40 years.', 'The same UK rules apply: ISA, pension and tax. Your benchmark is the whole market\u2019s index, and the chart shows how you compare.'],
      guide: 'In the short run the market is a voting machine, but in the long run it is a weighing machine. (Benjamin Graham, as Buffett often quotes him.)'
    },
    path: {
      title: 'What next after school?',
      body: ['It is 1948. You have £1,500 saved from a paper round and a Saturday job.'],
      choices: [
        { label: 'Start work now', hint: '£21,000 a year from today', effect: (s, api) => { s.path = 'work'; s.working = true; s.salary = 21000; api.learn(s, 'startEarly'); return 'You start work on £21,000. Three extra years of saving.'; } },
        { label: 'Go to university', hint: 'Part-time work, then £31,000 at 21, faster pay rises, student loan', effect: (s, api) => { s.path = 'uni'; s.working = false; return 'Off to university. Your student loan repays 9% of income above £25,000.'; } },
        { label: 'Take an apprenticeship', hint: '£17,000, rising quickly as you qualify', effect: (s, api) => { s.path = 'apprentice'; s.working = true; s.salary = 17000; s.growthBoost += 0.012; api.learn(s, 'selfInvest'); return 'You start an apprenticeship. Pay starts low but rises quickly.'; } }
      ]
    },
    crash: {
      title: 'The market is crashing',
      body: (s, q, api) => `Shares fell ${api.pct(-q.drop, 0)} from their peak this year. Your net worth is down ${api.money(q.lost)} on a year ago. The news says it could get much worse.`,
      guide: 'Be fearful when others are greedy, and greedy when others are fearful.',
      choices: [
        { label: 'Sell everything and wait in cash', hint: 'Stops the pain now', effect: (s, api) => { const t = api.panicSell(s); return `You sold ${api.money(t)} of investments. All your accounts are now in cash, and new savings will go to cash too until you change your plan.`; } },
        { label: 'Hold and carry on as normal', hint: 'Keep buying every year', effect: (s, api) => { s.stats.heldCrashes++; api.learn(s, 'mrMarket'); return 'You held. Your plan carries on.'; } },
        { label: 'Buy more with spare cash', hint: 'Invest savings above your emergency fund', effect: (s, api) => { s.stats.heldCrashes++; s.stats.boughtDips++; const spare = Math.max(0, s.cash - api.emergencyTarget(s)); const room = api.UK.isaAllowance; const amt = Math.min(spare, room); if (amt > 0) { s.cash -= amt; api.contribute(s, 'isa', amt); s.isaPrefill = amt; } api.learn(s, 'mrMarket'); return amt > 0 ? `You invested ${api.money(amt)} at bargain prices (it uses next year’s ISA allowance).` : 'You had no spare cash above your emergency fund, so you held.'; } }
      ]
    },
    rebound: {
      title: 'Still sitting in cash',
      body: (s, q, api) => `Since you sold, the market has moved ${q.since >= 0 ? 'up' : 'down'} ${api.pct(Math.abs(q.since), 0)} in real terms. Your money is still in cash.`,
      choices: [
        { label: 'Go back into my tracker', effect: (s, api) => { s.plan.mix = { tracker: 100, active: 0, bonds: 0, cash: 0 }; s.plan.pensionMix = { tracker: 100, active: 0, bonds: 0, cash: 0 }; api.rebalance(s); s.flags.panicMi = null; return 'You are back in the market.'; } },
        { label: 'Wait another year', effect: (s) => { s.flags.panicMi = s.mi; return 'You wait for things to feel safer. They rarely do.'; } }
      ]
    },
    retireAge: {
      title: 'When will you retire?',
      body: ['You are 57, the minimum age to draw your private pension. Your State Pension (about £11,973 a year) starts at 67.'],
      choices: [
        { label: 'Retire at 60', hint: 'Seven years with no State Pension', effect: (s) => { s.retireAge = 60; return 'You plan to retire at 60.'; } },
        { label: 'Retire at 67', hint: 'State Pension age', effect: (s) => { s.retireAge = 67; return 'You plan to retire at 67.'; } },
        { label: 'Work until 70', hint: 'More saving, fewer years to fund', effect: (s) => { s.retireAge = 70; return 'You will work until 70.'; } }
      ]
    },
    glide: {
      title: 'Steadying the ship',
      body: ['You are 60. Some investors move part of their money into bonds as retirement nears, so a crash cannot force them to sell shares at the bottom.', 'Buffett’s instructions for his own wife’s inheritance: 90% in a low-cost S&P 500 index fund, 10% in short-term government bonds.'],
      guide: 'There is no single right answer. Just pick a mix you can stick with in a crash.',
      choices: [
        { label: 'Buffett’s 90/10', hint: '90% tracker, 10% bonds', effect: (s, api) => { s.plan.mix = { tracker: 90, active: 0, bonds: 10, cash: 0 }; s.plan.pensionMix = { ...s.plan.mix }; api.rebalance(s); api.learn(s, 'bonds'); return 'You switch to 90% tracker and 10% bonds.'; } },
        { label: 'Classic 60/40', hint: '60% tracker, 40% bonds', effect: (s, api) => { s.plan.mix = { tracker: 60, active: 0, bonds: 40, cash: 0 }; s.plan.pensionMix = { ...s.plan.mix }; api.rebalance(s); api.learn(s, 'bonds'); return 'You switch to 60% tracker and 40% bonds.'; } },
        { label: 'Keep my current mix', effect: () => 'You keep your mix as it is.' }
      ]
    },
    pledge: {
      title: 'What is your money for?',
      body: (s, api) => `It is ${s.year}. You are ${s.age}, the age Buffett was when he pledged most of his fortune to charity. Your net worth is ${api.money(api.netWorth(s))}.`,
      choices: [
        { label: 'Give half to charities I care about', hint: 'The Giving Pledge', effect: (s, api) => api.give(s, 0.5) },
        { label: 'Give 10%', effect: (s, api) => api.give(s, 0.1) },
        { label: 'Keep it for my family', effect: () => 'You keep your wealth for your family.' }
      ]
    },
    milestone: (s, ms, api) => {
      const lines = {
        m10k: 'Your first £10,000. The snowball is small, but it is rolling.',
        m100k: '£100,000. Charlie Munger said the first £100,000 is the hardest. From here compounding starts to do the heavy lifting.',
        m250k: '£250,000. In the UK, the FCA treats someone with £250,000 of net assets (excluding their home and pension) as high net worth.',
        m1m: 'A millionaire in today’s money. You did it the Buffett way: patiently.',
        m5m: '£5 million. Very high net worth territory.'
      };
      return `${lines[ms.key]} You reached it at age ${s.age - 1}, in ${s.year - 1}.`;
    }
  };

  function api_hasPot(s, n) {
    const a = s.accounts;
    let v = 0;
    for (const w of ['isa', 'gia']) for (const k in a[w]) v += a[w][k].v;
    return v >= n;
  }

  root.BW_CONTENT = { CHAPTERS, QUOTES, LESSONS, COMPANY_POOLS, ARCHETYPES, LIFE_EVENTS, HISTORY, COURSE, EVENT_TEXT };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.BW_CONTENT;
})(typeof window !== 'undefined' ? window : globalThis);

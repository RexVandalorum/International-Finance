import { useRef, useState } from 'react';
import './tutorial.css';

// Screenshots are captured from the game, not simulated interfaces. Vite resolves
// these assets for the web, desktop and single-file builds.
const pictures = import.meta.glob<string>('./tutorial-images/*.webp', { eager: true, query: '?url', import: 'default' });

interface Lesson {
  title: string;
  minutes: number;
  goal: string;
  image: string;
  caption: string;
  steps: [string, string][];
  tip: string;
}

export const LESSONS: Lesson[] = [
  {
    title: 'Your first game', minutes: 3, goal: 'Choose a starting world and understand what you are trying to achieve.',
    image: 'menu', caption: 'The main menu: start a scenario, configure a sandbox, or return to a saved game.',
    steps: [
      ['Choose your world', 'Select Start a New Game. Scenarios begin with historical companies, rivals and dates. Sandbox lets you change the map, starting year, number of rivals, economic conditions and game length.'],
      ['Choose your baron', 'Pick a historical financier and review his starting money, railroads and traits, or make your own character. Clerk is the forgiving difficulty; Executive is the standard setting. A historical baron with an existing railroad offers a good way to learn management without building from scratch.'],
      ['Know your objective', 'You are a financier, not just a railroad manager. Your personal net worth is the measure of your fortune: cash, investments and property, less debts. Company money is not automatically your money.'],
      ['Save your progress', 'During play open the Game menu to save a named game or download a save file. Load a Saved Game restores a previous position. You can return to the main menu and continue the current game.'],
    ], tip: 'For a first game, choose The Trunk Line Wars and a historical baron who already controls a road. Leave the clock paused while exploring.',
  },
  {
    title: 'Find your way around', minutes: 3, goal: 'Learn the map, navigation drawers and clock before spending anything.',
    image: 'desk', caption: 'The game opens with the Baron’s Desk, map and the date, cash and net worth at the top.',
    steps: [
      ['Read the top bar', 'Cash is what you can spend personally. Net worth includes the value of your holdings. Miles you control, society standing and notoriety show your growing influence and reputation.'],
      ['Use the drawers', 'The navigation rail opens the Baron’s Desk, Statistician’s Office, Private life, Agents, Markets, Railroads, Construction, Industry, Politics and Gazette. Click a city or a railroad on the map to inspect it. Scroll to zoom and drag to pan.'],
      ['Control time', 'Space pauses or resumes the clock. The arrow buttons select the speed, and the up and down arrow keys change it. Esc closes an open window; Backspace goes back through linked drawers or Office pages.'],
      ['Get help', 'Hover over controls for tooltips, especially disabled buttons. Question-mark icons explain the panel or mechanic. Open Keys (or press ?) to see shortcuts. Use D for the Desk, M for Markets, R for Railroads, C for Construction and I for Industry.'],
    ], tip: 'Pause before making decisions. Advance slowly until you are comfortable with monthly settlements and alerts.',
  },
  {
    title: 'The Exchange', minutes: 4, goal: 'Understand securities, trade sizes, prices and your portfolio.',
    image: 'exchange', caption: 'Markets → Railroads: the share list, trade quantity and individual railroad trading controls.',
    steps: [
      ['Open Markets (M)', 'Portfolio shows your holdings, loans, orders and active schemes. Railroads lists railroad shares; Companies lists other securities. Bonds and Loans covers debt investments; Commodities covers grain, metal and fuel instruments. Goods, where available, shows physical regional prices.'],
      ['Read a share', 'Compare the price, dividend, earnings and control of a company. Open a railroad’s row or full report to learn why it earns money. Adjust the trade size before pressing Buy or Sell. A share gives you an ownership claim; a bond is a loan paying interest, not a vote.'],
      ['Trade carefully', 'Orders large enough to move a price can cost more than the quoted price. Commissions and spreads mean an immediate round trip loses money. Confirm your cash and holdings in Portfolio after a purchase. Prices respond to earnings, news and market conditions.'],
      ['Borrowing and shorting', 'Margin uses borrowed money to buy shares; a falling price can trigger a forced sale. A short sale profits from a fall but loses when the price rises. Standing orders wait for their conditions. Learn ordinary cash trades first.'],
    ], tip: 'Try a small cash purchase in the game, then return to Portfolio. Do not confuse commodity trading with owning the mines or mills that make the goods.',
  },
  {
    title: 'Charter a railroad', minutes: 4, goal: 'Create a company with enough capital to build and survive.',
    image: 'charter', caption: 'Railroads → Charter a new railroad: company name, jurisdiction, stock subscriptions, bonds and first line.',
    steps: [
      ['Open the charter', 'Open Railroads (R), then Charter a new railroad (called Promote a new railway in Britain). Enter a name and choose where it is chartered. Available papers and legal requirements depend on the era and nation.'],
      ['Fund the company', 'Choose the number of shares and how much you will own. Public subscriptions bring in outside capital, less commission. Shares held back in the treasury are not yet sold and do not vote. Keep a majority if you can afford it.'],
      ['Consider bonds', 'Bonds raise treasury cash without giving away ownership, but the company owes interest and principal. Compare bank offers and commissions. Keep a reserve for operating costs and the possibility of weak earnings.'],
      ['Survey the first line', 'Select an origin and destination on the charter map; add intermediate towns by selecting them. Review the estimated cost, charter fees and contractor terms. You can begin construction when permitted or hold the route on paper and build later from Construction. Founding a company does not instantly create an operating railroad.'],
    ], tip: 'Start with a modest line between towns with trade. Check the charter statement for any funding shortfall before pressing Found.',
  },
  {
    title: 'Own and control railroads', minutes: 4, goal: 'Understand the difference between owning shares and running a railroad.',
    image: 'ownership', caption: 'The Railroads drawer: ownership, market information and entry to company reports.',
    steps: [
      ['Invest or take control', 'Buying a few shares gives you a stake in dividends and price changes, not the right to direct the railroad. The controller runs its affairs. A controlling block of shares can protect your position or help you win control.'],
      ['Read the Overview', 'Open the full railroad report to see its controller, ownership, finances and voting situation. Review the board and its support before committing to a takeover. Annual meetings determine who has the votes; public shareholders can matter when nobody owns a majority.'],
      ['Protect your stake', 'Issuing new stock, selling shares or letting rivals accumulate them may dilute your control. Follow changes in your own share of the votes and the board. Canvass or nominate directors when the available controls permit it.'],
      ['Keep accounts separate', 'Dividends move cash from the company to its shareholders. Keeping earnings in the treasury makes more money available for investment and debt service. Your company may be wealthy while you personally are short of cash, or vice versa.'],
    ], tip: 'A profitable minority investment can be worthwhile. You do not have to control every road in which you own stock.',
  },
  {
    title: 'Manage a railroad', minutes: 4, goal: 'Read the company reports, delegate work and build for real demand.',
    image: 'management', caption: 'A controlled railroad’s Management tab: executives, their responsibilities and the board.',
    steps: [
      ['Inspect the railroad', 'Open the company report from the map or Railroads drawer. Overview shows its position; Finances shows its books and debt; Traffic shows freight, passengers and congested divisions; Property shows the condition of equipment and works.'],
      ['Set the policy', 'Management and Labor are available for roads you control. Hire suitable officers, set budgets and decide how much to delegate. Review wages and working conditions: poor conditions can hurt productivity, trigger strikes and raise accident risks.'],
      ['Build where it pays', 'Open Construction (C) and pick a road you control. New track, spurs, double tracking, steel rails, stations and other works take time and money. Compare contractor terms, estimated payback and available treasury funds. Congestion can justify doubling a busy division; a quiet one may not need it.'],
      ['Check the results', 'Advance time and inspect the completed months in Finances and Traffic. Earnings must cover running costs and interest. Keep cash to meet debt payments, watch refinancing warnings and avoid receivership.'],
    ], tip: 'Check whether your busiest route is actually capacity constrained before spending money on a major upgrade.',
  },
  {
    title: 'Found an industry', minutes: 4, goal: 'Select a productive works and choose a suitable location.',
    image: 'industry', caption: 'Industry → Found a company: select a type of works and compare likely sites.',
    steps: [
      ['Open Industry (I)', 'The drawer lists industrial companies, shipping lines and construction concerns. Select Found a company and choose an industrial works. Availability depends on the town, natural resources, nation and year.'],
      ['Choose what to make', 'Pick a mine, mill, refinery or other works. Read Makes, Buys and Takes to learn its output, inputs and opening time. For example, a furnace needs raw materials as well as buyers for its product.'],
      ['Compare locations', 'The site table shows rail access, founding cost, estimated annual earnings and return. Select a town to see the detailed reckoning. A high estimate is not guaranteed; prices, freight and labor conditions change.'],
      ['Found and operate', 'Name the works, review your investment and, where offered, the outside investors’ stake or existing company funding. Select Found it. Once operating, check the works’ books, production level, wages, shipping and improvements.'],
    ], tip: 'A town with raw materials and reliable transport often beats a cheaper isolated site. Keep cash for the opening period.',
  },
  {
    title: 'Supply, demand and freight', minutes: 4, goal: 'Understand how industry, transport and regional prices interact.',
    image: 'goods', caption: 'Markets → Goods: regional prices, stockpiles, monthly changes and net shipments where regional markets are modeled.',
    steps: [
      ['Follow the chain', 'A mine sells materials; a mill consumes inputs and sells processed goods; cities and businesses create demand. Railroads carry goods between producers and buyers and earn freight charges. A town without rail access may sell very little.'],
      ['Read the market', 'Where available, open Markets → Goods. Select a good and compare prices per ton, quantities in store, changes and net inward shipments. Open a row for more detail or use On the map to locate costly and cheap regions. Commodities is a separate Exchange trading page.'],
      ['Watch costs as well as sales', 'Strong demand can raise selling prices; a shortage of coal or ore can also raise a mill’s input costs. A glut can reduce revenue. Compare the works’ actual income and expenses with its founding estimate.'],
      ['Coordinate your businesses', 'If the option is present, set a works to buy inputs from your own businesses or favor your roads for shipping. The cheapest route may be best for the works, while routing freight over your railroad may benefit the railroad. Check the combined result rather than assuming every internal sale is profitable.'],
    ], tip: 'When a works loses money, inspect its input prices, sales and transport before increasing output. Some maps do not offer regional Goods markets.',
  },
  {
    title: 'Back room schemes', minutes: 4, goal: 'Understand the game’s risky speculative and political actions.',
    image: 'schemes', caption: 'A railroad’s Back room tab: available actions depend on its controller, condition and circumstances.',
    steps: [
      ['Find the schemes', 'Open a railroad report and select Back room if the tab is present. Controlled companies and rivals offer different actions. In Markets, expanded railroad trade controls also offer Schemes; The Street contains speculative opportunities.'],
      ['Read the consequences', 'Game actions such as watering stock, cooking books, secret rebates and injunctions can offer temporary advantages. The tiles and tooltips explain the cost, eligibility, notoriety and likely effects. They may harm a company even while helping you personally.'],
      ['Understand the risk', 'Notoriety can make future borrowing and charters harder and bring investigations, lawsuits or other consequences. A rival may benefit while your own company loses earnings or public support. A disabled action means its stated requirements are not met.'],
      ['Monitor the aftermath', 'The Gazette and the company Log report developments. Look for active schemes in Portfolio where relevant. Good operations and patient investing are alternatives to risky speculation; you can learn the game without using a single scheme.'],
    ], tip: 'Save a practice game first. Read the tooltip and consider its effect on your personal reputation, company treasury and control before choosing a scheme.',
  },
  {
    title: 'Your first monthly review', minutes: 3, goal: 'Develop a simple routine for managing a growing fortune.',
    image: 'desk', caption: 'The Baron’s Desk gives an overview of finances, companies, investments and pending actions.',
    steps: [
      ['Before advancing', 'On the Baron’s Desk (D), review cash in hand, upcoming spending and immediate actions. Customize tiles to keep the items that matter to you visible. Check company cash and your personal cash separately.'],
      ['After the month closes', 'Open the periodic report using Q or the Desk. Choose the reporting period or change whether it pops up automatically. Compare net worth, cash flow, investment income and your company results over completed periods.'],
      ['Investigate changes', 'Use the Statistician’s Office (S) to examine the underlying books and economic data. Read the Gazette (G) for events, market news and rival activity. Politics and Agents help you keep track of legislative matters and assignments.'],
      ['Plan the next month', 'Resolve pending decisions, make only investments you can fund, and keep a cash reserve. Check Private life for household expenses and society standing. Save a named game, then resume at a comfortable speed.'],
    ], tip: 'Repeat this routine for a few months before adding more companies or complicated financial arrangements.',
  },
];

export function Tutorial() {
  const [current, setCurrent] = useState<number | null>(null);
  const [fullSize, setFullSize] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const open = (index: number | null) => {
    setCurrent(index);
    setFullSize(false);
    requestAnimationFrame(() => heading.current?.focus());
  };
  const lesson = current === null ? null : LESSONS[current];
  const src = lesson && pictures['./tutorial-images/' + lesson.image + '.webp'];
  return (
    <section className="tutorial" aria-label="Beginner tutorial">
      <nav className="tutorial-top" aria-label="Tutorial navigation">
        <button className="secondary small" onClick={() => open(null)} disabled={!lesson}>All topics</button>
        {lesson && <span className="quiet small">Lesson {current! + 1} of {LESSONS.length} · {lesson.minutes} min read</span>}
      </nav>
      {!lesson ? <>
        <h3 ref={heading} tabIndex={-1}>A New Baron's Field Guide</h3>
        <p>Learn the essentials one topic at a time. Start at the beginning or choose a lesson for the part of the game you are exploring.</p>
        <div className="tutorial-list">
          {LESSONS.map((l, i) => <button key={l.title} className="choice-card tutorial-choice" onClick={() => open(i)}>
            <strong>{i + 1}. {l.title}</strong><span className="quiet small">{l.goal}</span><span className="small tutorial-time">{l.minutes} min ▸</span>
          </button>)}
        </div>
        <p className="quiet small">Screenshots show example games; companies, values and available controls vary by scenario, era and character.</p>
      </> : <>
        <h3 ref={heading} tabIndex={-1}>{lesson.title}</h3>
        <p>{lesson.goal}</p>
        {src && <figure className={'tutorial-picture' + (fullSize ? ' full-size' : '')}>
          <img src={src} alt={lesson.caption} />
          <figcaption className="quiet small">{lesson.caption}</figcaption>
          <button className="link small" aria-expanded={fullSize} onClick={() => setFullSize(!fullSize)}>{fullSize ? 'Fit screenshot' : 'View full-size screenshot'}</button>
        </figure>}
        <ol className="tutorial-steps">
          {lesson.steps.map(([title, body]) => <li key={title}><strong>{title}</strong><p>{body}</p></li>)}
        </ol>
        <aside className="tutorial-tip"><strong>Try this</strong><p>{lesson.tip}</p></aside>
        <nav className="tutorial-bottom" aria-label="Lesson navigation">
          <button className="secondary" onClick={() => open(current! - 1)} disabled={current === 0}>◂ Previous</button>
          <button className="primary" onClick={() => open(current === LESSONS.length - 1 ? null : current! + 1)}>{current === LESSONS.length - 1 ? 'Back to all topics' : 'Next lesson ▸'}</button>
        </nav>
      </>}
    </section>
  );
}

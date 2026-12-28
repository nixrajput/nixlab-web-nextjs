import { services, site, type Question } from "./content";

type Id = "mobile" | "web" | "backend" | "team" | "strategy";
type Item = { name: string; text: string };
type Part = "builds" | "gets" | "runs" | "proof" | "price" | "questions";

/** Public work of ours. With the id of a card in lib/content.ts, it shows the numbers of that card. */
type Proof = Item & { id?: string; drawn?: true; links: { label: string; url: string }[] };

export type ServicePage = {
  id: Id;
  path: string;
  name: string;
  /** The day of the last change of this text, for the sitemap. */
  updated: string;
  title: string;
  description: string;
  heading: string;
  intro: string;
  /** How the page is put together, so no two look the same. */
  look: {
    hero: "disc" | "window" | "dark" | "left" | "path";
    builds: "cards" | "rows";
    steps: "dishes" | "lines";
    order: Part[];
  };
  builds: { title: string; text: string; items: Item[] };
  refuses: { title: string; items: string[] };
  gets: { title: string; items: string[] };
  runs: { title: string; steps: Item[] };
  price: { title: string; paragraphs: string[] };
  proof: {
    title: string;
    text: string;
    items: Proof[];
    /** What the first version of the example has, and what it leaves out. */
    scope?: Record<"in" | "out", { title: string; items: string[] }>;
  };
  questions: { title: string; items: Question[] };
  ask: { title: string; text: string };
};

const github = "https://github.com/nixrajput";
const who = `${site.name} is a software company in ${site.place.city}, ${site.place.country}.`;

/** The home page has the same service, with the same name and address. */
function service(id: Id) {
  const { path, name } = services.find((item) => item.id === id)!;
  return { id, path, name };
}

export const servicePages: ServicePage[] = [
  {
    ...service("mobile"),
    updated: "2026-12-28",
    title: `Android and iPhone app development - ${site.name}`,
    description: `${site.name} builds one Flutter app for Android and iPhone, at a fixed price. You get the app in both stores and the source code.`,
    heading: "One app for Android and iPhone",
    intro: `${site.name} builds mobile apps for Android and iPhone from one Flutter codebase, so both get every feature on the same day. The client gets the app in both stores and the source code. ${who}`,
    look: {
      hero: "disc",
      builds: "cards",
      steps: "dishes",
      order: ["builds", "gets", "runs", "proof", "price", "questions"],
    },
    builds: {
      title: "What we build",
      text: "An app has to reach people with an Android phone and people with an iPhone. There are two ways to do that: write it twice, or write it once. We write it once.",
      items: [
        {
          name: "One codebase for both phones",
          text: "We use Flutter, a toolkit from Google. The same code becomes the Android app and the iPhone app. You have one set of code to look after, and a fault that we fix is fixed on both.",
        },
        {
          name: "The screens, and the steps between them",
          text: "We design how the app looks and what happens after each tap. You can judge the app before it exists, because you get a mock-up that you can tap through.",
        },
        {
          name: "The system behind the app",
          text: "An app often needs a place for sign-in, saved data or payments. We build that part too, so one company answers for both sides.",
        },
        {
          name: "The way into the stores",
          text: "Apple and Google check an app before people can download it. We prepare the app for both stores and put it live there.",
        },
      ],
    },
    refuses: {
      title: "What we do not do",
      items: [
        "We do not write the same app twice, once for each kind of phone.",
        "We do not write code before you have approved the design.",
        "We do not put your app in a store account of ours. The accounts are in your name.",
        "We do not sell you an app when something simpler does the job. If software is the wrong answer, we tell you in the first call.",
      ],
    },
    gets: {
      title: "What you get",
      items: [
        "The design that you approved",
        "The app in the App Store and on Google Play",
        "The complete source code",
        "The accounts and the documents, in your own name",
        "A working version to try every week while we build",
      ],
    },
    runs: {
      title: "How an app project runs",
      steps: [
        {
          name: "We talk",
          text: "You tell us who will use the app and what it has to do for them. We ask questions until the scope is clear. You leave with that scope and a price, in writing.",
        },
        {
          name: "You tap through a mock-up",
          text: "The mock-up looks like the app, but there is no code behind it. Show it to a few people who will use the app. A change is easy at this point.",
        },
        {
          name: "You try it every week",
          text: "Each week there is a working version. Try it on a phone, in the place where people will use it. What looks right at a desk can be hard to read in the sun.",
        },
        {
          name: "It goes into both stores",
          text: "We put the app live for Android and iPhone. Then we watch it, and we fix what real use brings up.",
        },
      ],
    },
    proof: {
      title: "App work that you can check",
      text: "Flutter apps are written in the language Dart, and so is everything here. The code is public, so you, or a developer you trust, can read it.",
      items: [
        {
          name: "flutter_carousel_widget",
          text: "A row of pictures or cards that moves with a finger, a keyboard or a screen reader. Other developers put it into their own Flutter apps.",
          drawn: true,
          links: [
            {
              label: "Read the code of flutter_carousel_widget",
              url: `${github}/flutter_carousel_widget`,
            },
          ],
          id: "flutter_carousel_widget",
        },
        {
          name: "get_time_ago",
          text: "Turns a date into words such as “5 minutes ago”, with the right plural in many languages.",
          links: [{ label: "Read the code of get_time_ago", url: `${github}/get_time_ago` }],
          id: "get_time_ago",
        },
        {
          name: "cloudinary",
          text: "Connects an app or a server to Cloudinary, a service that stores and delivers pictures and videos.",
          links: [{ label: "Read the code of cloudinary", url: `${github}/cloudinary-dart` }],
          id: "cloudinary",
        },
        {
          name: "Video calling app",
          text: "An earlier Android app of ours, made with an older version of Flutter. People sign in, set a profile picture and join a call. The video runs on the Agora SDK.",
          links: [
            {
              label: "Read the code of the video calling app",
              url: `${github}/video-calling-app-flutter`,
            },
          ],
          id: "video",
        },
      ],
    },
    price: {
      title: "What an app costs",
      paragraphs: [
        "An app has a fixed price. It depends on the scope and the size: how many screens there are, what the app has to remember, and what it has to connect to.",
        "You know the price before we start. You pay a part upfront and the rest at stages that we agree with you.",
        "There is no amount on this page, because without your scope it would be a guess. The first call is free and takes 30 minutes.",
      ],
    },
    questions: {
      title: "Questions about mobile apps",
      items: [
        {
          question: "Do I need two apps, one for Android and one for iPhone?",
          answer:
            "No. We write one app in Flutter, and it runs on both. People find it in the App Store or on Google Play, as they are used to.",
        },
        {
          question: "Can I see the app before you build it?",
          answer:
            "Yes. You tap through a mock-up before anyone writes code, and the build starts from the design that you approved.",
        },
        {
          question: "Does my app need a backend?",
          answer:
            "It does if people sign in, pay, or see the same data on two devices. An app that keeps everything on one phone may not need one. We tell you in the first call which of the two you have.",
        },
        {
          question: "Who owns the app?",
          answer: "You do. The code, the accounts and the documents are in your own name.",
        },
        {
          question: "What happens when the app is in the stores?",
          answer: "We watch it and fix what real use brings up.",
        },
      ],
    },
    ask: {
      title: "Tell us what your app should do",
      text: "Two or three sentences are enough to start. You can also pick a time for the free call.",
    },
  },
  {
    ...service("web"),
    updated: "2026-12-28",
    title: `Web app and website development - ${site.name}`,
    description: `${site.name} builds websites, online shops, dashboards and customer portals that work on a phone first. You can edit the site yourself.`,
    heading: "Websites, shops and web apps, phone first",
    intro: `${site.name} builds websites, online shops, dashboards and customer portals. They work on a phone first, and the client gets a way to edit the site without a developer. ${who}`,
    look: {
      hero: "window",
      builds: "rows",
      steps: "lines",
      order: ["builds", "proof", "runs", "gets", "questions", "price"],
    },
    builds: {
      title: "A website, a web app, or a bit of both",
      text: "A website tells people something. A web app lets them do something: order, sign in, look up a bill. Many projects are a bit of both.",
      items: [
        {
          name: "Websites",
          text: "Pages that say what you do, for whom, and how to reach you. They open fast, and you can change the words yourself.",
        },
        {
          name: "Online shops",
          text: "Products, a cart, customer accounts and a checkout. We have a public one, NixLab Shop, that you can walk through further down this page.",
        },
        {
          name: "Dashboards",
          text: "The numbers that now live in several places, on one page. You see what needs you today without asking around for it.",
        },
        {
          name: "Customer portals",
          text: "Your customers sign in and find their own orders, papers or messages. They do not have to call you for them.",
        },
      ],
    },
    refuses: {
      title: "What we leave out",
      items: [
        "We do not build a site that only we can change.",
        "We do not draw for a big screen and squeeze it onto a phone afterwards.",
        "We do not begin with code. First you approve a mock-up.",
        "We do not add software to a problem that does not need it. If a site is the wrong answer, we say so.",
      ],
    },
    gets: {
      title: "What is yours at the end",
      items: [
        "The design of the pages, as you approved it",
        "The live site or web app, tested",
        "A way to edit it yourself",
        "The source code, the accounts and the documents, all in your name",
      ],
    },
    runs: {
      title: "From the first call to the live site",
      steps: [
        {
          name: "What a visitor should be able to do",
          text: "That is our first question. The second one is what you want to change yourself later. Your answers decide the scope, and the scope decides the price. You get both in writing.",
        },
        {
          name: "You click through the pages",
          text: "Open the mock-up on your phone first, and then on a computer. Words, order and forms are easy to move now, so this is the time to be picky.",
        },
        {
          name: "Every week the site can do more",
          text: "You use the new version yourself each week. Put your own texts in early. Real texts are often longer than sample texts, and they show at once what does not fit.",
        },
        {
          name: "The site goes live",
          text: "We put it online and keep watching it. When real visitors find something that we did not, we fix it.",
        },
      ],
    },
    proof: {
      title: "Web projects that you can look into",
      text: "All three are our own and public. One is a shop, one is a site with an admin panel, and one is a full web app.",
      items: [
        {
          name: "NixLab Shop",
          text: "A shop with customer accounts, a cart, a checkout, ratings and reviews, made with React and Node.js. It is online, so you can walk through it like a customer.",
          drawn: true,
          links: [
            { label: "Open the live NixLab Shop", url: "https://nixlab-shop.vercel.app" },
            { label: "Read the code of NixLab Shop", url: `${github}/ecommerce-mern` },
          ],
          id: "shop",
        },
        {
          name: "Portfolio platform",
          text: "A personal site that its owner changes in an admin panel. Visitors can send in a testimonial, and it appears only after the owner has approved it. It uses Next.js and PostgreSQL.",
          drawn: true,
          links: [
            {
              label: "Read the code of the portfolio platform",
              url: `${github}/portfolio-nextjs`,
            },
          ],
          id: "portfolio",
        },
        {
          name: "LearnBook",
          text: "A study app for the browser. People read, highlight and make flashcards, and the app plans when to look at each card again. It is made with Next.js.",
          drawn: true,
          links: [{ label: "Read the code of LearnBook", url: `${github}/LearnBook` }],
          id: "study",
        },
      ],
    },
    price: {
      title: "What a website or web app costs",
      paragraphs: [
        "Each project has one fixed price, and it is agreed before the work begins. A site of a few pages is a small scope. A shop with accounts and payments is a bigger one, so it costs more.",
        "One part is due upfront. The rest follows at agreed stages, so you do not pay for everything on the first day.",
        "To find out what your site would cost, book the free call. It takes 30 minutes on Google Meet.",
      ],
    },
    questions: {
      title: "Questions about websites and web apps",
      items: [
        {
          question: "What is the difference between a website and a web app?",
          answer:
            "A website is there to be read, and a web app is there to be used. If visitors sign in and get something done, it is a web app.",
        },
        {
          question: "Can I change the texts and pictures myself?",
          answer: "Yes. Every site comes with a way to edit it yourself.",
        },
        {
          question: "Will it work on a phone?",
          answer:
            "Yes. We design for the small screen first, and then make good use of the space on bigger ones.",
        },
        {
          question: "What do you build websites with?",
          answer:
            "React and Next.js for what people see, Node.js and PostgreSQL for what is behind it. All four are open source, so another developer can take over your code.",
        },
        {
          question: "When do I see something for the first time?",
          answer:
            "At the mock-up, before there is any code. From then on, you get a working version every week.",
        },
      ],
    },
    ask: {
      title: "Tell us about your site",
      text: "Send a link to the site you have now, or describe the one you want. For the free call, just pick a time.",
    },
  },
  {
    ...service("backend"),
    updated: "2026-12-28",
    title: `Backend and API development - ${site.name}`,
    description: `${site.name} builds databases, sign-in, payments and links to the tools you use. You get a documented API, automatic tests and tested backups.`,
    heading: "The backend behind your app or website",
    intro: `${site.name} builds the backend of apps and websites: databases, sign-in, payments, and links to the tools a company already uses. The client gets a documented API, automatic tests, and backups that have been restored once to be sure. ${who}`,
    look: {
      hero: "dark",
      builds: "rows",
      steps: "dishes",
      order: ["builds", "runs", "gets", "proof", "questions", "price"],
    },
    builds: {
      title: "What does a backend do?",
      text: "When someone taps “Order”, something has to save the order, take the payment and tell the right people. That something is the backend. Nobody sees it, but everybody notices when it stops.",
      items: [
        {
          name: "It keeps your data",
          text: "We design a database around the way your company works, in PostgreSQL. The app, the website and the office all read from the same place, so they show the same thing.",
        },
        {
          name: "It knows who is asking",
          text: "People sign in, and each of them sees only what they are allowed to see.",
        },
        {
          name: "It takes payments",
          text: "We connect your app or shop to a payment service. The backend saves the order together with its payment.",
        },
        {
          name: "It talks to your other tools",
          text: "The tools you already use stay where they are. The backend passes data between them, so nobody has to type it twice.",
        },
        {
          name: "It has one front door",
          text: "Apps and websites reach the backend through an API, which is a fixed list of things they may ask for. We document that list, so another developer can use it without asking us.",
        },
      ],
    },
    refuses: {
      title: "What we do not accept",
      items: [
        "A backup that nobody has ever restored. We restore one to be sure.",
        "An API without documents. If it is not written down, it is not finished.",
        "Your system in an account that belongs to us. The accounts are in your name.",
        "A new tool in place of one that works for you. We connect to the one you have.",
      ],
    },
    gets: {
      title: "What we hand over",
      items: [
        "A documented API",
        "Automatic tests, which run again after every change",
        "Backups, with one of them restored as a test",
        "The source code, the accounts and the documents, in your own name",
      ],
    },
    runs: {
      title: "How a backend project runs",
      steps: [
        {
          name: "We follow one real case",
          text: "Take an order or a booking. We follow it from the first tap to the last email. That shows what to save, who may see it and which tools take part. You get a written scope and a price.",
        },
        {
          name: "You approve a plan",
          text: "A backend has few screens to look at. So the design shows, in plain words and drawings, what is stored and where it goes. Nobody writes code before you agree.",
        },
        {
          name: "It grows every week",
          text: "Each week there is a working version to try, and you can still change your mind while it is cheap. The automatic tests grow with the code.",
        },
        {
          name: "It goes live, with a safety net",
          text: "We restore a backup to see that it works. We put the system live, watch it, and fix what real use brings up.",
        },
      ],
    },
    proof: {
      title: "Our own tools for this kind of work",
      text: "We build tools for databases and servers, and we publish them. They are made for developers, but each one solves a problem that a company has too.",
      items: [
        {
          name: "siphon",
          text: "Backs up, restores and copies PostgreSQL, MySQL and MariaDB databases. It writes down a checksum for each backup, which shows later if the file was damaged or changed. Written in Go.",
          drawn: true,
          links: [{ label: "Read the code of siphon", url: `${github}/siphon` }],
          id: "siphon",
        },
        {
          name: "ai-sdk-threads",
          text: "Keeps the chats of an AI app in the app's own database. A user can change a question without losing the first answer.",
          drawn: true,
          links: [{ label: "Read the code of ai-sdk-threads", url: `${github}/ai-sdk-threads` }],
          id: "ai-sdk-threads",
        },
        {
          name: "mcp-vitest",
          text: "Tests the servers that AI assistants get their tools from. A developer sees a fault on their own computer, before an assistant runs into it.",
          drawn: true,
          links: [{ label: "Read the code of mcp-vitest", url: `${github}/mcp-vitest` }],
          id: "mcp-vitest",
        },
      ],
    },
    price: {
      title: "How the price of a backend comes about",
      paragraphs: [
        "The price is fixed, and you have it before the start. The scope decides it: how many kinds of data there are, who may do what, and how many other tools take part.",
        "You pay in parts. The first one is upfront, and the others are due at stages that we agree on together.",
        "If you do not know yet what you need, that is a good reason for the first call. It is free and takes 30 minutes.",
      ],
    },
    questions: {
      title: "Questions about backends",
      items: [
        {
          question: "Do I need a backend?",
          answer:
            "You need one if people sign in, pay, or share data with you or with each other. A website that people only read can do without.",
        },
        {
          question: "Can it work with the tools we already use?",
          answer:
            "Yes, links to your present tools are part of this work. How far a link can go depends on what the other tool allows. Name your tools in the first call, so that we can talk about each one.",
        },
        {
          question: "How do I know that the backups work?",
          answer:
            "We restore one to be sure. Until somebody has done that, a backup is only a hope.",
        },
        {
          question: "Can another developer take over later?",
          answer:
            "Yes. The API is documented, the tests come with the code, and everything is in your own name.",
        },
        {
          question: "Which technology do you use for backends?",
          answer:
            "PostgreSQL for the data, and Node.js, Go or Rust for the programs. We choose the one that suits the job.",
        },
      ],
    },
    ask: {
      title: "Tell us what should happen behind the screen",
      text: "Describe one case from start to end, such as an order. That is a good basis for a first answer, or for the free call.",
    },
  },
  {
    ...service("team"),
    updated: "2026-12-28",
    title: `Dedicated software team - ${site.name}`,
    description: `A software team from ${site.name} that works only on your product, in your tools. Weekly demo, one contact person and a monthly rate.`,
    heading: "A software team for your product alone",
    intro: `${site.name} offers dedicated software teams: people who work only on one client's product, in the client's tools and at the client's pace. The team is fixed, shows its work every week and has one contact person. ${who}`,
    look: {
      hero: "left",
      builds: "cards",
      steps: "lines",
      order: ["builds", "runs", "proof", "gets", "price", "questions"],
    },
    builds: {
      title: "When does a dedicated team fit?",
      text: "A project has an end. A product does not: it keeps growing, and next month's work depends on what you learn this month. A dedicated team is made for the second case.",
      items: [
        {
          name: "Your product keeps changing",
          text: "You cannot write down the full scope today, because your customers will change it. The team takes the next important thing, week after week.",
        },
        {
          name: "You want people who know it",
          text: "A fixed team gets to know your product. You do not have to explain it again and again.",
        },
        {
          name: "You have your own way of working",
          text: "The team works in your tools and at your pace. You do not have to learn ours.",
        },
        {
          name: "You need more than one skill",
          text: "Mobile apps, web apps and backends are all things we build. So the app, and the system behind it, can come from one team.",
        },
      ],
    },
    refuses: {
      title: "What you can rule out",
      items: [
        "You do not have to ask around. Your contact person answers for the team.",
        "We do not suggest a team when a project is enough. If you know exactly what you need, a fixed price is the simpler choice.",
      ],
    },
    gets: {
      title: "What you can count on",
      items: [
        "The team is fixed. It works only on your product.",
        "A demo every week",
        "One contact person",
        "One monthly rate",
        "The code, the accounts and the documents, in your own name",
      ],
    },
    runs: {
      title: "What working together looks like",
      steps: [
        {
          name: "Before the start",
          text: "We talk about your product, the skills it needs and the tools you use. If one project would do, we say so. You get the scope and the monthly rate in writing.",
        },
        {
          name: "Getting to know your product",
          text: "The team joins your tools and learns how your company works. Expect many questions in this phase. Each one saves a wrong turn later.",
        },
        {
          name: "Every week",
          text: "The team shows what it has finished. You see it working, not on a slide. Then you decide what comes next.",
        },
        {
          name: "On the days in between",
          text: "The work is in your own tools, so you can look at it at any time. For everything else there is one person to ask.",
        },
      ],
    },
    proof: {
      title: "How we work when everybody can watch",
      text: "The work of a dedicated team is private. So we show you how we work on our own open-source projects, where the code, the tests and the issues are public.",
      items: [
        {
          name: "Tests run by themselves",
          text: "A computer tests our changes. This list holds every run, also the ones that failed.",
          links: [
            {
              label: "See the test runs of mcp-vitest",
              url: `${github}/mcp-vitest/actions`,
            },
          ],
        },
        {
          name: "You can read our changes",
          text: "Most arrive as a pull request. That is a page with a description, the exact lines and the results of the checks.",
          links: [
            {
              label: "Read the changes of siphon",
              url: `${github}/siphon/pulls?q=is:pr+is:merged`,
            },
          ],
        },
        {
          name: "Problems are out in the open",
          text: "Anyone can report a fault or ask for something. Anyone can see what we answered, and what came of it.",
          links: [
            {
              label: "Read the issues of flutter_carousel_widget",
              url: `${github}/flutter_carousel_widget/issues?q=is:issue`,
            },
          ],
        },
      ],
    },
    price: {
      title: "How you pay for a team",
      paragraphs: [
        "You pay for a dedicated team by the month. The rate depends on the size of the team and on the scope of the work.",
        "That is different from a project, which has one fixed price for one fixed scope. With a team, the next step stays open, and you choose it when you get there.",
        "The first call is free. In 30 minutes we can find out if a team or a project suits you better.",
      ],
    },
    questions: {
      title: "Questions about a dedicated team",
      items: [
        {
          question: "What is a dedicated software team?",
          answer:
            "It is a group of people who build software for one client only. They work in your tools, like colleagues, but they come from us.",
        },
        {
          question: "What is the difference between a team and a project?",
          answer:
            "A project has a fixed scope and a fixed price. A team has a monthly rate, and you decide as you go what it builds.",
        },
        {
          question: "How do I follow the progress?",
          answer:
            "There is a demo every week, and the work is in your own tools, where you can see it.",
        },
        {
          question: "Who do I talk to?",
          answer:
            "You have one contact person for the whole team. You also work directly with the people who design and write your software.",
        },
        {
          question: "Who owns what the team makes?",
          answer: "You do. The code, the accounts and the documents are in your own name.",
        },
      ],
    },
    ask: {
      title: "Tell us about your product",
      text: "What does it do today, and what should it do next? Write to us, or talk to us in the free call.",
    },
  },
  {
    ...service("strategy"),
    updated: "2026-12-28",
    title: `Product strategy and software scope - ${site.name}`,
    description: `${site.name} finds the first version of your idea that is worth building. You get a written scope, a clickable mock-up and an estimate.`,
    heading: "What should you build first?",
    intro: `Start with the smallest version that is worth building. ${site.name} finds it together with the client, who gets a written scope, a clickable mock-up and an estimate. The client can buy this service on its own. ${who}`,
    look: {
      hero: "path",
      builds: "rows",
      steps: "lines",
      order: ["gets", "builds", "proof", "runs", "price", "questions"],
    },
    builds: {
      title: "What we work out with you",
      text: "If you know what you want to build, you do not need this service. The normal start of a project is enough. This one is for the time before that, when it is still open what comes first, for whom, or whether to build at all.",
      items: [
        {
          name: "Who it is for",
          text: "We ask who will use the product, and what they do today without it. If two groups want different things, we talk about which group comes first.",
        },
        {
          name: "The one job",
          text: "A good first version does one job from start to end. We look for that job until you can say it in one sentence.",
        },
        {
          name: "What can wait",
          text: "Each wish gets a place: in the first version, later, or not at all. We write down what stays out too, so it surprises nobody afterwards.",
        },
        {
          name: "What it takes",
          text: "The first version may need an app, a website, a backend, or only a link to a tool that you have already. The estimate rests on that.",
        },
      ],
    },
    refuses: {
      title: "What this service is not",
      items: [
        "A first step that ties you to us. You do not have to build the product with us afterwards.",
        "A sales talk for software. When software is not the answer, you hear that from us.",
        "A list of everything that your product could do one day.",
      ],
    },
    gets: {
      title: "What you have in your hands afterwards",
      items: [
        "A written scope, with what the first version does and what it leaves out",
        "A clickable mock-up that you can show to other people",
        "An estimate for the first version",
        "A plain no, if software is the wrong answer",
      ],
    },
    runs: {
      title: "From the idea to a scope",
      steps: [
        {
          name: "A free call",
          text: "You tell us about the idea and the budget. In 30 minutes we can talk about what you need from us, and what you do not need.",
        },
        {
          name: "Working meetings",
          text: "We work on the idea together, usually for 2 to 6 hours at a time, online or on-site. One round can be enough. A bigger scope can take several.",
        },
        {
          name: "A mock-up to click through",
          text: "The first version gets a face. You click from screen to screen and see what is missing, and also what nobody needs.",
        },
        {
          name: "The scope and the estimate",
          text: "You get both, and the next step is yours. Build it with us, build it with somebody else, or leave it.",
        },
      ],
    },
    proof: {
      title: "What a small first version looks like",
      text: "This example is a product of our own, not the work of a client. So you can check all of it: the program, the code, and the list of what is not in it.",
      items: [
        {
          name: "keepwake",
          text: "It keeps a computer awake while you are away, so a long task can finish. The first version, 0.1.0, came out in December 2026 for macOS, Linux and Windows. It has one job, and its README names what it does not do.",
          id: "keepwake",
          drawn: true,
          links: [
            {
              label: "Read what keepwake leaves out",
              url: `${github}/keepwake#is-this-for-you`,
            },
            { label: "Open keepwake on crates.io", url: "https://crates.io/crates/keepwake" },
          ],
        },
      ],
      scope: {
        in: {
          title: "In the first version",
          items: [
            "Stay awake for a set time, until a time of day, or until a program ends",
            "Start and stop from the command line or from a small menu",
            "Every session comes to an end",
          ],
        },
        out: {
          title: "Left out",
          items: [
            "A mode without an end, because a forgotten session drains the battery",
            "Pretended movements of the mouse or the keyboard",
            "Sessions that start by a schedule",
          ],
        },
      },
    },
    price: {
      title: "What does this service cost?",
      paragraphs: [
        "Booked on its own, the service has its own price, which depends on what you need. Booked together with a project, it is an extra at a lower price. It comes on top of the project price and is not included in it.",
        "The scope of your idea decides how much time it takes, and whether one meeting is enough.",
        "For a meeting on-site outside Pune, you also pay the travel costs. Online, there are none.",
      ],
    },
    questions: {
      title: "Questions before the first meeting",
      items: [
        {
          question: "Can I buy this without building the product with you?",
          answer:
            "Yes. The scope, the mock-up and the estimate are complete without a project after them.",
        },
        {
          question: "Is strategy included in the price of a project?",
          answer:
            "No. It is an extra. If you book it together with a project, it costs less than on its own.",
        },
        {
          question: "How long does it take?",
          answer:
            "A working meeting usually takes 2 to 6 hours. There can be one round or several, and that depends on the scope.",
        },
        {
          question: "Do we have to meet in person?",
          answer:
            "No. We can meet online. If you prefer to sit at one table, we can also meet on-site.",
        },
        {
          question: "What should I bring?",
          answer:
            "The idea, the budget you have in mind, and the problem that started it. You do not need a finished plan. Finding one is the work.",
        },
        {
          question: "What if my idea should not become software?",
          answer: "Then we tell you. It costs less to hear that now than after the first release.",
        },
      ],
    },
    ask: {
      title: "Tell us about your idea",
      text: "Who has the problem, and what would help them? A few sentences will do, or book the free call and tell us there.",
    },
  },
];

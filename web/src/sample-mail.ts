// Invented mail for the landing demo and the workspace. Nothing here is real.
export type Mail = {
  id: string;
  account: string;
  // The other person: the sender, or the recipient of mail you sent.
  from: string;
  address: string;
  subject: string;
  time: string;
  body: string;
  alias?: string;
  trackers?: number;
  unread?: boolean;
  starred?: boolean;
  archived?: boolean;
  sent?: boolean;
  replies?: string[];
  // An unfinished reply, kept while you read something else.
  draft?: string;
};

export const accounts = [
  { address: "hello@juniper.example", kind: "Your domain", ink: "cobalt" },
  { address: "orders@fernpress.example", kind: "Your domain", ink: "fern" },
  { address: "maya@post.example", kind: "Connected account", ink: "madder" },
];

export const messages: Mail[] = [
  {
    id: "proofs",
    account: accounts[1].address,
    from: "Tomas Reyes",
    address: "tomas@reyesprint.example",
    subject: "Proofs for the spring catalogue",
    time: "09:42",
    body: "The second round is back from the printer. Page 14 still runs a little warm, but the rest looks right to me. Can you sign off by Thursday?",
  },
  {
    id: "lunch",
    account: accounts[2].address,
    from: "Priya Nair",
    address: "priya@nair.example",
    subject: "Lunch on Friday?",
    time: "09:10",
    body: "The place by the canal is open again. I can book for half past twelve if that still suits you.",
  },
  {
    id: "parcel",
    account: accounts[0].address,
    alias: "shop@juniper.example",
    trackers: 2,
    from: "Harbour Supply",
    address: "dispatch@harboursupply.example",
    subject: "Your parcel leaves today",
    time: "08:26",
    body: "Order 2208 is packed and leaves our warehouse this afternoon. Expect it on Wednesday between ten and two.",
  },
  {
    id: "invoice",
    account: accounts[1].address,
    from: "Oakline Paper",
    address: "accounts@oakline.example",
    subject: "Invoice 1184 for recycled stock",
    time: "Mon",
    body: "Thanks for the order. The invoice is due on the 28th. Reply to this message if the delivery address has changed.",
  },
  {
    id: "reading",
    account: accounts[0].address,
    alias: "news@juniper.example",
    trackers: 1,
    from: "The Slow Letter",
    address: "post@slowletter.example",
    subject: "Sunday reading list",
    time: "Sun",
    body: "Three long reads this week: a lighthouse keeper's diary, the history of the postcode, and a good argument for writing shorter emails.",
  },
  {
    id: "photos",
    account: accounts[2].address,
    from: "Jonas Weber",
    address: "jonas@weber.example",
    subject: "Photos from the coast",
    time: "Sat",
    body: "Finally sorted through them. The one of you chasing the map is my favourite.",
  },
];

export const workspaceMail: Mail[] = [
  {
    id: "stockist",
    account: accounts[1].address,
    from: "Ines Duarte",
    address: "ines@cornershelf.example",
    subject: "Stocking your notebooks in Porto",
    time: "10:05",
    unread: true,
    body: "I run a small stationery shop near the river, and two customers have asked for your dotted notebooks this month.\n\nCould you send me your trade prices and the smallest order you take? I would start with the A5 in green and grey.\n\nIf it helps, I can pay on delivery.",
  },
  ...messages.map((mail) => ({
    ...mail,
    unread: mail.id === "proofs" || mail.id === "parcel",
    starred: mail.id === "lunch",
  })),
  {
    id: "renewal",
    account: accounts[0].address,
    from: "Pinecone Domains",
    address: "billing@pinecone.example",
    subject: "juniper.example renews next month",
    time: "Fri",
    body: "Your domain renews on the 30th. The card on file is still valid, so there is nothing to do.\n\nTurn off automatic renewal in your registrar account if you would rather let it go.",
  },
  {
    id: "choir",
    account: accounts[2].address,
    from: "Elin Berg",
    address: "elin@harbourchoir.example",
    subject: "New rehearsal room from the 12th",
    time: "Thu",
    archived: true,
    body: "We are moving to the old customs house. Same time, better heating. Use the side door on Tar Street.",
  },
  {
    id: "sent-printer",
    account: accounts[1].address,
    from: "Tomas Reyes",
    address: "tomas@reyesprint.example",
    subject: "Paper for the cover",
    time: "Tue",
    sent: true,
    body: "Let's go with the uncoated 300 gsm. It takes the blue better.",
  },
];

export const aliases = [
  { address: "shop@juniper.example", use: "Online orders", on: true },
  { address: "news@juniper.example", use: "Newsletters", on: true },
  { address: "forum@juniper.example", use: "Woodwork forum", on: false },
];
export type Alias = (typeof aliases)[number];

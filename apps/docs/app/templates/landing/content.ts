// Every word, price and picture on the page. Change this file to make the page your own.

export const house = {
  name: "Ashgrove",
  place: "Trotternish, Isle of Skye",
  email: "stay@example.com",
};

export const links = [
  { id: "rooms", label: "Rooms", href: "#rooms" },
  { id: "notes", label: "Guest book", href: "#notes" },
  { id: "questions", label: "Questions", href: "#questions" },
];

export const hero = {
  title: "Three rooms under the Quiraing.",
  text: "A small guest house on the north end of Skye, with a stove, a long table and breakfast when you want it.",
  action: "Check your dates",
  photo: { src: "/samples/p1018-wide.jpg", alt: "A narrow road winding below green cliffs in low cloud" },
};

export const welcome = {
  title: "Come for the walking. Stay in for the weather.",
  text: [
    "We have three rooms, so there are never more than six of you at breakfast. The bread is baked here, the eggs come from up the road and the kippers from Mallaig.",
    "Boots dry overnight by the stove. We will lend you a flask and a map with our own notes on it, and tell you which paths are too wet to bother with.",
  ],
};

export const rooms = [
  {
    id: "loft",
    name: "The Loft",
    price: 145,
    sleeps: "Two, in a king bed",
    text: "Up its own stair under the roof. The window looks west over the water, and the evenings are long.",
    photo: { src: "/samples/p10.jpg", alt: "Dark pines above a blue sea and far hills" },
    view: "Its view: the pines and the Minch",
  },
  {
    id: "shore",
    name: "Shore Room",
    price: 120,
    sleeps: "Two, in a double or twin beds",
    text: "On the ground floor facing the sea. You can hear it with the window open, which most people do.",
    photo: { src: "/samples/p1050.jpg", alt: "Sea stacks and pale cliffs in dark green water" },
    view: "Its view: the stacks below the headland",
  },
  {
    id: "burn",
    name: "Burn Room",
    price: 95,
    sleeps: "One, or two who like each other",
    text: "Small, warm and quiet, at the back of the house beside the burn. A good desk and a deep bath next door.",
    photo: { src: "/samples/p15.jpg", alt: "A thin waterfall dropping into a rocky, mossy gully" },
    view: "Ten minutes up the path: the falls",
  },
];

export const booking = {
  title: "When would you like to come?",
  text: "Choose your room and nights. We answer every request ourselves, usually the same evening.",
  minNights: 2,
  action: "Request these nights",
};

export const notes = {
  title: "From the guest book",
  items: [
    { words: "The porridge alone was worth the drive from Inverness.", by: "Morag, in April" },
    { words: "We planned one walk a day and managed one walk in four. No regrets.", by: "Tom and Ines, in June" },
    { words: "Someone had put a hot bottle in the bed before we got back.", by: "Priya, in October" },
    { words: "Rain for three days. I finished two books by the stove.", by: "Callum, in November" },
    { words: "The map with the pencil notes found us an empty beach.", by: "The Lindqvists, in August" },
  ],
};

export const questions = {
  title: "Before you ask",
  items: [
    {
      id: "arrive",
      title: "When can we arrive and leave?",
      content: "Arrive from four in the afternoon. Leave by half past ten. Bags can stay in the porch all day.",
    },
    {
      id: "car",
      title: "Do we need a car?",
      content:
        "It makes things much easier. The bus from Portree stops at the road end a few times a day, but not on Sundays in winter.",
    },
    {
      id: "dogs",
      title: "Can we bring a dog?",
      content: "Yes, in the Shore Room, at no charge. There is a towel by the door with their name on it, nearly.",
    },
    {
      id: "supper",
      title: "Is there supper?",
      content: "On Fridays and Saturdays, one dish at the long table. Other nights we will book you a table nearby.",
    },
    {
      id: "cancel",
      title: "What if we have to cancel?",
      content:
        "Tell us a fortnight ahead and you pay nothing. After that we keep the first night, unless we fill the room.",
    },
  ],
};

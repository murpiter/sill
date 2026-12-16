export interface ProgramDay {
  practice: { title: string; text: string };
  thing: { title: string; text: string };
}

const p = (title: string, text: string) => ({ title, text });

/** Thirty days: a two-minute practice and one small thing to do instead of the feed. */
export const PROGRAM: readonly ProgramDay[] = [
  { practice: p("Name the pull", "When you reach for the feed, quietly say what it feels like: bored, tired, restless."), thing: p("Warm apple", "Bake an apple with cinnamon and eat it by the window.") },
  { practice: p("Ten slow breaths", "Before opening any app, breathe out longer than you breathe in, ten times."), thing: p("One page", "Read a single page of a book you meant to finish.") },
  { practice: p("Where in the body", "Notice where the pull sits: hands, chest, jaw. Just notice."), thing: p("Window watching", "Stand at a window for three minutes and count what moves.") },
  { practice: p("Ride one wave", "Next time it pulls, wait a minute and watch it rise and fall."), thing: p("Tea, slowly", "Make tea and drink the whole cup without your phone in reach.") },
  { practice: p("Phone in another room", "Leave the phone out of reach for the first half hour of the day."), thing: p("A short walk", "Walk around the block and look up at least once.") },
  { practice: p("Before and after", "Note how you feel before scrolling and ten minutes after."), thing: p("Draw a leaf", "Find a leaf and draw it, badly, with whatever pen you have.") },
  { practice: p("The first five minutes", "When you wake, give the first five minutes to something that is not a screen."), thing: p("Write three lines", "Write three lines about today, by hand.") },
  { practice: p("Ten-minute delay", "When you want the feed, set a ten-minute timer and decide then."), thing: p("Tidy one shelf", "Clear one small surface and leave it empty for a day.") },
  { practice: p("Grey screen", "Turn the screen to greyscale for an evening and see how it feels."), thing: p("Cook one thing", "Cook something simple from scratch, start to end.") },
  { practice: p("Notice the trigger", "When the pull comes, note what just happened: a message, a pause, a task."), thing: p("Stretch", "Stretch slowly for five minutes, as if no one is watching.") },
  { practice: p("Hands busy", "Keep something in your hands while you wait: a pen, a stone, a cup."), thing: p("Message a friend", "Write to one person you miss, a real sentence, not a reaction.") },
  { practice: p("One app at a time", "Close everything you are not using right now."), thing: p("Listen to one song", "Listen to a whole song with your eyes closed.") },
  { practice: p("Five senses", "Name five things you see, four you hear, three you can touch."), thing: p("Water a plant", "Look after a plant, or buy a small one.") },
  { practice: p("Boredom on purpose", "Sit with nothing to do for two minutes. Let it be dull."), thing: p("Fold a paper crane", "Or any paper shape. It does not need to be good.") },
  { practice: p("Halfway look back", "Think back over these two weeks. What pulled you most?"), thing: p("Bake something", "Bake anything small and share some of it.") },
  { practice: p("Kind to the urge", "When it pulls, say: of course you want this, you are tired."), thing: p("Clean the window", "Clean one window and look through it afterwards.") },
  { practice: p("No phone at the table", "Eat one meal today with the phone in another room."), thing: p("Learn one word", "Learn one word in a language you like the sound of.") },
  { practice: p("End of feed", "Choose where you stop before you start: one video, five posts."), thing: p("Sky at dusk", "Watch the light change for ten minutes at the end of the day.") },
  { practice: p("Swap the first tap", "Move the feed off your home screen and put a book app there."), thing: p("Write a postcard", "Write a postcard, even if you never send it.") },
  { practice: p("Slow scroll", "If you do open the feed, scroll at half speed and notice how it feels."), thing: p("Sort old photos", "Choose three old photos you love and look at them properly.") },
  { practice: p("Evening wind-down", "Put the phone to charge outside the bedroom tonight."), thing: p("Hot bath or shower", "Take your time in warm water, nothing to listen to.") },
  { practice: p("What did I want?", "After scrolling, ask what you were hoping to find."), thing: p("Draw your window", "Draw what you see from your window in ten lines.") },
  { practice: p("Wait for the second wave", "Ride one wave, then notice the next one is smaller."), thing: p("Plan a walk", "Pick a place you have never walked to and go.") },
  { practice: p("Notifications off", "Turn off notifications for one app that pulls you most."), thing: p("Make a playlist", "Five songs for a slow morning.") },
  { practice: p("A screen-free hour", "Pick one hour today with no screens at all."), thing: p("Mend something", "Sew a button, glue a cup, fix a small broken thing.") },
  { practice: p("Thank the urge", "It was trying to help you rest. Find a better rest."), thing: p("Nap or lie down", "Lie down for fifteen minutes without your phone.") },
  { practice: p("Look back at the week", "Which small things felt good? Do one again."), thing: p("Cook for someone", "Make something simple for someone else.") },
  { practice: p("Your own rule", "Write one rule for yourself about the feed, kind and clear."), thing: p("Visit a library", "Or a bookshop. Stay long enough to read a few pages.") },
  { practice: p("Stillness", "Two minutes of sitting still, eyes open, breathing slowly."), thing: p("Write a letter to yourself", "To read in a month. What do you want to remember?") },
  { practice: p("Keep what helped", "Choose the three practices you will keep."), thing: p("Celebrate quietly", "Do the small thing you liked most, once more.") },
];

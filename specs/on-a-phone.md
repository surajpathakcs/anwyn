# On a phone

About fifteen minutes with an iPhone. These are only the things a computer here can't tell: the rest was tried in Chrome pretending to be a phone, and in Firefox. Safari itself has never been tried. The most important come first, so stop whenever you like.

## Opening the site on the phone

The phone and the computer need the same Wi-Fi.

1. On the computer, open PowerShell and type `ipconfig`. Under "Wireless LAN adapter Wi-Fi", find **IPv4 Address**. It looks like `192.168.102.15`.
2. If the site isn't running, open PowerShell in the project's `apps/docs` folder and type `npm run dev`.
3. On the phone, in Safari, go to `http://192.168.102.15:3000`. The first visit to each page takes a few seconds.

If it doesn't load: a guest Wi-Fi often keeps devices apart, so use the main one. If Windows asks about Node.js, allow it.

Before you start, open `/select` and press the room. If a list opens, all is well. If nothing happens, stop the site with Ctrl C and start it again: it learns the computer's address as it starts.

## With your fingers, ten minutes

- [ ] **1. Writing.** Open `/editor`. Type two sentences with a mistake in them, and let the phone correct it. Press the list button and type three lines. Copy something from another app and paste it.
      _You should see:_ every letter once, the caret where you type, and the list staying a list. The buttons over the text still work, and the keyboard stays up when you press them.

- [ ] **2. A list and the keyboard.** Open `/combobox`. Press the first field, then type two letters.
      _You should see:_ the whole list between the field and the keyboard, or above the field. No row is hidden behind the keyboard, and the page doesn't zoom in.

- [ ] **3. Searching the site.** Open `/command-menu`, press "Search Anwyn" and type "da". Then clear it and scroll the list to its end.
      _You should see:_ the keyboard come up by itself, and the last row clear of it.

- [ ] **4. A dialog.** Open `/dialog` and press "Stay here". Try to scroll the page behind it, then close it. Press "Ask the keeper" and write something in the box. Then pull the sheet down by its top.
      _You should see:_ the page behind stay still. "Send" can be reached while the keyboard is up. The sheet follows your finger and closes. The page is where you left it.

- [ ] **5. Slide to pay.** Open `/sections/checkout` and slide the button across. Let go halfway once first.
      _You should see:_ halfway, it goes back. All the way, it pays. The page doesn't scroll meanwhile.

- [ ] **6. Carrying a card.** Open `/board`. Hold a card for a moment, then carry it to another column.
      _You should see:_ the card lift, with no text selected and no Copy bubble. A quick swipe scrolls instead.

- [ ] **7. The globe.** Open `/globe`. Turn it sideways, then put your finger on it and swipe up.
      _You should see:_ it turns, and the page scrolls past it. It moves smoothly.

- [ ] **8. A number.** Open `/fields` and press the number under "A deposit". Clear it and type 80.
      _You should see:_ number keys, not letters. The page doesn't zoom in. When you press elsewhere it says £80.

- [ ] **9. A film.** Open `/video`, play one, and press the full screen button. Then close it.
      _You should see:_ it fills the screen only when asked, and the page is where you left it afterwards.

- [ ] **10. The code.** Open `/qr` on the computer. Point the phone's camera at the first code.
      _You should see:_ the link offered at once.

## With VoiceOver, five minutes

VoiceOver reads the screen aloud, for people who can't see it.

**Turn it on:** Settings, Accessibility, VoiceOver. Or say "Hey Siri, turn on VoiceOver", and "turn off VoiceOver" when you're done.

**Fingers work differently while it's on:**

- Swipe right with one finger: the next thing. Swipe left: the one before.
- Tap twice anywhere: press what was last read out.
- Swipe up or down with one finger: change a slider.
- Swipe up or down with three fingers: scroll.
- Draw a Z quickly with two fingers: go back, or close.

- [ ] **11. In and out of a dialog.** Open `/dialog`. Swipe to "Stay here" and tap twice. Swipe through the dialog, then close it.
      _You should hear:_ its title as it opens, and nothing from the page behind. Closed, you're back on the button that opened it, not at the top of the page.

- [ ] **12. Choosing from a menu and a select.** Open `/menu`, open the first one and swipe through it. Do the same on `/select`.
      _You should hear:_ each choice by name, and which one is chosen. After choosing, you're back on the button.

- [ ] **13. A table on a phone.** Open `/data-table`. Swipe to the first box to tick and tap twice.
      _You should hear:_ "Select" with the guest's name, then "ticked" or "checked", and how many are selected. The row must not open.

- [ ] **14. Something that happens by itself.** Open `/toast` and press "Any news?".
      _You should hear:_ "The ferry is late" and the rest, without going to look for it.

- [ ] **15. A date.** Open `/date-picker`, open the calendar and choose a day.
      _You should hear:_ the whole date, such as "Friday 8 January 2027", and whether it's taken. A bare "8" is wrong.

## If something is wrong

Send three things, and don't try to explain it:

1. the number of the step,
2. a screen recording, or for VoiceOver the words you heard,
3. the iPhone's model and its iOS version, from Settings, General, About.

Two things still need a computer: pasting into the editor from real Word and Google Docs, and pasting into the data grid from real Excel.

---
name: finished-states
description: Finish a feature beyond its happy path, with designed moments for waiting, failing, being empty, undoing and coming back. Use when building or reviewing a form, dialog, list, dashboard, checkout, chat or any button that talks to a server, when a user says something feels half-baked, unfinished or like a demo, or before saying that a feature is done. Works with any UI library, and has the short way for Anwyn.
---

# Finished states

A demo shows the moment when everything works. A product is judged on the others. Go through these for **each action** in the feature, and each list or figure it shows.

## 1. List the moments first

Write this table for the feature before you write the code. A cell may say "can't happen", with the reason. It can't be empty.

| Moment                  | What the person sees | What they can do | Where the focus is |
| ----------------------- | -------------------- | ---------------- | ------------------ |
| Nothing there yet       |                      |                  |                    |
| Waiting                 |                      |                  |                    |
| It worked               |                      |                  |                    |
| What they gave is wrong |                      |                  |                    |
| It broke, or is offline |                      |                  |                    |
| They changed their mind |                      |                  |                    |

Only build what the feature needs. A setting that is saved at once needs no success page.

## 2. What good looks like

**Nothing there yet.** Say what will be here, and give the button that makes the first one. "No results" for a search is another moment: repeat what was searched for, and offer to clear it.

**Waiting.**

- Show it where the press was, straight away. The control keeps its size, so nothing round it moves.
- It can't be sent twice. Block the second press, but don't take the focus away: a `disabled` button drops it.
- For a page or a list, hold the space with its real shape. Under about 300ms show nothing: a flash is worse than a short wait.
- Say what is happening if it takes longer than a few seconds, and let them stop it if stopping means something.

**It worked.** Show the result itself: the new row in the list, the new name in the heading. Add a message only when the result is out of sight. Then put the focus where they would go next.

**What they gave is wrong.** Say it beside the field, in words that say what to do: "Add the part after @", not "Invalid email". Keep everything that was typed. Move the focus to the first wrong field. Check when they leave a field or send, not while they are still typing.

**It broke.** Three things, always:

1. what didn't happen, plainly: "Your card wasn't charged."
2. that what they made is still there, and it must be
3. a way to try again, in the same place

If you can't know whether it happened, as when a payment times out, say that, and check before offering to do it again.

**They changed their mind.** For what can be undone, do it at once and offer "Undo". For what can't, ask first, and name the thing and the consequence: "Revoke “Website”? Whatever uses it stops working straight away." The buttons say what they do: "Revoke" and "Keep it", not "Yes" and "No".

## 3. Showing it before the server agrees

Do this for small changes that nearly always work, such as a role, a like or an order. Then:

- keep what was there, and put back **only that change** if the server refuses, since others may have been made meanwhile
- say what was undone, near it
- let what the server says win when the two differ
- never do it for money, for deleting, or for anything people act on

## 4. When answers come late

- They typed on while the search ran: an old answer must not replace a newer one. Cancel it, or compare before you use it.
- They closed the dialog while it was saving: decide whether it goes on, and make sure that opening it again doesn't show the last one's message.
- They pressed twice, or two tabs are open: the server has to refuse the second, whatever the page does. Send a key with it that is made once per attempt.
- They signed out meanwhile: let them sign in again where they are, with what they typed still there.

## 5. The focus

Whenever something with the focus goes away (a dialog, a removed row, a button that becomes text) put the focus on something near that makes sense, or it falls to the top of the page. After removing a row, that is the next row or the list's heading.

Announce what changes away from the focus: `role="status"` for news, `role="alert"` for what went wrong. The element has to be there, empty, before its words come.

## 6. With Anwyn

The library already does most of section 2. Don't add spinners, `isLoading` or `disabled` beside it.

- `<Button onClick={() => save()}>`: return the promise, and it waits, ticks or fails by itself.
- `<Form onSubmit>`: return `{ field: "what's wrong" }`, or throw. Send it with `<FormButton>`.
- `toast.follow(promise, { busy, done, failed })` for what finishes out of sight.
- `await confirm({ … })` before what can't be undone. `Empty` and `Skeleton` for the first two moments.

## 7. Try each one before you say it's done

Make each moment happen; don't only read the code for it.

1. Slow the network down, and press twice.
2. Go offline, or make the server answer 500, then try again. Is everything typed still there?
3. Send what is wrong, and empty.
4. Take away the last row.
5. Close it while it's busy, and open it again.
6. Do all of it with the keyboard alone.

Report which of these you tried, and which you couldn't.

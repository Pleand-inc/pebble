# Design

## Context

pebble shows the answer of a server in the tooltip and in the chat, and knows two things that the person can do about a change: load the page again, and send words. Read before this design: the specs of the repository; of the team's notes on fields, those on Chrome extensions and on editing a page in place; of its notes on design, the levels code, architecture, screen, web, layout and content.

Seen on 2026-12-29 in a Chrome for Testing 152.0.7977.75 without a window, driven by Puppeteer 26.3.0, on a button in a closed shadow root of a popover:

- An `IntersectionObserver` with `trackVisibility` and `delay: 100` told `isVisible: true` when the button stood there. It told `false` when the page opened a popover over it that had `pointer-events: none` and let each click through, and `true` when that popover went.
- A page cannot make pebble transparent. An opacity, a filter and a scale of the root element of the page changed nothing, because an element in the top layer is not drawn inside it. An opacity, a filter, a clip, a mask, a blend and a scale that the page set on the element of pebble itself with `!important`, and an animation of its opacity, changed no computed style, because `look.css` sets each property of it with `!important` from inside its shadow root.
- It told `false` for the time of a view transition of the page, whose layer lay over pebble.
- It told `true` for a box of which a part was scrolled out of the tooltip.

Read in the source of Chromium on the branch `main`, and not run: a press by a screen reader makes `pointerdown`, `mousedown`, `pointerup`, `mouseup` and `click` at the middle of the element (`event_dispatcher.cc`, `simulated_event_util.cc`).

## Goals / Non-Goals

Goals:

- The person sees a change where it is, and decides with one press on the step that shows it to others.
- A server can take the press for exactly what it is.

Non-goals:

- Each thing that the proposal names under what this does not do.
- To keep a server from writing something false into the text of its own offer. The person chose the server.

## The parts

| Module | Where it runs | What it does |
| --- | --- | --- |
| `src/protocol.ts` | worker, page, chat | The shapes of `see` and of `offer`, and which values fit |
| `src/conversation.ts` | worker, chat | The record: a request can hold what it accepts, and an answer whether its offer was pressed |
| `src/requests.ts` | worker | Turns a press into one request, and decides whether it goes out |
| `src/how-it-stands.ts` | page, chat | The sentence and the act of each outcome, and what is offered at it |
| `src/offered.ts` | page, chat | The host with its button, and the box of an offer |
| `src/resting.ts` | page, chat | Whether the button stood still and was seen when the press began |
| `src/offered.css` | page, chat | The look of both |
| `src/sending.ts`, `src/tooltip.ts`, `src/events-of-the-page.ts` | page | The press in the tooltip |
| `src/shown-request.ts`, `src/chat.ts` | chat | The press in the chat |

## Decisions

### The address is opened in a new tab beside the page

- Reason: in the same tab the page would go, with the place where the person looks and with the tooltip. The person compares the copy with the page, and goes on writing about the page.
- It is the tab that `로그인` opens, at the same place, by the same code.
- Rejected: the same tab. The way back is a load of the page, after which pebble is off.
- Rejected: a frame inside the chat. Many sites refuse to be framed, and 360 pixels are not the width of a page.
- Cost: each press opens one more tab.

### The button stands beside the host, and not in the place of `새로고침`

- The host is shown because the address comes from a server and can lead to any site. The person reads where the button leads before the press.
- `새 탭에서 보기` and not a word about a change, because `said` and `failed` can carry an address too.
- The one button of the tooltip beside its field stays `보내기` after such a change: the next words are what the person most often does after the look at a copy.
- `새로고침` is not shown. A load of the page would not show the change, and a button for it would say that it does.

### pebble opens `https:` and `http:` alone, and says when it does not

- Any host is opened, also another one than that of the server and of the page. Reason: a preview stands where the shop stands, and pebble knows neither.
- `http:` is opened, because pages that pebble works on can be served so, and the tab says itself that it is not safe.
- `javascript:` and `data:` hold a page that nobody served, and could show one that looks like another. `file:`, `chrome:` and addresses of programs lead into the computer of the person. A path without a host does not say where it leads.
- 2,000 characters bound what a server can put into the record and into a tab. The length is that of the text of a part.
- The answer is shown in any case, and a sentence stands in the place of the button. Reason: the server made the change. A person who read that the answer could not be read would send the words again.
- Rejected: to leave the button out and say nothing. The text of the server may speak of it.

### An offer is a box of its own with the heading `서버의 제안`

- The heading, the text and the button stand in one box with a border, and the button has a dashed border and the ground of the box, which no button of pebble has.
- Reason: the label comes from a server and can be `로그인` or `보내기`. What tells it from a button of pebble has to stand around it, in the words of pebble.
- For a screen reader the name of the button begins with the heading, because a list of buttons reads each without its box.
- Rejected: to refuse labels that equal those of pebble. A letter that looks alike or a space would pass.
- It stands under everything else of the answer, because it is the last step.

### The bounds of an offer

- A label has at most 20 characters, because a button says an act in one or two words, and 20 Korean letters take two lines of the box in a window of 320 pixels.
- A text has at most 300 characters and no box that scrolls. Reason: the person has to be able to read all that the press does before they reach the button. In a box that scrolls the end of it could stay out of sight beside a button that is ready.
- An offer that is longer is not cut and not shown. Reason: what was cut away could be what the press does.
- A label with a line break or a character that is not seen is refused, because it can be read as another one than it is.

### The request of a press

- It holds the id of the offer in `accepts`, and neither words nor a part. Reason: words are what the person wrote. A server that takes words for the press would do it for any page or person that writes the same.
- It holds the conversation and the page of the answer that made the offer, and not the page that the tab shows. Reason: the offer is about that page, and pebble does not know the address after the person went to another site.
- It is a request like any other, with an id of its own. Reason: `working`, the questions, the ends and a sending that is repeated work without a rule of their own.
- Rejected: a path of its own for the press. The server would need each rule of a request a second time.
- Rejected: a field that tells the server which version pebble has. A server of the version before may refuse a request with a field that it does not know. An offer that is not seen is not pressed, so nothing is done that the person did not decide.

### A press counts when the button was ready before it began

- The button has to stand at one place of the window for half a second before the pointer or the key goes down, and nothing may cover the box of the offer in that time. The place is measured at each frame, and Chrome tells whether the box is covered. It is the whole box and not the button, because a page that covers the text alone could put another text there.
- This one rule keeps three presses away: one that was meant for what stood there before the answer came, one on a button that a page moved under the pointer by moving the part, and one on a button that a page covered with something else.
- Half a second: the time in which a press that was already meant for something else is made. pebble uses it for nothing else.
- pebble says so when it did not take a press. Reason: a button that does nothing looks broken. On a page that never stands still, the chat has the same button.
- Rejected: the button is shown as off for half a second. It would flicker at each answer and each scroll, and a screen reader would read it out.
- Rejected: a second question, such as "정말 반영할까요?". The offer is that question: its text says what will happen, and the press is the answer.
- Only `mousedown` and a key that goes down begin a press, and a press by a screen reader begins with the first. A click whose beginning pebble did not see is held to the same half a second at its end. The browser can make one, and a page whose listeners were there before those of pebble can keep the beginning from it, but the click is still one of the person.
- What a page makes itself is no press: the button stands in a closed shadow root that a page cannot reach, and an event that a page sends to the element of pebble does nothing in it.

### A key counts where it went down

- A key that was held in the field and reaches the button with the focus is not a press on the button. Enter that repeats was kept away before, for one button. The space bar presses when it is let go, so where it went down is what counts.
- After a press the focus goes to the field, because the button is gone. Enter that went down on a button and repeats is kept from the field, where it would write lines and take the answer away.

### One press, one request

- The worker makes the request under the lock of the tab, and marks the answer as pressed in the same step. The tooltip, the chat and a second press all come to that one place, and the second finds the mark.
- After the press in the tooltip the answer goes and the box takes its place, so the tooltip gets smaller, and the second press of a double click can fall on the page. It would pick the part that stands there. A press that belongs to one inside pebble is kept from the page now.
- The second press of a double click counts in no case, also when the first came too early to count. Reason: the two are one act of the hand.
- The mark stands at the answer and not at the id of the offer. Reason: a server may offer the same thing again in a later answer, and pebble does not know whether it is the same. That one offer is carried out once is a rule for the server.

### Only the button of the offer sends the offer

- When a press did not arrive, the box with its text and its button stands at the request of the press, and not `다시 보내기`. Reason: the person decides again on the same words, and there is one way by which `accepts` goes out.
- It sends the same request with the same id. Reason: the server may have got it although the answer was lost, and starts one work for one id.
- After a sign-in nothing goes out by itself. Reason: another person may have signed in, and the time that a sign-in takes can change what the person wants.
- pebble sends words again when Chrome ended its worker before the first answer. It does not do so with a press. It says that the server was not reached, which is what it knows, and the person presses.
- After an end nothing is offered again. A server that wants another try makes a new offer in the answer that ends the request.

### An offer knows its server

- The request of a press keeps the server that made the offer. When another one is connected, nothing goes out, and pebble says why.
- Reason: the id of an offer means nothing at another server, or something else.
- Connecting the first one again makes the press possible again.

### The offer stays with its answer

- In the tooltip it goes when the words change, when the tooltip asks for words, when another part is picked and with Escape, as the sentence and the text do. The chat keeps it for as long as the conversation stands.
- After `새 대화` the tooltip can still show an offer. Its press goes out in the conversation of its answer. Reason: the person reads the offer and presses it, and the server decides. The record keeps an answer whose offer was not pressed for that, and the chat does not show it.
- When the offer was pressed in the chat, the tooltip learns it at its own press and says `채팅에서 이미 눌렀어요`. Reason: the tooltip does not listen after an end, and the worker is asked anyway.
- After a load of the page the tooltip does not show the offer again, because it shows no answer twice.

### The words in the field stay at a press

- They stay until the press did what was asked. Reason: an answer `failed` left them there, and an offer may be a detour that fails too.

### The sentences

- The sentences that ask to send again ask to press again at a press, and `failed` says no more than that it was not done, because nothing can be sent again there.
- The chat shows `누른 버튼: ` and the label where words stand, because the person did not write it. A press stands at the end of the conversation, where words that are sent stand, and the box at the answer says `눌렀어요`.

## Scenario review

31 requirements were searched. The search returned 113 clauses, 36 clauses that were not shown or shown in part, and 14 behaviors.

Ended: 2026-12-28T21:49:03Z

Cut:

- `A press that did not arrive can be made again` was split: what happens after the server or the person ended the request became `A press that ended is not made again`, because the one brings the button back and the other keeps it away.
- `A press begins on a button that stands still and is seen` was split: the key that went down elsewhere became `A key that went down elsewhere presses no offer`, because it holds for a button that stands still too.
- `An offer stands in its conversation` was split: that what is offered goes from the tooltip with the answer became `An offer goes from the tooltip with its answer`.
- Nothing was taken out. The requirements that the delta modifies in `answers`, `chat` and `protocol` keep the scenarios of the main spec under their names. Of `The document and pebble say the same` the one scenario names the press too.

Added:

| The clause that no scenario showed, or the behavior that every scenario passed | The sentence that forbids the behavior | What shows or rejects it now |
| --- | --- | --- |
| A change of a copy that ends beside another page | | `A change of a copy that ends beside another page` |
| An address of `http:` and one of 2,000 characters are opened | | `The longest address` |
| An offer beside an address that is refused, and the reverse | | `Addresses of other kinds`, `Offers that do not fit` |
| A text that is cut, or that stands under the button; an id of 200 characters | | `The longest offer in a narrow window` |
| The look beside each other button | | `An offer with the label of a button of pebble` |
| The conversation, the page and the fields of a press in the chat | | `A press in the chat` |
| The end `said` empties the field | | `An offer after words that could not be done` |
| The half second for a key, the place of the refusal, and that it goes | | `The page moves the tooltip`, `The answer arrives under the pointer` |
| The page is told nothing of the second press | | `A double press of an offer` |
| A press without the access and without a server, each in the other place | | `A press without the access to the server`, `Another server before the press` |
| The server is changed while pebble waits for a press | | `Presses that ended without a change` |
| The offer stays in the chat after another part and after Escape | | `New words, another part and Escape` |
| The order of reading, the roles and the description | | `An offer and a refused press for a screen reader`, `An offer without a pointer` |
| The contrast of `눌렀어요` and of the refusal | | `An offer in the light and in the dark mode` |
| A press in the chat and a question about a press have the shape of the document | | `The examples of the document` |
| The button `서버 연결` for want of the access | | `The options are opened another way` |
| An address or an offer at `working` or `signed-out` | "At `working` and at `signed-out` pebble SHALL show neither an offer nor an address" | `Answers that do not end the request` |
| A text of characters that are not seen | "each with a character that is seen" | `Offers that do not fit` |
| The page covers the text alone | "nothing covered the box of the offer" | `The page covers the tooltip` |
| An answer takes the focus to the button of its offer | "An answer SHALL give the focus to no button" | `A key held down from the field to the button` |
| The second press of a double click counts after a first that did not | "SHALL not count when the first did not count" | `The second press of a double click alone` |
| The document says nothing of the versions | "The document SHALL name its version" | `The version of the document` |
| The tooltip offers `새로고침` for a press whose page is another one | "than the one that the request was about" | `The person went on to another page after a press` |

Asked:

- none of a team member. The choice of the details of this work was left to this design. What nothing written settled is settled by entries of it: what the chat shows for a press in the tooltip, and where (`The sentences`); that a press in the chat leaves the words in its field (`A press in the chat SHALL leave the words`, for the reason of `The words in the field stay at a press`); that the same id at two answers is two offers (`One press, one request`); and that `로그인` and `서버 연결` stand beside the box (`Only the button of the offer sends the offer`). Their scenarios: `A press in the tooltip`, `Other requests and another site before the press`, `A press beside words that are being written`, `One id at two answers`, `A press without the access to the server`.

Dropped:

- That words which did not go out show `다시 보내기`: two scenarios of `The chat leads to the options` show it.
- That the page makes pebble transparent: the Context says that it cannot.

Not searched: each scenario and each sentence that this sorting added.

# Design

## Context

pebble sends words about one picked part, from a tooltip that stands in the page and goes with it. The protocol has room for a request without a part and for requests that belong together. What was read before this design: of the team's notes on fields, those on Chrome extensions and on editing a page in place; of its notes on design, the levels code, architecture, screen, web, layout and content.

Seen on 2026-12-29 with an extension that was thrown away, in a Chrome for Testing 152.0.7977.75 without a window, driven by Puppeteer 26.3.0, with the permissions `activeTab`, `scripting`, `sidePanel` and `storage` and no `side_panel` in the manifest:

- A press on a button in a closed shadow root of a page sent a message to the service worker. The worker called `sidePanel.setOptions` and `sidePanel.open` for that tab, with no `await` before them, and the panel opened. Its field had the focus, and `document.hasFocus()` was true.
- The panel was 360 pixels wide. Its document stayed the same one through a reload of the page, a page of the same site, a page of another site, another tab in front and back, and a second press on the button.
- `tabs.get` gave the panel the address of the page after the press of the action, after a reload, after another page of the same origin and after `history.pushState`. After a page of another origin it gave none, also when the person went back to the first one. After another press of the action it gave the address again.
- `tabs.onUpdated` told the panel `loading` and `complete` after `history.pushState` too, so those two do not tell a load.
- A message of the panel had no `sender.tab`, and `sender.origin` was the origin of the extension.
- After the panel was closed, a press on the button opened it anew. When the extension was removed, the panel went.

## Goals / Non-Goals

Goals:

- The person talks with the server about the page over as many loads of it as the work takes.
- The tooltip and the chat are two places of one conversation, for the person and for the server.

Non-goals:

- Each thing that the proposal names under what this does not do.
- To bring requests of one conversation into an order for the server.

## The parts

| Module | Where it runs | What it does |
| --- | --- | --- |
| `src/conversation.ts` | worker, chat | The record of the requests of a tab, how it is kept and changed, and how one request stands |
| `src/requests.ts` | worker | Sends a request, asks about it, stops it and sends it again, for the tooltip and for the chat |
| `src/background.ts` | worker | Opens the chat, and gives each message of a page or of the chat to those two |
| `src/standing.ts` | worker, its types in the page too | The schemas of an outcome and of the messages |
| `src/how-it-stands.ts` | page, chat | The sentence and the act that belong to each outcome |
| `src/sending.ts` | page | Follows the request of the tooltip |
| `src/chat.html`, `src/chat.ts`, `src/chat.css` | chat | The field, and the conversation as the record gives it |
| `src/shown-request.ts` | chat | One request in the conversation: its words, its sentence, its text and its buttons |
| `src/scrolling.ts` | chat | Keeps the newest answer in view, or leaves the person where they read |
| `src/page-of-a-tab.ts` | worker, chat | The address of the page of a tab, and when it was loaded |
| `src/hint.ts` | page | The hint, with the button that opens the chat |
| `src/pace.ts` | worker, page, chat | The pause before a question |
| `src/pages.css` | options, chat | The look that the pages of pebble share |

## Decisions

### The chat is the side panel of Chrome, for one tab

- The worker gives the tab a panel of its own with `sidePanel.setOptions({ tabId, path })`, whose address names the tab, and opens it. The manifest names no panel, so no other tab has one.
- Reason: the person loads the page again to see each change. A load of the page ends each script and each element in it, and touches the panel not at all, also when the next page is of another site.
- Reason: a page gets nothing of what stands in the panel. It cannot cover it, hide it, take a key of it or read it, which a page can do in part to what stands in it.
- Reason: a panel narrows the page and covers none of it, so the person sees all of what they talk about.
- What it costs: the permission `sidePanel`, for which the list of permissions of Chrome names no warning. A page of the extension with less room, 360 pixels in width. The page is laid out anew when the panel opens, because its window becomes narrower.
- Rejected: a panel inside the page. It goes at each load, and to come back it would need access to the page without a press, which `activeTab` gives for the same origin alone. It covers a part of the page, or changes the page to make room. What was written would have to be saved at each letter and drawn anew after each load.
- Rejected: a window of its own. It has no tie to a tab, covers the page and gets lost behind it.
- Firefox and Safari have no such API. pebble is made for Chrome, and this adds one more thing to do for a port.

### The hint holds the button that opens it

- Chrome opens a panel at a gesture of the person alone. The press on a button that stands in the page is one, when the worker calls `sidePanel.open` before it waits for anything.
- Reason: the hint stands where pebble was just turned on and says what can be done next. The chat is about the whole page, so it needs no pick before it.
- Rejected: the press of the action opens the chat as well. A person who wants to change one part would get a narrower page and a field that they did not ask for each time.
- Rejected: a click on the action that Chrome itself ties to the panel (`openPanelOnActionClick`). Such a click grants no `activeTab`, and pebble would reach no page.
- Rejected: a button in the tooltip as well. It would stand there each time a person writes about a part, and one Escape leads from there to the hint.
- Rejected: a keyboard shortcut of the manifest. Each letter that pebble would take may be taken by the page or by Chrome. The person can set one for the action at Chrome.
- The button takes the pointer and the rest of the hint does not. The page is told nothing of the press, nor of the focus that moves to the button.
- Cost: the button stands last in the order of Tab, after each link of the page.

### A page of another site needs one more press of the action

- pebble reads the address of the page from Chrome, which gives it under `activeTab`: from a press of the action until the tab goes to another origin. Without the address the chat sends nothing and says what to press.
- Reason: this is what keeps pebble from asking for access to sites. The permission `tabs` would give each address of each tab and warns that pebble reads the history of the browser. A permission for all sites warns of more.
- Rejected: to send the words without the address, or with the last one that was known. The server would change another page than the one that the person looks at.
- The press also turns picking on in that page, as each press of the action does.

### The conversation belongs to the tab

- All requests that go out from one tab carry one value, a UUID that pebble makes at the first of them, until the person presses `새 대화`. It ends with the tab.
- Reason: the chat stands beside one tab, and the person talks about what that tab shows. The first request of a tab may come from the tooltip, before a chat was opened.
- Rejected: one conversation a site. Two tabs of one site would write into one chat, and pebble does not know the site of a tab in which it was not turned on.
- Rejected: one conversation for the browser. Words about one site would stand beside those about another.

### What the tooltip sends belongs to the conversation, always

- Reason: "the button from before" means something to a server only when it saw the request about the button in the same conversation. The person sees the same in the chat: what they sent from the tooltip stands there, with the part and the answer.
- It is one rule, and does not depend on whether the chat is open: the person may close the chat to have more room, and may open it after the first words.
- Rejected: only while a chat is open. The same words would mean something else to the server by a state that the person does not think of.
- Cost: a person who never opens the chat has one conversation for as long as the tab is open, and begins a new one through the chat.

### The words go up into the conversation at once

- The field is empty after a press of `보내기`, and takes the next words while the server works. They can be sent at once, so more than one request of a tab can be under way.
- Reason: a change can take minutes, and "but leave the buttons" is worth most while it goes on. The protocol gives each request its own id and its own answer, so nothing in it changes. A server already met two requests of one person at once: from two tabs, and after `그만 기다리기`.
- Rejected: the words stay in the field until the end, as in the tooltip. There the field is one with the part that it stands at. In the chat the person could not write the next words for as long as the server works.
- Rejected: to hold the next words back until the server ended the ones before. pebble would then keep a queue, and the person could not say something that ends the work.
- Cost: a server that does two changes of a conversation at the same time can bring them across each other. `docs/protocol.md` says that a request can come while another one of its conversation works.
- The tooltip keeps to one request at a time.

### One machinery for both places

- The worker keeps one record a tab: the value of the conversation, its requests in their order, and which of them the tooltip has still to show. Sending, asking, the reading of an answer and what ends a request are the code that the tooltip had. The tooltip names its request by its tab, the chat by its id.
- The chat draws what the record holds and changes nothing in it. It sends messages to the worker, as the page does.
- Reason: one writer. Each change of the record is made under a lock of the tab, because the answers to two requests can come at the same time.
- The chat asks for each request that waits, those of the tooltip too, because pebble may be off in the page after a load. The worker lets a question through when 2 seconds went by since the last answer, and one that comes while another is under way gets the answer to that one, so two that wait do not double the questions. For the same reason a page that is loaded again before the first answer sends the words no second time, unless Chrome ended the worker meanwhile.
- Which sentence and which act belong to an outcome is one table, `src/how-it-stands.ts`, for the tooltip and the chat.
- The worker takes the messages of the chat from the origin of the extension alone, because they name a tab, and those of a page name none.
- When a request did what was asked, the record lets go of its part and keeps its text alone. Reason: a part can hold 20,000 characters of HTML, which only another sending needs, and `chrome.storage.session` holds 10 MB.
- Not handled: a conversation that fills those 10 MB, which takes hundreds of answers of the longest kind.

### What the person can do stands at the request

- Each request in the conversation has the button of its state: `그만 기다리기`, `새로고침`, `로그인`, `서버 연결` or `다시 보내기`. The button at the field is always `보내기` and is for the words in the field.
- Reason: several requests stand there, and the person has to see which one a press is about.
- `다시 보내기` and not `보내기`, because the sentences say so and the field has a `보내기` of its own.
- `다시 보내기` stands beside `로그인` and `서버 연결` from the start. Reason: the person may sign in in another tab, or open the options from the menu of Chrome, and then needs no press on the first button. The tooltip has room for one button, so its button changes at the press.
- While pebble waits, `그만 기다리기` stands beside `로그인` or `서버 연결`. In the tooltip a change of the words ends such a wait, and in the chat there are no words to change.
- `다시 보내기` after an end makes a new request at the end of the conversation, about the same page and the same part. Reason: the protocol lets a server answer the same id with the same end, and the words were written about that page.

### What pebble says after the person went to sign in or to connect

- `로그인한 뒤에 다시 보내 주세요` and `서버를 연결한 뒤에 다시 보내 주세요` stand after the press, in the chat and in the tooltip.
- Reason: the tooltip kept the sentence of before, so that "nobody is signed in" still stood there when the person came back signed in. The table of sentences is one for both places now, so the tooltip was changed with it.
- While pebble goes on asking, the sentence of before stays: the end comes by itself after the sign-in, and nothing has to be sent.
- A person who opens the options from the menu of Chrome while the tooltip shows `서버 연결` still sees that button after the connection, and presses it once. That was so before and is left, because no code of this unit touches it.
- pebble does not send the words by itself after the return. It does not know whether the sign-in worked, and the person may want other words by then.

### Whether a change is seen is told by the time of the load

- The chat reads `performance.timeOrigin` of the page, and compares it with the time of the answer. A page that was loaded after the answer shows the change, so `바꿨어요` is all that is left to say.
- Reason: the person may load the page with the button of Chrome, or while the chat is closed. A page that changes its own address without a load does not count as loaded.
- pebble still does not look whether the page changed.
- After a page of another site pebble sees no address in the tab, also when the person went back. The chat then says `바꿨어요. 보낸 페이지를 열면 보여요`, on the page of before too, until the action was pressed again and the chat looks anew.
- The clock of a page can lag behind that of the computer after a sleep. The chat then offers `새로고침` for a change that is seen already, and one more press does no harm.

### Enter begins a new line

- Reason: it does so in the tooltip, and one key has one meaning in pebble. An Enter that ends the composition of a Korean letter can never send half of a sentence. A request to change a page often takes more than one line.
- Rejected: Enter sends and Shift with Enter breaks the line, as in many chats. A person who moves between the tooltip and the chat would send unfinished words from one of the two.
- Cost: one Tab more with the keyboard, or a press on the button.

### The newest answer is brought into view, and nobody is taken away

- The chat scrolls to the first line of the newest answer, or to the end when the answer fits. When the person scrolled away from the end, it stays, and `새 답 보기` tells them. Chrome tells of a scroll with the next frame only, so the chat reads the place itself before each drawing: an answer can come between the two.
- Reason: a long answer is read from its first line. An answer can come minutes later, while the person looks up what was said.

### A screen reader hears the conversation as a log

- The conversation is an element with the role `log`, and each request keeps its elements for as long as it stands, so that a change reads out what is new.
- `서버가 답했어요` is there for a screen reader alone. For the eye the answer stands under the words in a box of its own, and a sentence that comes with each answer would only take room.

### The words that are being written are kept

- The chat writes the text of its field into `chrome.storage.session` at each change.
- Reason: Chrome keeps the page of the panel while the tab is behind another one, and throws it away when the person closes the panel.
- The press of `새 대화` leaves them. Reason: it is about what was said, and words that nobody sent can be lost only once.

### What the review of the scenarios opened

- While a part is picked the hint is gone, and the chat is opened after one Escape. The hint has the button with each of its sentences.
- A press on `채팅 열기` beside an open chat changes nothing. Reason: Chrome keeps the panel as it is, and a press that closes it could take away what the person looks for.
- Turning pebble off leaves the chat open. Reason: pebble off means that the page is as it was, and the chat is no part of the page.
- A button that goes away at its press gives the focus to the conversation, where the new state stands.
- A request stands once in the conversation however often it goes out with its id, and it keeps the value of its conversation, because the server may have taken it.
- On a page that Chrome opens to no extension the sentence asks for a press of the action, and the action then says that pebble cannot be used there. One sentence serves both, because pebble sees no address in either case and cannot tell them apart.
- When words of the tooltip go out again from the chat after an end, they are a request of the chat. The tooltip stays as it is, because the person is not looking there.
- Nothing is asked while the chat is closed and pebble is off. The chat asks again when it is opened.
- At its opening the chat stands at the newest words.
- `새 답 보기` leads to the answer that came, and not to the end, because an earlier request can be answered last.
- An update of pebble empties the conversation. Chrome clears the session storage of an extension when it is loaded again, and to write what was said to the disk would keep it beyond the browser.
- No tooltip shows words of the chat, so a person can send words about a part while the server works for the chat.

### What the tests do

- The tests open the chat with a press on the button of the hint and drive the panel of Chrome itself. They close it as Chrome lets a page close its own panel, with `window.close()`.
- Puppeteer gives the panel the size of a window that a test asks for. The size that a person gives it by hand was not tried.

## Scenario review

37 requirements with 57 scenarios were searched. The search returned 109 clauses, 22 clauses that were not shown or shown in part, and 22 behaviors.

Ended: 2026-12-28T19:30:44Z

Cut:

- `The person signs in from the chat` was split: what happens when the sign-in ends while pebble waits became `The sign-in ends while the chat waits`, because it is a second behavior, and the main spec of `answers` holds the two apart too.
- `The chat leads to the options` was split: another server while pebble waits became `A request of the chat ends with its server`, for the same reason.
- `The newest answer is seen` was split: that an answer moves nothing while the person reads became `An answer does not take the person away from what they read`.
- `The chat ends with the pebble that it belongs to` was split: the press on the hint of a replaced pebble became `A pebble that was replaced opens no chat`.
- The scenario `The access is taken back while the server works` of `answers` names its sentence now, because the requirement holds a second one.
- Nothing was taken out. The requirements that the delta modifies in `answers`, `package`, `picking` and `protocol` keep the scenarios of the main spec under their names.

Added:

| The clause that no scenario showed, or the behavior that every scenario passed | The sentence that forbids the behavior | What shows or rejects it now |
| --- | --- | --- |
| The chat stands beside the page | | `The button of the hint` |
| Each button is pressed with the keyboard | | `Each button without a pointer` |
| The field is empty and has the focus after a sending | | `Words while the server works` |
| The part stands on one line over the words | | `A part, and then the page`, `A part with a long text` |
| The role of the sentence at the field, and the focus of an empty field | | `Words on a page of another site`, `An empty field and a field of spaces in the chat` |
| The sentence for a question without an answer, and that of `said` for a screen reader alone | | `Each kind of answer in the chat` |
| The sentence without a server | | `A server is connected after the words were sent` |
| `다시 보내기` after `not-allowed` and after `그만 기다리기` | | `Words again after an end`, `Words again after the person stopped waiting` |
| The server is cleared while the chat waits | | `Another server and no server while the chat waits` |
| A question after a minute | | `The tooltip and the chat wait for one request` |
| A double click on a button that opens a tab | | `A double click and a key held down in the chat` |
| A scroll to the answer, and the place of `새 답 보기` | | `The person scrolls to the answer`, `An answer while the person reads what was said before` |
| The name of the conversation | | `An answer comes` |
| Everything is reached in a low window | | `A low window` |
| The value of a conversation differs from those of other browsers | "a UUID that pebble makes" | `The tooltip, the chat and another page` |
| The conversation comes back with the browser | "and when the browser ends" | `What outlives the browser` |
| The hint has no button while it says another sentence | "The button SHALL stand there too while the hint says something else" | `The hint while the server works` |
| The tooltip shows words of the chat | "no tooltip SHALL show a request that was sent in the chat" | `The server works for the chat` |
| The access goes while the chat waits, and nothing leads to the options | "SHALL show `서버 연결` beside `그만 기다리기`" | `The access is taken back while the chat waits` |
| The tooltip or the chat asks for another sending while pebble goes on asking | "SHALL leave the sentence and the button as they are" | `The sign-in is opened while pebble goes on asking`, `The access is taken back while the server works`, `A session that ends while the chat waits` |

Asked:

- none of a team member. The choice of the details of this work was left to this design. The behaviors that nothing written settled are settled by the entries of `What the review of the scenarios opened` and of `What the person can do stands at the request`. The scenarios that show them: `The button is pressed again`, `Each button without a pointer`, `pebble is turned off beside a chat`, `The tooltip sends the same request again`, `Words on a page of the browser itself`, `Words again after an end`, `Words again after the person stopped waiting`, `The options are opened another way`, `Nobody looks`, `A long conversation is opened again`, `An answer while the person reads what was said before`, `The same words after a new conversation`.
- That the chat cannot be opened while a part is picked, and that an update empties the conversation, are limits. The proposal names both now.

Dropped:

- The chat and the hint after an update or another load of the extension: Chrome ends the pages of an extension in one way for the three, and the removal is the one that a test can do.
- That the tooltip keeps `서버 연결` after a connection made another way: it was so before, and an entry of this design leaves it.

Not searched: each scenario and each sentence that this sorting added.

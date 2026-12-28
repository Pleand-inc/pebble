# Design

## Context

pebble picks a part and takes words, and holds no way out of the page. What was read before this design: of the team's notes on fields, the one on Chrome extensions; of its notes on design, the levels code, screen, web, layout and content.

Read in the documents of Chrome on 2026-12-28:

- Chrome ends the service worker of an extension after 30 seconds without activity, and "when a `fetch()` response takes more than 30 seconds to arrive" ([Service worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle)).
- An optional host that is known at run time alone is asked for under a wider pattern of the manifest, inside a gesture of the person ([chrome.permissions](https://developer.chrome.com/docs/extensions/reference/api/permissions)).

Seen on the same day with an extension that was thrown away, in a Chrome for Testing 152.0.7977.75 without a window, driven by Puppeteer 26.3.0:

- The `key` of the manifest gave the extension the id `ghokpeoahgbjhdfhkehgmcejhlfcobbi`.
- Access that was asked for `http://127.0.0.1:64802/*` was for that port alone: a request to another port of the host failed.
- With that access, a `POST` of the service worker carried the cookies of the origin and `Origin: chrome-extension://<id>`. A `GET` carried the cookies and no `Origin` at all.
- `sender.url` of a message still gave the address of before after the page had called `history.pushState`.
- A message that a content script sent after the extension was removed failed with `Extension context invalidated`.
- The question that Chrome asks for a permission cannot be answered in a browser without a window. A host that `chrome.developerPrivate.addHostPermission` granted before, on `chrome://extensions`, is given without the question.

## Goals / Non-Goals

Goals:

- The words of the person, with the part that they are about, reach the server that the person set, and what became of them is always to be found in the tab.
- Anyone can build a server for pebble from one document.

Non-goals:

- Each thing that the proposal names under what this does not do.
- To find out whether a server keeps the protocol before words are sent.
- To follow more than one request in a tab.

## The parts

| Module | Where it runs | What it does |
| --- | --- | --- |
| `docs/protocol.md` | | States the protocol. The reference for each other module |
| `src/protocol.ts` | worker | The schemas of the answers and of the picked part |
| `src/server.ts` | worker, options | Which address is a server, the access to it, and one request to it with what came back |
| `src/requests.ts` | worker | The request of each tab: keeps it, sends it, asks about it and forgets it |
| `src/background.ts` | worker | Gives the press of the action and each message to those two |
| `src/standing.ts` | worker, its types in the page too | The schemas of how a request stands and of the messages from a page |
| `src/ends-of-a-request.ts` | worker, page | Which outcomes end a request. It is apart from the schemas, so that the script in the page holds no Zod |
| `src/part-of-a-page.ts` | page | Describes an element for a server |
| `src/sending.ts` | page | Follows the request of the tab, and says what the tooltip and the hint show of it and what the button does |
| `src/tooltip.ts` | page | The field, the sentence, the button, the bar and the text of the server |
| `src/options.ts`, `src/options.html`, `src/options.css` | options | The field of the address |
| `src/controls.css`, `src/sheets.ts` | page, options | The colors, and the look of a label, a field and a button |

## Decisions

### The address is set in the options of pebble

- The person sets it on the page that `options_ui` names, in a tab. The button `서버 연결` of the tooltip opens it, and so does the entry for options in the menu of the action.
- Reason: Chrome grants a host at a gesture on a page of the extension, and the options are the place where Chrome and the person look for a setting.
- Rejected: a field in the tooltip. A content script cannot ask for a permission, and an address that a person writes into a page of someone else is a habit that a page could use to get one.
- Rejected: a popup of the action. The press of the action would then no longer turn pebble on.

### pebble asks for one origin, with its port

- `optional_host_permissions` names `https://*/*`, `http://localhost/*` and `http://127.0.0.1/*`. What is asked is the origin of the server with its port, `https://example.com:443/*` for `https://example.com`.
- Reason: a pattern without a port is for every port of the host ([Match patterns](https://developer.chrome.com/docs/extensions/develop/concepts/match-patterns)). An access that is asked for with its port stays with it: after a press of `연결` for `http://localhost:50900`, `permissions.getAll` gave `http://localhost:50900/*`, `permissions.contains` said no to `http://localhost/*` and to another port, and a request to another port failed.
- Each access that is no longer needed is given back by itself, and one that Chrome does not take back is left. Reason: `permissions.remove` fails for a host that the manifest holds. The manifest of pebble holds none, but a build that someone makes to try pebble with a server may, and a failure there would hide that the server is connected.
- An address with `*` in its host is refused, because a URL may hold one, and the pattern made from it would be for every site.
- `http` is taken for `localhost` and `127.0.0.1` alone, because words and cookies would else go over the network unencrypted.

### Both requests are a POST

- Reason: a server can hold the `Origin` of a `POST` against the id of the extension, and that is what tells a request of pebble from one that a page makes with the cookies of the person. A `GET` carries none.

### pebble makes the id of a request

- The id is made before the first sending and stays until the server ended the request.
- Reason: an answer can be lost after the server took the words. With the id the same words can go out again, after a loss, a load of the page and a sign-in, and the server starts one work for them.
- Rejected: an id that the server gives. It would be lost with the answer.

### A long change is answered at once and asked about

- The server answers `working`, and pebble asks 2 seconds after each answer. pebble waits 20 seconds for one answer.
- Reason: Chrome ends the worker when an answer takes more than 30 seconds to arrive, so one long request does not hold. No single request here comes near that limit, and it needs nothing of a server but an answer in JSON.
- Rejected: a stream of events. Chrome counts the time until the response arrives, so a stream could hold, but a proxy that cuts it and a worker that ends would need the questions as well.
- Rejected: a request that the page itself holds open. It would come from the origin of the page, without the cookies.
- Rejected: an alarm that asks while pebble is off. The server goes on without being asked, and the answer has a place only where pebble is on.
- Cost: an end is seen up to 2 seconds late.

### The page keeps the time, and the worker keeps the request

- The script in the page sends one message for each question, and the worker makes one request for it. The request with its words, its part and its last answer is kept in `chrome.storage.session`, under the id of the tab.
- Reason: each message wakes the worker, so it may end at any time. The page has the clock, because there is somebody to show an answer to for as long as it lives. The record outlives the page, which a load ends.
- `chrome.storage.session` is in memory and closed to the scripts in pages. It ends with the browser, and what the server did stays with the server. The address of the server is in `chrome.storage.local`.
- A tab that is closed takes its request along.

### One thing goes on, or the person can act

| How the request stands | The words | The button | What pebble does |
| --- | --- | --- | --- |
| No answer yet, or `working` | Stay, not to be changed | `그만 기다리기` | Goes on: sends again when the server never answered, asks else |
| A question failed or could not be read | Stay, not to be changed | `그만 기다리기` | Asks on |
| A question met `signed-out` or no access | Stay | `로그인`, `서버 연결` | Asks on |
| The sending met `signed-out` or no access or server | Stay | `로그인`, `서버 연결`, then `보내기` | Nothing. `보내기` sends the same request |
| The sending failed or could not be read | Stay | `보내기` | Nothing. `보내기` sends the same request |
| `not-allowed`, `failed`, the server was changed | Stay | `보내기` | Forgets it when it was shown |
| `said` | Go | `보내기` | Forgets it when it was shown |
| `changed` | Go | `새로고침` | Forgets it when it was shown |

- When the words change, and when another part is picked or the pick ends while pebble does not wait, the request is forgotten.
- A question that fails ends nothing, because the server took the words and works. A sending that fails is told at once, because nobody knows whether the words arrived.
- The same button changes its act, so that there is one thing to press in each state. A press that belongs to the one before is left out, because the first would else send and the second stop the waiting.

### An answer is not brought to a closed tooltip

- The hint, which stands while nothing is picked, says that the server works or that it answered, and the next pick shows the answer.
- Reason: the person closed the tooltip to look at the page. A box that opens by itself would lie over what they look at and take the focus.
- Cost: one click more to read the answer.

### The page is not loaded again by itself

- Reason: the person may be in the middle of something on the page.
- What the server changed is not looked at: `changed` says that it did.

### An answer is one of six kinds, read with a schema

- The worker reads it with Zod, from `zod/mini`, which adds about 30 KB. Everything that does not fit is one outcome, that the answer could not be read. A sign-in at another origin is among them.
- Reason: the store forbids an extension that runs commands which a server sends. Here a server can choose which of six sentences is shown, give a text and name a page of its own origin.
- The text goes into the page with `textContent`.
- The status of HTTP is not read, so there is one place that says what an answer means.

### The part is described when it is picked

- Reason: what the person pointed at is what was there then. A page can draw the element anew before the words are sent.
- The path names the tag, the id, the classes and the place among the siblings of each element from the root on. Reason: the place leads to the element in the page, and the id and the classes lead to it in the source.
- What pebble put into the page is taken out of the outer HTML.
- The limits hold a request to a size that every server takes. The outer HTML of a whole page can be megabytes.

### What a page could do

- The first unit left open what a page gains by deceiving the person. A page cannot press the button, because the shadow root is closed and a page cannot make a press that the browser marks as one of a person. It cannot read the answer, which stands in that root.
- A page can write into its own source what it likes. The protocol says that a server takes the page as material.
- A page whose process was taken over could send messages in the name of the script of pebble. It could send words to the server of the person in the tab where pebble was turned on, and to no other address: a message holds no address of a server.

### The sentence has room for three lines

- The row of the sentence and the button is 60 pixels high, 20 more than before, and the button has one width for each of its texts, so that nothing moves when they change.
- The text of a server stands under that row, because it can be long and nothing over it then moves in the tooltip.

### The tests answer for Chrome what they cannot press

- The tests grant the hosts before, on `chrome://extensions`, and `permissions.request` then gives the access without its question. What is asked for is seen by the access that pebble has afterwards.
- For a person who refuses, the test puts a function that answers `false` in the place of `permissions.request`. The question of Chrome itself is seen by nobody in a test.
- One test loads a build whose manifest holds the host of the server. Chrome then has the access from the start, and nothing is granted before.
- A browser that is started again by the tests installs the folder anew, and Chrome gives a new installation no access. The test of a browser that starts again shows that the address stays, and not that the access does.

### What the review of the scenarios opened

- The options also say that words go out in the name of the account that is signed in at the server. Reason: the person decides there what leaves the browser, and the cookies are part of it.
- The sentence and the text of an answer have the role `status`. Reason: an answer can come a minute after the press, and a person who does not see the tooltip has to learn of it.
- The hint says that a result came, and not that the server answered. Reason: one sentence then holds for words that did not arrive too.
- A change that is shown on another page than the one that it is about says so, and has no button to load the page. Reason: loading this page would show nothing new. A page is another one when its address without the fragment is another one.
- When a question meets `signed-out`, the words are free to change, and a change ends the questions. Reason: a person who cannot sign in would else be held in that state for as long as the tab is open.
- pebble also waits 2 seconds after a question that got no answer. Reason: a server that comes up again is not met with a stream of questions.
- When the access is taken back while the server works, the tooltip says so with the button that leads to the options, and goes on asking pebble, which sends nothing until the access is there again.
- An extension that was replaced is told while pebble waits too, and not at the next press alone.

## Scenario review

38 requirements with 58 scenarios were searched. The search returned 129 clauses, 35 clauses that were not shown or shown in part, and 9 behaviors.

Ended: 2026-12-28T14:53:15Z

Cut:

- `The options are usable in each window and mode` was split: that a sentence moves neither the field nor the button became the requirement `A sentence of the options moves nothing` with a scenario of its own, because it is a second behavior.
- Nothing else was cut. The requirements that the delta modifies in `tooltip` keep the scenarios of the main spec under their names.

Added:

| The clause that no scenario showed, or the behavior that every scenario passed | The sentence that forbids the behavior | What shows or rejects it now |
| --- | --- | --- |
| The server stays when the browser starts again | | `The browser starts again` |
| The field is named `서버 주소` | | `An address with more than an origin` |
| The sentence on what goes out stands with a server too | | `The options before and after a server is connected` |
| The options are always light | | `Light and dark options in a narrow window` |
| A sentence after `연결 해제` moves the field | | `A sentence comes in the options` |
| The outer HTML is told as it is at the sending | | `The page changes after the pick` |
| The text, the attributes or the path hold something of pebble | | `A part that pebble stands in` |
| A cookie with `SameSite=Strict`, and a page that sees the answer | | `A person who is signed in` |
| A redirect inside the origin is followed | | `A server that sends on to another address` |
| A text of `changed` and of `failed` is left out | | `The server changed the page`, `The server could not do it` |
| The box of a long text has no limit, or stands over the button | | `A text of 5,000 characters` |
| No bar, words that can be changed before the first answer, a question after a minute | | `A change that takes several questions` |
| The second press of a double click sends the words after `그만 기다리기` | "A press that belongs to the press before it … SHALL do nothing" | `A double click on another button` |
| An end comes back after it was shown | "until its end was shown, and no longer" | `The page is loaded again after the end was shown` |
| pebble is off and on again without a load | | `pebble is turned off and on while the server works` |
| The sentence of `signed-out`, and the place of the new tab | "in a new tab right beside the tab of the page" | `The person signs in and sends again` |
| The button after words that got no answer | | the four scenarios of `Words that got no answer stay` |
| The server is cleared while it works | | `No server any more while it works` |
| The text of a server stays when its sentence goes | "and the button SHALL then be `보내기`" | `Another part after a text of the server` |

Asked:

- none of a team member. The choice of the details of this work was left to this design, and each of the nine behaviors is settled by an entry of `What the review of the scenarios opened`. The scenarios that show them: `The options before and after a server is connected`, `The server said something`, `Escape before words that do not arrive`, `The person went on to another page`, `The person does not sign in again`, `A change that takes several questions`, `The access is taken back while the server works`, `The extension is removed while the server works`, `Another part after a text of the server`.

Dropped:

- `a field named 이 부분을 어떻게 바꿀까요? and a button 보내기`: the requirement of the main spec holds it, and the test of `A part is picked` names both.
- The clauses of `tooltip` that the search found shown under `answers` alone: `Escape while the server works` and `The person looks at the page while the server works` show them.
- `sending SHALL send nothing` without a server: `Words are sent` in `tooltip` shows it.
- An extension that is updated or loaded again, beside one that is removed: the sentence treats the three alike, and the script in the page meets the same refusal of Chrome in each.

Not searched: what the table above and the list under `Asked` added, and the sentence on an access that Chrome does not take back, with its scenario `A manifest that holds the host of the server`. That sentence came after the review, from a build that was tried with a host in its manifest. It was read once against its scenario: both halves of it, connecting and clearing, are shown there.

## The questions of the levels

| Question | Answer |
| --- | --- |
| Code: are external values kept apart? | An answer of a server and a message from a page are read with a schema in the worker. The page gets a value of pebble's own types |
| Architecture: who owns each piece of data? | The server owns what became of a request. The worker keeps the last answer until it was shown, and the page draws it |
| Architecture: what is compatible and what changed? | The version is in the path. pebble leaves out a field that it does not know, so a server can add one |
| Architecture: how far does a partial failure reach? | The table of `One thing goes on, or the person can act`: a request that got no answer goes out again with its id, and a question is asked again |
| Screen: do the state and the actions match? | The same table: one button, whose text is what its press does |
| Screen: does a change of state move only what was asked? | The sentence, the button and the bar have their place in each state. The text of a server makes the tooltip higher, under all else |
| Web: a press that takes longer than 10 seconds | The bar moves for as long as the work goes on |
| Web: keyboard | The one button takes each act, and the box of a long text takes the focus |
| Content | Each sentence is in 해요체 and says what happened, then what the person can do. The one name of the thing at the address is 서버 |

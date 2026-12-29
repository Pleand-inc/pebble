# Design

## Context

pebble runs in a page after a press of its action, in one tab, until the page is loaded again. Its worker holds the requests of each tab and asks the server. A server of protocol 1.2 keeps the changes as a draft and gives them to pebble as states: looks, texts, images, places of elements and fields of products.

Seen on 2026-12-29 in a Chrome for Testing 152.0.7977.75 without a window, driven by Puppeteer:

- `chrome.permissions.request` at a press of the action was taken only when it was the first call of the listener. After a read of the storage, a call of another API or a fetch it was refused with `This function must be called during a user gesture`. A press on a button that pebble stands in the page, told to the worker by a message, was taken when the worker asked at once.
- A script that was registered for one origin with its port and `document_start` ran before the page had a head and a body.
- `selectorText`, `media.mediaText` and `style.setProperty` of a rule that stands in a sheet took one value each. A selector that is none left the old one, a condition that is none became `not all`, and `CSS.supports(property, value)` was false for `red !important`, for `red; display: none` and for a property that Chrome does not know.
- A declaration with `!important` in a cascade layer won over `#id { … !important }` of the page.
- `html { visibility: hidden !important }` still showed a child with `visibility: visible`, and the page lost its `autofocus`. `html { opacity: 0 !important }` showed nothing, and `autofocus` worked.

## Goals / Non-Goals

Goals:

- The person sees what they asked for on the page itself, and what waits for the site.
- What pebble draws is what the server said, on the elements that the server meant, also when the page moves under it.
- A pebble and a server of versions apart go on working.

Non-goals:

- Each thing that the proposal names under what this does not do.
- To win against a page that fights the draft. pebble keeps such a page usable, and no more.

## The parts

| Module | Where it runs | What it does |
| --- | --- | --- |
| `src/draft.ts`, `src/answers.ts`, `src/numbers.ts` | worker, page | The shape of a draft, of the answers of a server and of the numbers in them |
| `src/kept-drafts.ts` | worker | Asks for the draft, takes back, settles, keeps the newest draft of each address and tells the pages |
| `src/staying-on.ts` | worker | In which tabs pebble is on, the access to an address, and the script that runs at a load |
| `src/answers-to-a-page.ts`, `src/telling-the-worker.ts` | worker; page | The two ends of the messages between a page and the worker |
| `src/early.ts`, `src/mark-of-the-tab.ts` | page, before its first element | Hides the page until the draft is drawn, and starts pebble in a tab that is on; the mark of such a tab |
| `src/pebble.ts` | page | Turns pebble on and off, and does what the presses of the bar say |
| `src/draft-of-the-page.ts` | page | The newest draft that the page knows, and whether the server keeps one |
| `src/drawing.ts`, `src/readable-states.ts`, `src/wanted-of-a-draft.ts` | page | Draws a draft, watches the page, and gives the original back; which states can be read; what they want of the page |
| `src/looks.ts`, `src/written.ts`, `src/places.ts`, `src/products.ts` | page | The looks as a sheet; the texts and the addresses of images; the moves and the removals; where the page shows a product |
| `src/original-page.ts`, `src/ancestors.ts` | page | The elements of the page without the draft, for each selector |
| `src/seen.ts`, `src/selectors.ts`, `src/visibility.ts`, `src/values-of-a-page.ts`, `src/size-of-a-body.ts` | page | What a request tells of the page, and how much of it |
| `src/bar.ts`, `src/list-of-changes.ts`, `src/icons.ts` | page | The bar, the list and the drawings of the buttons |
| `src/hint.ts`, `src/what-the-hint-tells.ts` | page | The hint, and its sentences |
| `src/pins.ts`, `src/talks-on-the-page.ts`, `src/place-of-a-press.ts`, `src/uuid.ts` | page | The pins, the talk that each opens, the point of a pin in its element and the name of a new talk |
| `src/sending.ts`, `src/work-that-was-left.ts`, `src/tooltip.ts`, `src/layer.ts`, `src/events-of-the-page.ts` | page | The tooltip as before, with a talk, and the requests that go on after it went elsewhere |

## Decisions

### The question for the draft decides how pebble works with a server

- Decision: pebble asks for the draft when it is turned on. `kept` makes the server one with a draft for that address, and each answer outside the protocol makes it one without, about which nothing is said. Words wait for that answer.
- Reason: neither side tells its version, and a server of 1.1 answers a path that it does not know in its own way.
- When the question was not answered, because the server is away or nobody is signed in, pebble asks once more before words go out, so that the words of a person who signed in go to the draft.
- Rejected: `seen` with every request. A server of 1.1 may refuse a field that it does not know.
- Cost: a server that answers nothing to that path holds the first words of a page for up to 20 seconds.

### The access is asked for by a question in the page

- Decision: the hint asks once for each address, after the server told a draft for it, and Chrome asks at the press of `허용`.
- Reason: Chrome takes the request at the press of the action only before pebble could look whether it asked there already. It would then ask at each press after a refusal, and for servers without a draft too. The question can also say what the access is for.
- The access to pages belongs to the connection with a server: another server and no server give each of them back.
- Rejected: the access to every address at the install.

### pebble stays on for the tab and the address

- Decision: the worker keeps for each tab the addresses at which pebble is on, until the browser ends. The script for the load is registered for an address only while a tab is on there. A new tab begins with pebble off, and a tab that comes back to an address where it was on is on again.
- Reason: on and off are what the person did in that tab. A page that others look at in the next tab stays the original. A person who comes back from the page of a payment or of a sign-in has turned nothing off.
- A key in the `sessionStorage` of the page marks a tab that is on, and goes with off. Reason: the script runs in each tab of the address, and only a mark that is read at once keeps a page in a tab that is off from being hidden while the worker is asked.
- Cost: the page can see the mark. When it clears its storage, the original can be seen for the time of the question.

### The page is hidden with its opacity, for 1 second at most

- Reason: `visibility` lets parts through and takes the focus from the page. The longest time is short enough that a worker that is gone does not look like a site that is down.

### Looks go into one sheet with a cascade layer for each change

- Decision: the newest layer stands first and each declaration is `!important`. Selector, condition and property are set one by one through the object model of CSS.
- Reason: for `!important` the first layer wins, whatever the selectors are, and also over the page. A value that is set as a value cannot close its rule.
- Rejected: inline styles. They cannot hold a condition, a state such as `:hover` or a pseudo-element, and each new element would need them.

### Texts, images and places are drawn on the page itself

- Decision: pebble writes the text into the text node, sets `src` and leaves out the addresses for other sizes while it is drawn, and puts the element itself elsewhere. For each it keeps what the page gave, and gives it back with off.
- An empty text node marks where an element that moved or was taken out stood. Reason: it holds the place when its neighbors change, and shows in no HTML.
- Rejected: `display: none` and copies of elements. A listener of the page is on the element itself, and a selector of the site after the merge would find another page than the one that was shown.
- Cost: a script of the page that counts on the place of an element meets another one while pebble is on. An empty text node goes when the page calls `normalize()`, and the element with it until the next load.

### A selector is read in a copy of the original tree

- Decision: while the draft moves something on the page, takes it out or gives an image another address, selectors are read in a copy of the elements, with each in its old place and with its old address, that no browser draws. A look whose selector finds other elements there than on the page gets the present path of each element that it finds there.
- Reason: the server names what stood on the page as the shop gave it, for each state, because the merge writes to that page. Read in the page as drawn, the third section would be another one after each change.
- Rejected: to read each selector where its change stands in the order. The server is told the selectors of the page of the shop, and taking the newest change back would then move what the others mean.
- Cost: the copy is made again when the page changes its elements. It is made only while the draft holds such a state.

### The page of a change is its path

- Decision: a state of the reach `page` without `pages` holds on the path of the page of its change, whatever the query is.
- Reason: `pages` names paths alone. One kind of reach that goes by the query and one that does not would be two meanings of one word. The pins go by the query, because a talk is about one product or one list, and not about each page of a kind.

### The draft is drawn again in the task in which the page changed

- Decision: an observer of the page draws again before the browser shows the change. After 20 rounds in one frame it waits a quarter of a second.
- Reason: a later round would show the original for a moment. A page that answers to each change with one of its own would otherwise never end its task.

### The markup of cafe24 stands in one module

- Decision: `src/products.ts` finds a product by the markup that the shops of cafe24 write: the item of a list, the page of a product, the rows with a name and a value. Nothing else of pebble knows it.
- Reason: a state of a product holds a number and values. A server cannot give selectors for each page that shows the product.

### pebble draws no change that is on the site

- Reason: the site shows it. A selector that goes by places would find another element on the page after the merge.
- Cost: while a shop still gives the page of before from a cache, the person sees that page after the merge. The text of the server says so.

### The tool to pick is off after a load

- Decision: `의견 남기기` is on after a press of the action, as each press before this unit began, and off when pebble stayed on by itself. To turn it off leaves a tooltip with its words where it stands.
- Reason: a person who goes through their shop with pebble on opens links. A person who pressed the action wants to say something. Words that were written are lost by Escape alone, as before.

### Escape no longer turns pebble off

- Decision: Escape ends the pick, closes the list, puts the tool away, and then belongs to the page.
- Reason: off takes the draft from the page. Escape is pressed to leave one thing, and the last press of a row would take away what the person looks at. The action turns pebble off, as it turned it on.

### Each part has a talk of its own, and work goes on when the person does

- Decision: with a draft, the page makes the conversation of a part at the pick. When the tooltip goes elsewhere while the server works, the request stays with the tab, its pin shows how it stands, and the page asks about it.
- Reason: a pin opens one talk, and a talk is a conversation. An answer can take minutes, in which the person looks further.
- The chat of the tab still shows these requests, since it shows what the tab sent.

### Pins stand in the layer of pebble

- Decision: a pin is placed at each frame from the box of its element, and has the size of 32 pixels. Pins that would cover each other stand side by side.
- Where the draft took the element out, the pin stands at what follows. Reason: the talk is what the person needs to go on or to settle, and its change can be the one that took the part out.
- Rejected: a list of talks beside the page. The chat holds what the tab sent, and the pins what was said about parts by everyone.

### The offer of the draft is pressed in the list

- Decision: the box of an offer of an answer is used as it is, with its rest before a press. The press is a request of the tab like one of the chat, and the list and the chat both show how it stands.
- `되돌리기` is not in the bar while the server works on the site. Reason: what is being written cannot be taken back from the draft.
- The questions of the work go on after one that got no answer. Reason: the server works on, and without a further answer the list would show a work that never ends.

### `처음 화면 보기` belongs to its tab

- Reason: it is how one person looks at one page. The draft is the state of the site, and is drawn in each tab with pebble on.

### A tooltip covers the name of a tool

- Decision: where the tooltip of a part close over the bar and the name of a button of the bar meet, the tooltip is drawn over the name.
- Reason: the words in the field are what the person is writing. The label of the button tells the same name, and the pointer shows it again when no tooltip stands there.

### `seen` holds no typed value

- Decision: the values of fields are left out, also where the page writes them into an attribute, and hidden elements are left out.
- Reason: what the person types into the page is not what they send to the server. The server changes the design, for which it needs neither.

### Each cause has a sentence

- Decision: a server that is not reached, one that is late, an answer that cannot be read, an access that is off, a sign-in, a refusal, a failure of the server and a replaced pebble are told apart, in the tooltip, the chat, the list and the hint.
- Reason: each has another thing to do for the person, and a sentence that names the wrong one sends them to look at what works.

### The bounds of what is told

- Decision: 60 elements, 100 texts, 12 images and 60 products at most, each picked by its nearness to the part, or by its order in the page. Then whole ones are left out from the end until the body has 4,000,000 bytes.
- Reason: a model reads them, and the parts far from the picked one say little about it.

## Scenario review

65 requirements were searched. The search returned 181 clauses, 48 clauses that were not shown or shown in part, and 14 behaviors.

A second run searched the requirement `Each tool shows its name` alone: 3 clauses, 0 clauses that were not shown, 2 behaviors.

Ended: 2026-12-29T06:12:23Z

Ended: 2026-12-29T08:40:13Z

Cut:

- bar, `The bar holds the tools`: the name that a button shows became `Each tool shows its name`, with a scenario of its own, because two behaviors stood in one requirement.
- bar, `The person sees what is not on the site`: the three ways to close the list became the scenario `The list is closed`, and the sentence that names Escape went, because `picking` holds it and a scenario showed two alternatives.
- bar, `The steps of the work on the site are seen`: the questions of every 2 seconds became `pebble follows the work on the site`, because two behaviors stood in one requirement.
- bar, `The bar and the list are usable in each window and mode`: the rules of the page and of the draft became `The bar and the page keep their looks`, because two behaviors stood in one requirement.
- bar, `The page is used as usual while no tool points`: the scenario `The tool after a load` was written, because the clause on a load had none.
- pins, `A talk leaves a pin at its part`: the place of a pin became `A pin stays at its place`, with the scenario `A part that the draft took out`, because two behaviors stood in one requirement and nothing settled an alternative.
- pins, `The person goes on while the server works`: the looks of a pin and the hint became `A pin shows the work and a new answer`, with the scenario `An answer after the pick ended`, because two behaviors stood in one requirement.
- drawing, `A change shows at once`: the question for the draft became `The draft is asked for when pebble is turned on`, and the product became `A product is changed wherever it stands`, because three behaviors stood in one requirement.
- bar and pins: "The line over the bar" became "the hint", because `picking` calls it so.

Added:

| The clause that no scenario showed, or the behavior that every scenario passed | The sentence that forbids the behavior | What shows or rejects it now |
| --- | --- | --- |
| The question for the draft at a load | | `The draft changed while the page was loaded` |
| A product in each list | | `A change of a product` |
| Several patterns of a state | | `A look of one kind of page` |
| A value that holds a declaration more | | `Values that hold more than one thing` |
| The count of what was left out is said once | | `States that cannot be read` |
| A text, an address and sheets that the page writes again are not seen | | `A page that writes over the draft` |
| Another server, and each page | | `Another server is connected`, `The server is cleared` |
| The name and the place of the bar | | `A draft with changes` |
| Each other tool on the first page | | `Another tool on the first page` |
| The newest change that is not on the site | | `Two changes, one after the other` |
| The part and the person of a change | | `Changes in the list` |
| The text of the offer, its rest, and each cause at its press | | `The press of the offer`, `A press that is not carried out` |
| The offer to go on | | `A work that stopped` |
| The 2 seconds | | `A work that goes on and ends` |
| A failed press of `해결` | | `A talk that could not be settled` |
| The two tools at a page of no site | | `A page of another site` |
| The size of a button, light and dark, each state of a button | | `Light and dark in a narrow window` |
| The hint beside the rules of the page | | `A page with rules for every element beside the bar` |
| The keyboard at the hint and the list, and Space | | `No pointer at the bar` |
| The page moves the part, the draft makes it larger, the part is hidden, the corner | | `The part moves`, `A part that the page took out`, `A part that the draft took out` |
| The empty field with the focus | | `More words in a talk` |
| Another pin and the end of the pick while the server works | | `Another talk while the server works` |
| The names `작업 중` and `새 답` | | `An answer after the pick ended` |
| The sentence of the question for the access, and a cleared address | | `The access is given`, `The question after the address was cleared` |
| A tab with pebble off beside the script of the load | | `A tab with pebble off while the worker does not answer` |
| `kept` and `seen` with a pebble and a server of 1.0 | | `The version of the document` |
| The conversations of the chat and of the parts | | `The parts and the chat with a draft` |
| The products of a part, what the chat tells of the page, and hidden elements | "`seen` SHALL hold nothing that is hidden" | `Words about a product in a list`, `Words about the page as a whole`, `What is hidden and what is typed` |
| Texts and images that are left out, and the rest | | `A page that is larger than a request may be` |
| `POST`, JSON and no redirect | | `Each new request`, `A redirect of the question for the draft` |
| The pointer over the bar, the list and a pin | | `The pointer over the bar, the list and a pin` |
| Escape closes the list after the pick and before the tool | | `Escape with the list open` |
| The sentence of the hint | | `Before and after a pick` |
| The answer on another page | | `A draft with the answer` |
| pebble overrides `!important` in the attribute `style` | "in the attribute `style` of an element SHALL stay" | `A look in the attribute of an element` |
| One pin lies over another | "they SHALL stand side by side" | `Three talks at one point` |
| The document holds no field of a drawing | | `The version of the document` |
| The name of a tool takes a press that is for the page under it | "SHALL take no pointer" | `A press at the name of a tool` |
| The name of a tool is drawn over the words or over `보내기` of a tooltip | "It SHALL cover nothing of the hint, of the list and of a tooltip" | `A tooltip over the place of a name` |

Asked:

- none of a team member. The run that wrote this unit is handed its decisions, and settles what they leave open by an entry of this design, which its report names: the page of a change without `pages` (`The page of a change is its path`); a selector by the address of an image (`A selector is read in a copy of the original tree`); the tool that is turned off beside written words, and the hint without a tool (`The tool to pick is off after a load`); the first page in one tab (`처음 화면 보기` belongs to its tab); a question of the work that got no answer (`The offer of the draft is pressed in the list`); the way back to an address (`pebble stays on for the tab and the address`); typed values (`seen` holds no typed value); and what is left out of the page as a whole (`The bounds of what is told`). That the field is empty after `changed` with a draft, and that no load is offered when that draft cannot be read, follow from the reason of `A change that is drawn needs no load`: the words did what they asked for, and a load would show nothing.
- Their scenarios: `A look of one kind of page`, `A look of an image that has another address`, `The tool is put away beside written words`, `No tool in the hand`, `Before and after`, `A work that goes on and ends`, `Another address and back`, `What is hidden and what is typed`, `A page that is larger than a request may be`, `A draft with the answer`, `A draft of another shape`.

Dropped:

- That the pin stands at its point, and that words about a part have a conversation of their own: `The part moves` and `Two parts, and more words about the second` show them.
- That a button that moved, was covered or got its key elsewhere takes no press in the list: the scenarios of `offers` show it for the one box that the list uses too, and `The press of the offer` shows that the list has its rest.

Three sentences that spoke against each other were read and changed: the hint for an answer that was not seen holds for a server without a draft, a look of the page in a cascade layer is left as `proposal.md` says, and the field of a talk keeps words that were not sent.

Not searched: each scenario and each sentence that this sorting added.

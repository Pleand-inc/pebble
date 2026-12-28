# Design

## Context

The repository holds its checks and no code. What was read before this design: of the team's notes on fields, those on Chrome extensions, on editing a page in place and on web annotation; of its notes on design, the levels code, screen, web, layout and content.

Facts that were seen on 2026-12-28, with an extension that was thrown away, in a Chrome for Testing 152.0.7977.75 without a window, driven by Puppeteer 26.3.0:

- A press of the action, sent with the command `Extensions.triggerAction`, let `scripting.executeScript` run a file in the page with the permissions `activeTab` and `scripting` alone. On `chrome://version` the call was refused with `Cannot access a chrome:// URL`.
- The mark and the title that the action got for one tab were gone after that tab opened another page.
- A global variable of the script was still there when the file ran a second time in the same page.
- A style sheet made with `new CSSStyleSheet()` and given to a shadow root applied on a page whose policy was `default-src 'none'` with no source of styles.
- When the pointer went from the page into a frame of another site, the page got no event at all, and a click there went to the frame.
- A disabled button got `pointerdown` and `pointerup`, and neither `mousedown`, `mouseup` nor `click`.
- After a scroll under a pointer at rest, the page got a `pointerover` for the part that was then under the pointer.
- An interface that stood inside an open modal dialog of the page took clicks and keys.
- `isComposing` of a `keydown` was true while a Korean letter was being composed.
- The page got `beforeinput` and `input` events, with the letters, from a field inside a closed shadow root.

## Goals / Non-Goals

Goals:

- The person says "this part" with the pointer, a finger or the keyboard, and writes what to change at that part.
- The page works as before once pebble is off, and gets nothing of what the person does with pebble.

Non-goals:

- Each thing that the proposal names under what this does not do.
- A guard against a page that wants to deceive the person. A page can cover or hide what stands in it. Here it could gain nothing, since nothing is sent; the unit that sends has to weigh it.

## The parts

| Module | What it does |
| --- | --- |
| `src/background.ts` | At a press of the action it runs `page.js` in the tab, and marks the action when the browser refuses |
| `src/page.ts` | Turns pebble on in the page, or off when it is on |
| `src/pebble.ts` | Holds which part is pointed at and which is picked, and says what each step of the person changes |
| `src/events-of-the-page.ts` | Listens at the window, keeps the events of pebble from the page and the presses of the person from it, and names the step that each stands for |
| `src/layer.ts` | The element that pebble puts into the page, with the outlines, the hint and the cover of each frame |
| `src/tooltip.ts` | The field, the button and the sentence |
| `src/boxes.ts` | Where the tooltip stands, from the sizes of the window and the tooltip and the box of the part, and what of a box is inside the window |
| `src/frames.ts` | Which elements of a page are frames |
| `src/words.ts` | Every text that a person reads, but for the description of the manifest |
| `src/look.css` | The look of all of it |
| `scripts/build-the-extension.ts` | Builds the extension into a folder that it is given. `scripts/build.ts` gives it `dist`, and the tests a temporary folder |
| `scripts/browser-of-the-tests.ts` | Which Chrome the tests start. `scripts/install-the-browser.ts` downloads it |

`page.ts` starts `pebble.ts`, which knows the layer and the events. Neither of those knows `pebble.ts`: the events call the three steps that it hands to them.

## Decisions

### The page itself holds whether pebble is on

- `page.js` leaves the function that turns pebble off in a global variable of the isolated world of the extension, and calls it when it runs again.
- Reason: the state ends with the page that it is about, so no record can say "on" for a page that was loaded again. The service worker loses its variables when it ends, so it could not hold the state either.
- Rejected: a record in `chrome.storage.session`. It would need a permission more, and each load, crash and Escape would have to be told to it.
- Cost: when Chrome loads the extension anew while pebble is on in a page, the old script stays in that page until the page is loaded again. The new one does not know of it.

### pebble reaches a page only by the press of its action

- The manifest asks for `activeTab` and `scripting`, and the action has no popup and no side panel, because Chrome grants `activeTab` at the press of such an action alone.
- Reason: the person sees no warning when they install it, and pebble cannot read a page where they did not press.
- Cost: pebble is off after each load of a page, also within one site.

### Everything stands in one element with a closed shadow root, as a manual popover

- The element is put at the end of the root element of the page, not of its body, and is shown with `showPopover()`. Its properties are set with `!important` in `:host`, which wins over an `!important` of the page.
- The style sheet is made with `new CSSStyleSheet()`, so no policy of the page speaks of it.
- While nothing is picked, the popover is shown anew at each new part under the pointer, so that it stands above a popover that the page opened later.
- Reason: the top layer needs no contest of `z-index`, and the style sheet of the page does not reach into the shadow root.
- Rejected: a frame with a page of the extension. The page could not get a key of it at all, but the outlines would need a second element in the page, and the files of the frame would have to be opened to every site.

### The events are taken at the window, in the capturing phase

- One list of kinds of events is kept from the page when the event belongs to pebble. A second list, the presses of the main button and the touches, is kept from the page while pebble is on, and their usual effect with it.
- Reason: the page mostly listens at its elements and at its document, which come later. A listener of the page at its window that was there before pebble gets the event first, and nothing that is added later can change that.
- Only events that the browser marks as made by a person count. A click that a script of the page makes goes on.
- Rejected: a cover over the whole page that takes every pointer event. It would stop a menu that the page opens under the pointer, and the scrolling of an area inside the page.

### The part is picked at `pointerup`

- Reason: a disabled button gets no `click`, and a sold-out product often shows one. What is outlined when the button goes up is what is picked, also when the button went down over another part.

### Each frame gets a cover while pebble is on

- Over each frame of the page lies a transparent box that takes the pointer. The part is then the first element at that point that is not pebble's, so a label that the page draws over the frame is still found.
- Reason: a page gets no event while the pointer is over a frame of another site, and a click there would work the frame.
- Cost: while pebble is on, the wheel over a frame scrolls the page and not the frame. A frame inside a shadow root gets no cover.

### The boxes are read at each frame of the animation

- While pebble is on, a callback of `requestAnimationFrame` reads the boxes of the pointed part, of the picked part and of the frames, and places the outlines and the tooltip.
- Reason: one thing covers the scrolling of the page and of an area in it, a change of the window, a load of an image and an animation. Listeners for scroll and size miss a part that something else pushes away.
- Rejected: anchor positioning of CSS. The part would have to carry a property that pebble wrote into it.
- Cost: one callback a frame while pebble is on. It stops when pebble is off, and the browser calls none in a tab that is not shown.

### Enter picks what is outlined, and a focus outlines

- The keyboard has one rule with the pointer: what is outlined is picked. Tab moves the focus of the page, and the focused element is outlined.
- Cost: an element that cannot get the focus, such as a paragraph, cannot be reached with the keyboard.

### Escape goes back by one step

- From a tooltip to pointing, and from pointing to off. The hint says the second.
- The hint is there because the outline alone does not show that pebble is on before the pointer moves over the page, and nothing else says how to leave.

### Another pick takes the words along

- Reason: a person who hit the wrong part corrects the part and not the words.
- Rejected: an empty field at each pick. The words would be lost at a slip of the hand.

### The interface stands inside what the page shows above itself

- When the part stands in a modal dialog or in a popover of the page, the element of pebble is moved into that dialog or popover.
- Reason: beside a modal dialog all else is inert, and a popover that closes at a press outside of it would close at a press in the tooltip.
- Cost: a press on a part outside of such a popover still closes it. The browser does that itself, and no script can hold it back.

### The page is not told that the focus goes to the tooltip

- The events by which an element of the page loses the focus to the tooltip, and gets it back, are kept from the page.
- Reason: a list of suggestions that the page takes out when its search field loses the focus would go at the pick of one of its entries.
- Cost: a style that the page ties to `:focus-within` still changes.

### Enter in the field is a new line

- Reason: what to change can take more than one sentence, and an Enter that ends the composition of a Korean letter must not send half of it. The button sends.
- Rejected: Enter sends and Shift with Enter breaks the line, as in many chats. The field here is for a request that is written once.

### Tab leads out of the tooltip into the page

- The tooltip is not a modal dialog: the page stays there for the pointer and for the keyboard, so another part can be picked with either.

### An outline ends at the edge of the window

- Reason: a part that is wider and higher than the window would else have its lines outside of it, and the person would see none.

### Keys inside a frame are left there

- A page gets no key that is pressed inside a frame. Taking the focus out of the frame would change what the person was doing in it.
- Cost: Escape does nothing while the focus is inside a frame. The action turns pebble off.

### The place of the sentence is kept free

- The sentence stands beside the button in a row that has room for two lines, so nothing moves when it comes.

### A press on a page that is refused is told at the action

- Reason: pebble has no other place there, and a press that does nothing looks like a fault.
- The title says that pebble did not turn on, and not that it cannot. Chrome also refuses a press that comes while a page opens: the grant of `activeTab` goes with the page before, and pebble cannot tell this refusal from that of a page of the browser. The next press gets a new grant.
- Rejected: to ask again after a refusal. Four more calls within about 600 milliseconds of a refused one were refused as well, in each of the five records of it that were read, while a second press worked.
- On the runner of GitHub, 12 of 800 presses that a test made right after the load of a page were refused in this way. So the tests press again where the action shows the mark, up to five times.

### The outline has a light and a dark line

- White beside `#1e3a8a`, whose contrast is 10.4 to 1. Of two lines with a contrast of 9 to 1 or more, one has 3 to 1 against any color.

### The tests load the extension into a real Chrome

- Most of what is promised rests on the browser: the top layer, inert parts, frames, the grant of `activeTab`. The tests start a Chrome for Testing of a version that the repository names, build the extension into a temporary folder and load it from there with a profile of their own in it. macOS asks the person at the computer before a browser reads a folder under Documents, so nothing is loaded from the checkout.
- The contrast is computed from the colors that the browser gives for the built style, so that a change of the style sheet is seen.
- `test/scenarios.test.ts` holds each scenario of the specs against one test of its name.

### The oldest Chrome that takes it is 123

- `light-dark()` came with it, by the documents; the popover API came in 114. No version before 152 was run.

### The checks

- `pnpm run check` runs every check, and the workflow of a pull request runs that script and no other, so that a check that is added to the script is run in both places.
- The settings of Oxlint and Oxfmt are those of `code-checks`.
- Before the checks the workflow lifts the limit that Ubuntu 24.04 sets on the namespaces of a program that it has no profile for. A Chrome that was downloaded ends at its start under that limit. Rejected: to start it with `--no-sandbox`, because the tests would then run another browser than the person has.

## Scenario review

31 requirements with 61 scenarios were searched. The search returned 83 clauses, 15 clauses that were not shown or shown in part, and 22 behaviors.

Ended: 2026-12-28T13:16:02Z

Cut:

- `One tooltip stands at the picked part` was split: that the words go along to another part became a requirement of its own, because it is a second behavior.
- `The tooltip stays at its part` was split: what happens when the part leaves the page became `The tooltip outlives its part`, with a scenario for a part that the page hides.
- `The tooltip stands above the page` was split: that the tooltip comes back became `The page cannot lose the tooltip`, with two scenarios.
- `A sentence of the tooltip moves nothing and goes when it no longer holds` was split into two, and a scenario was written for the end of the pick.

Added:

| The clause that no scenario showed, or the behavior that every scenario passed | The sentence that forbids the behavior | What shows or rejects it now |
| --- | --- | --- |
| A press in one tab turns pebble off in another | "A press SHALL change nothing in another tab" | `A press on a page`, `A second press` |
| Off scrolls the page to the field that gets the focus back | "without a scroll of the page" | `Turned off while a tooltip stands` |
| pebble was on in the tab where another page is opened | | `The page is loaded again` |
| The mark of the action stays until another page is opened | | `Another page after a refused one` |
| The outline of a picked part follows a scroll | | `The page scrolls after a pick` |
| The two lines lie side by side | | `Every shade of the page` |
| A part larger than the window has no line inside it | "Where a part goes beyond an edge of the window, the outline SHALL stand at that edge" | `A part larger than the window` |
| The focus does not go to the part | | `A link that the page listens to` |
| The page does not get the tap of a finger | | `A tap of a finger` |
| A press that ends over another part selects text and picks nothing | "SHALL pick the second, and SHALL select no text and drag nothing" | `A press that ends over another part` |
| Every event of another button reaches the page, the middle one too | | `The secondary button and the middle button` |
| Space presses a button of the page | "Enter, and Space where it would press the element, SHALL pick the outlined part" | `Space on a button` |
| A part over a frame is outlined | | `A part over a frame` |
| Keys inside a frame go to its document | "its keys SHALL go to the document inside the frame" | `A field inside a frame` |
| Enter opens a link that had the focus before pebble was turned on | "An element of the page that has the focus when pebble is turned on" | `A link that has the focus before` |
| A listener of the page gets the Escape | | `Escape while a tooltip stands`, `Escape while nothing is picked` |
| Escape in a composition in a field of the page | | `Escape while a letter is composed` |
| One long press of Escape goes back by two steps | "one that a key held down repeats, SHALL do neither" | `Escape held down` |
| The hint is at the lower edge, and fits a narrow window | "whole in a window of 320 pixels too" | `The place of the hint` |
| The hint has a low contrast | "The tooltip and the hint SHALL be light or dark" | `Light and dark` |
| A click on the picked part empties the field | "the same part again included" | `The same part is picked again` |
| Tab stays inside the tooltip | | `Another part is picked with the keyboard` |
| The tooltip follows a change of the window | | `The window changes its size` |
| The tooltip stays away from a part that is shown again | "When the same element is shown again" | `The page hides the part and shows it again` |
| 8 pixels from each edge | | the scenarios of `The tooltip is inside the window` |
| The button is outside a window lower than the tooltip | "what does not fit SHALL be reached by scrolling inside it" | `A window lower than the tooltip` |
| The page takes the picked part out because its field lost the focus | "SHALL not be told that the focus goes to the tooltip or comes from it" | `A list that closes when its field loses the focus` |
| Enter in the field picks what is outlined, or sends | "SHALL begin a new line, and SHALL send nothing and pick nothing" | `Enter while the pointer rests on another part`, `Enter while a letter is composed` |
| The hint is drawn above the page | | `A popover that the page opened later` |
| A press in the tooltip closes a popover of the page | "SHALL be usable while the page shows a modal dialog or a popover" | `A popover that closes at a press outside of it` |
| Nothing shows which of the field and the button has the focus | "SHALL each show with a line around them that they have the focus" | `From the field to the button` |
| The sentence for an empty field is not told by a screen reader | "with the role `status`" | `An empty field and a field of spaces` |
| A fault of syntax leaves the folder half written | "When a script of the extension cannot be built" | `A script with a fault of syntax` |
| Another key of the manifest names a host | "no file that a page may load" | `The manifest of the built folder` |

Asked:

- none. The behaviors on which nothing was written are details of the interaction, which were left to this design. Each is settled by an entry of the Decisions above or by the sentence in the table.

Dropped:

- none

Not searched: the scenarios and the sentences of the table above, and `Another page opens at the press`, which was written after the first run on the runner of GitHub showed that refusal.

## The questions of the levels

| Question | Answer |
| --- | --- |
| Code: is the responsibility of a module clear? | The table of the parts. `boxes.ts` takes sizes and boxes and gives boxes and places, and touches no page |
| Code: are external values kept apart? | The page is what comes from outside. pebble reads of it boxes, the focus and which element is where, and no text |
| Architecture: who owns each piece of data? | The page of one tab owns whether pebble is on, what is picked and the words. Nothing is kept beyond it |
| Architecture: how far does a partial failure reach? | A page that refuses pebble is told at the action. A page that takes the interface out gets it back at the next frame |
| Screen: do the state and the actions match? | Off, pointing and picked. The hint tells pointing, the tooltip tells picked |
| Screen: does a change of state move only what was asked? | The outlines, the hint and the tooltip stand in the top layer and move nothing of the page. The sentence has its room before it comes |
| Screen: do transitions hand over input? | The field gets the focus at a pick, and the element of the page gets it back at the end |
| Web: contrast, size of a target, text | 4.5 to 1 in both modes, a button of 36 pixels in height, a field with text of 16 pixels |
| Web: pointer, finger and keyboard | Each picks. The keyboard reaches what can get the focus |
| Layout: the narrowest window | 320 pixels wide, where the tooltip leaves 8 pixels at each side |
| Content | Sentences end in 해요체, the button is the name of the act, and the sentence of a failure says what happened |

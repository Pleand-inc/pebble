# Proposal

## Why

A change that a person asks for shows only after the server wrote it to the site and the page is loaded again. So each try is a write, and the person sees the change late, or at an address of its own.

A server can keep the changes as a draft instead, and write them when the person says so. pebble cannot show such a draft: it knows the words of an answer and nothing of what they changed. It cannot say either which changes wait, take one back, or lead back to what was said about a part of the page.

pebble also says that the server was not reached when the server was only late.

## What Changes

- A server can give pebble the draft of the site of a page: the changes, the talks about parts of the page, and what puts the changes on the site. pebble draws the changes over the open page while it is on. With pebble off the page is the original.
- A change shows at once, without a load of the page. The newest change wins over each older one and over the page, and the draft stands when a script of the page draws a part anew.
- pebble asks for the access to the address of a page when the person first turns it on there, for a server that keeps a draft. With the access, pebble stays on in the tab when the page is loaded again and on other pages of the address, and the original is not seen before the draft. Without it pebble works as before, and is off after a load.
- In place of the hint, a bar of tools stands at the lower edge of the page: `의견 남기기`, which is the tooltip, `화면 전체에 말하기`, which is the chat, `처음 화면 보기`, `되돌리기` and `반영`. While `의견 남기기` is off, the page takes each press as without pebble.
- `반영` lists the changes that are not on the site, and shows the offer of the server that puts them there, with the steps of that work.
- Each talk about a part of the page leaves a pin at that part, which opens the talk again.
- With words, such a server gets what the page shows at the part, or on the whole page: the elements with their looks, the texts, the images and the products, so that it can name what it changes.
- An answer that does not come in time is told as such, and not as a server that cannot be reached.
- `docs/protocol.md` becomes version 1.2. It says what each pair of a pebble and a server of 1.0, 1.1 and 1.2 does. It holds the fields of a drawing and of a picture, which pebble does not send yet.

What this does not do:

- pebble writes nothing to a site, and does not know whether a change is on it. The server says so.
- pebble makes no element and takes no markup from a server. It changes looks, texts, addresses of images and the places of elements that the page has, and takes elements out.
- pebble does not draw a change that the server says is on the site. The page shows it.
- A state that pebble cannot read is left out and counted, and the others are drawn.
- A look that the page sets with `!important` in the attribute `style` of an element, or in a cascade layer of its own, stays as the page set it.
- pebble draws nothing in a frame and nothing in a shadow root of the page.
- The products are found in the markup that the shops of cafe24 write, and in no other.
- The person cannot draw on the page with a pen, and no picture of the page is sent.

## Who it is for

Any person who changes a site with a server that keeps the changes as a draft, and anyone who builds such a server.

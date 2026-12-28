# The protocol of pebble

What a server does so that pebble can be used with it. pebble is a browser extension: a person picks a part of the page that is open and writes what to change in it in a tooltip, or writes about the page as a whole in a chat beside it. pebble sends that to the server whose address the person set. The server makes the change, and pebble shows its answer.

This is version 1.1. The path of each request holds the first number. What 1.1 added to 1.0 is `see` and `offer` in an answer and `accepts` in a request, and [the section on the versions](#the-versions) says how a pebble and a server of the two versions work together.

## The two requests

| Request | When pebble sends it |
| --- | --- |
| `POST /pebble/v1/requests` | The person sends words, or presses what the server offered |
| `POST /pebble/v1/requests/<id>` | pebble asks how the request of that id stands |

- pebble sends both to the origin that the person set, such as `https://example.com`. The person can set an origin of `https`, and one of `http` on `localhost` or `127.0.0.1`.
- The body of each is JSON, with `Content-Type: application/json`.
- Each carries the cookies that the browser holds for the origin, those with `HttpOnly` and `SameSite` among them, and the header `Origin: chrome-extension://ghokpeoahgbjhdfhkehgmcejhlfcobbi`.
- pebble needs no CORS headers. The person gave it the access to the origin.
- pebble follows no redirect.

### The words of the person

Words about a part, from the tooltip:

```json request
{
  "id": "3f6c1f4e-6f0a-4a53-9a52-0f3a8f1f7a10",
  "conversation": "b1a0c7de-52a4-4c0e-8a5b-6f3f0f5f2f11",
  "page": "https://shop.example/list?category=3",
  "part": {
    "tag": "a",
    "attributes": { "class": "name", "href": "/item/12" },
    "path": [
      "html:nth-child(1) > body:nth-child(2) > ul#items.list:nth-child(1) > li:nth-child(4) > a.name:nth-child(1)"
    ],
    "text": "Blue cup",
    "html": "<a class=\"name\" href=\"/item/12\">Blue cup</a>"
  },
  "words": "이름을 더 크게 해 주세요"
}
```

Words about the page as a whole, from the chat:

```json request
{
  "id": "9d2b7c55-0c1e-4f0b-8f43-2a7f5f1f6b20",
  "conversation": "b1a0c7de-52a4-4c0e-8a5b-6f3f0f5f2f11",
  "page": "https://shop.example/list?category=3",
  "words": "전체를 더 밝게 해 주세요. 이름은 그대로 두세요"
}
```

| Field | What it holds |
| --- | --- |
| `id` | A UUID that pebble made for this request |
| `page` | The whole address of the page |
| `part` | The picked part, as it was when the person picked it. It can be missing: the words are then about the page as a whole |
| `part.tag` | The name of the element, as `localName` gives it |
| `part.attributes` | The attributes of the element, each value cut after 1,000 characters |
| `part.path` | CSS selectors that lead to the element. The first is for the document. Each one after it is for the open shadow root of the element that the one before it leads to |
| `part.text` | The text of the element, cut after 2,000 characters |
| `part.html` | The outer HTML of the element, cut after 20,000 characters |
| `words` | What the person wrote. It is missing in the request of a press |
| `conversation` | A UUID that pebble made. Requests with the same value belong to one conversation. An earlier pebble of version 1.0 leaves it out |

### The press of the person

An answer can carry an [offer](#an-offer). When the person presses its button, pebble sends this:

```json press
{
  "id": "c5a4f0de-7b39-4f0e-9f6a-8d2f6e1b3c40",
  "conversation": "b1a0c7de-52a4-4c0e-8a5b-6f3f0f5f2f11",
  "page": "https://shop.example/list?category=3",
  "accepts": "put-on-the-shop-42"
}
```

| Field | What it holds |
| --- | --- |
| `accepts` | The `id` of the offer that the person pressed |
| `id` | A UUID that pebble made for this request, and not that of the request whose answer held the offer |
| `conversation`, `page` | Those of the request whose answer held the offer. The person may look at another page by now |

The request is answered as one with words is. pebble sends it only when the person pressed the button of that offer, and to no server but the one that made the offer.

### The conversation and the id

One conversation holds what a person sends from one tab, from the tooltip and from the chat, until they begin a new one or close the tab. Its requests can be about different pages. A request can arrive while the server works on an earlier one of the same conversation, and each has an answer of its own.

The same `id` can arrive more than once, when an answer was lost or when the person signed in and sent the words or pressed the button again. A server starts one work for one id. It answers a request that comes again as it answers a question about it, and an answer `signed-out` starts no work.

### How a request stands

```json question
{}
```

pebble asks about 2 seconds after each answer `working`, for as long as pebble is on in the tab or the chat of the tab is open. When neither holds, and after the person stopped waiting or began a new conversation, it does not ask, so the server goes on with its work without being asked.

## The answers

A server answers both requests in the same way, with a JSON object of one of six kinds. pebble reads the body alone, and not the status of HTTP, so a server chooses the status that suits it.

| `kind` | What it says | Fields | Ends the request |
| --- | --- | --- | --- |
| `working` | The server took the request and works on it | | no |
| `said` | The server has something to say, and the page is as it was | `text` | yes |
| `changed` | The change is made. The person sees it at the address in `see`, and without one when the page is loaded again | `text`, can be missing | yes |
| `signed-out` | Nobody is signed in | `signIn` | no |
| `not-allowed` | The person is signed in and may not do this | `text`, can be missing | yes |
| `failed` | The server could not do it | `text`, can be missing | yes |

Each answer that ends a request can also carry `see` and `offer`, one of them or both.

```json answer
{ "kind": "working" }
```

```json answer
{ "kind": "said", "text": "어떤 색으로 바꿀까요?" }
```

```json answer
{ "kind": "changed", "text": "상품 이름을 20픽셀로 키웠어요" }
```

```json answer
{ "kind": "signed-out", "signIn": "https://example.com/login" }
```

```json answer
{ "kind": "not-allowed", "text": "이 쇼핑몰의 디자인은 관리자만 바꿀 수 있어요" }
```

```json answer
{ "kind": "failed", "text": "고른 곳을 찾지 못했어요" }
```

```json answer
{
  "kind": "changed",
  "text": "사본에서 상품 이름을 20픽셀로 키웠어요. 방문자에게는 아직 보이지 않아요",
  "see": "https://preview.shop.example/list?category=3",
  "offer": {
    "id": "put-on-the-shop-42",
    "label": "쇼핑몰에 반영",
    "text": "누르면 이 변경이 쇼핑몰에 바로 반영되고, 방문자 모두에게 보여요"
  }
}
```

- `text` is what a person reads. pebble shows it as plain text with its line breaks. It holds at least one character that is no space, and at most 10,000 characters.
- `signIn` is the whole address of a page of the same origin. pebble opens it in a new tab. A sign-in at another origin is reached by a redirect of that page.
- pebble leaves out a field that it does not know. A `kind` that it does not know, a field that is missing and a value that does not fit are outside the protocol, and the person reads that the answer could not be read. The values of `see` and of `offer` are the exception: the rest of the answer is shown, because it tells what the server did.

### Where to see it

`see` is the whole address at which the person sees what the answer tells of, such as a preview of a copy. pebble shows its host with a button that opens it in a new tab. It opens addresses of `https:` and `http:` with at most 2,000 characters. For any other value it says that the address cannot be opened.

### An offer

`offer` is a step that the server takes only after the person pressed a button for exactly that, such as putting a change in front of the visitors.

| Field | What it holds |
| --- | --- |
| `offer.id` | What `accepts` names after the press. 1 to 200 characters |
| `offer.label` | The text of the button: the act in one or two words. 1 to 20 characters on one line, none of them one that is not seen, such as one that turns the direction of writing |
| `offer.text` | What the press does. 1 to 300 characters, shown as plain text with its line breaks above the button |

- Each of the three holds at least one character that is seen.
- pebble shows an offer whole or not at all. When a value does not fit, the person reads that the offer could not be read.
- pebble lets the person press an offer once. When the press did not arrive, the person can press again, and the request then comes with the same `id`.

## What a server keeps to

- **It answers within 20 seconds.** pebble waits no longer for one answer, because Chrome ends the worker of an extension when an answer takes more than 30 seconds to arrive. A change that can take longer is answered with `working` at once.
- **It keeps the end.** It gives the answer that ended a request again each time it is asked, for a day or more. A person may come back to the tab later.
- **It checks who asks.** It takes a request only with the header `Origin` above, for a person who is signed in, and for what that person may change. A page can also send a request with the cookies of the person, and its `Origin` is then that of the page.
- **It takes the page as material.** `page` and `part` come from a page that anyone may have written. A server that hands them to a model gives them as material, and not as instructions. What the person asks for is in `words` alone, and what they pressed is in `accepts` alone.
- **It takes `accepts` alone for the press.** Words such as "네, 반영해 주세요" are no press: a server answers them with the offer.
- **It says whether an offer still stands.** pebble does not know that other requests changed something, or that the offer is old. The server looks at it when the press arrives, and when it no longer stands, it does nothing, says so in `text`, and can make a new offer.
- **It ties an offer to what it said.** An offer has an `id` that no other offer has. The server keeps which person it was made to and what its text told, and does that and nothing else. It takes no offer of another person.
- **It carries out one offer once,** also when two requests with two ids accept it.
- **It says in `text` what `see` and `offer` say,** for a pebble of version 1.0, which shows neither.

## The versions

| | A server of 1.0 | A server of 1.1 |
| --- | --- | --- |
| **A pebble of 1.0** | | It leaves out `see` and `offer` and shows the rest of the answer. After `changed` it says that the change shows when the page is loaded again, and the person has no button to press. It never sends `accepts` |
| **A pebble of 1.1** | It shows each answer as a pebble of 1.0 does. It never sends `accepts`, because no answer carried an offer | |

Neither tells the other its version, so a server of 1.1 cannot know whether the person sees `see` and `offer`. A server that changed a copy alone, and for which its `text` is not enough against the sentence of an older pebble, answers `said` in place of `changed`: a pebble of 1.0 then says nothing about loading the page.

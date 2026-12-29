# The protocol of pebble

What a server does so that pebble can be used with it. pebble is a browser extension: a person picks a part of the page that is open and writes what to change in it in a tooltip, or writes about the page as a whole in a chat beside it. pebble sends that to the server whose address the person set. The server makes the change, and pebble shows its answer.

A server can keep the changes as a draft in place of writing them to the site. pebble then draws them over the open page while it is on, and nobody else sees them.

This is version 1.2. The path of each request holds the first number. 1.1 added to 1.0 `see` and `offer` in an answer and `accepts` in a request. 1.2 added to 1.1 [the draft](#the-draft): `kept` in an answer, `seen`, `place`, `drawing` and `picture` in a request, and three requests. [The section on the versions](#the-versions) says how a pebble and a server of the three versions work together.

## The requests

| Request | When pebble sends it |
| --- | --- |
| `POST /pebble/v1/requests` | The person sends words, or presses what the server offered |
| `POST /pebble/v1/requests/<id>` | pebble asks how the request of that id stands |
| `POST /pebble/v1/kept` | pebble asks for the draft of the site of a page |
| `POST /pebble/v1/changes/undo` | The person takes the newest change of the draft back |
| `POST /pebble/v1/talks/settle` | The person settles a talk about a part, so that its pin goes |

A server without a draft answers the first two alone. What it answers to the other three does not matter: pebble takes each answer that this document does not name as that of a server without a draft.

- pebble sends each to the origin that the person set, such as `https://example.com`. The person can set an origin of `https`, and one of `http` on `localhost` or `127.0.0.1`.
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

One conversation holds what a person sends from one tab, from the tooltip and from the chat, until they begin a new one or close the tab. With a server that keeps a draft, that holds for the chat alone, and the words about each picked part are a conversation of their own, which is a [talk](#talks) of the draft. The requests of one conversation can be about different pages. A request can arrive while the server works on an earlier one of the same conversation, and each has an answer of its own.

The same `id` can arrive more than once, when an answer was lost or when the person signed in and sent the words or pressed the button again. A server starts one work for one id. It answers a request that comes again as it answers a question about it, and an answer `signed-out` starts no work.

### How a request stands

```json question
{}
```

pebble asks about 2 seconds after each answer `working`, for as long as pebble is on in the tab or the chat of the tab is open. When neither holds, and after the person stopped waiting or began a new conversation, it does not ask, so the server goes on with its work without being asked.

## The answers

A server answers the first two requests in the same way, with a JSON object of one of six kinds. pebble reads the body alone, and not the status of HTTP, so a server chooses the status that suits it.

| `kind` | What it says | Fields | Ends the request |
| --- | --- | --- | --- |
| `working` | The server took the request and works on it | | no |
| `said` | The server has something to say, and the page is as it was | `text` | yes |
| `changed` | The change is made. The person sees it at the address in `see`, and without one when the page is loaded again | `text`, can be missing | yes |
| `signed-out` | Nobody is signed in | `signIn` | no |
| `not-allowed` | The person is signed in and may not do this | `text`, can be missing | yes |
| `failed` | The server could not do it | `text`, can be missing | yes |

Each answer that ends a request can also carry `see`, `offer` and [`kept`](#the-draft), each of them or none.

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
- pebble leaves out a field that it does not know. A `kind` that it does not know, a field that is missing and a value that does not fit are outside the protocol, and the person reads that the answer could not be read. The values of `see`, of `offer` and of `kept` are the exception: the rest of the answer is shown, because it tells what the server did.

### Where to see it

`see` is the whole address at which the person sees what the answer tells of, such as a preview of a copy. pebble shows its host with a button that opens it in a new tab. It opens addresses of `https:` and `http:` with at most 2,000 characters. For any other value it says that the address cannot be opened. An answer with `kept` whose `see` is the address of the page of the request shows no button, since the person looks at that page.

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

## The draft

A server that keeps a draft holds the changes that are not on the site yet. pebble draws them over each page of the site that is open with pebble on, and the page is the original with pebble off.

### The question for the draft

```json kept
{ "page": "https://shop.example/list?category=3" }
```

pebble asks when it is turned on in a page and at each load over which it stays on, and 2 seconds after each answer while a [work on the site](#the-work-on-the-site) goes on. The page names the site.

The answer is of the kind `kept`, or `signed-out`, `not-allowed` or `failed` as above. `said` means that the page belongs to no site that this server can change. pebble shows its text once, and goes on as with a server without a draft.

```json draft
{
  "kind": "kept",
  "kept": {
    "revision": 12,
    "changes": [
      {
        "id": "5a0e6f0c-52f1-4a5e-8b0a-3a1f7f0f9c01",
        "conversation": "7c0d1d2e-8f55-4f3e-9c55-0f1a2b3c4d01",
        "words": "이름을 더 크게 해 주세요",
        "said": "상품 이름을 20픽셀로 키웠어요",
        "page": "https://shop.example/list?category=3",
        "name": "링크 \"Blue cup\"",
        "by": "나",
        "at": "2026-12-29T05:00:00Z",
        "merged": "2026-12-29T05:30:00Z",
        "states": [
          { "target": "look", "selector": ".name", "looks": { "font-size": "20px" }, "reach": "everywhere" }
        ]
      },
      {
        "id": "5a0e6f0c-52f1-4a5e-8b0a-3a1f7f0f9c02",
        "conversation": "7c0d1d2e-8f55-4f3e-9c55-0f1a2b3c4d02",
        "words": "위쪽을 정리해 주세요",
        "said": "제목과 사진을 바꾸고, 배너를 내리고, 안내를 뺐어요",
        "page": "https://shop.example/list?category=3",
        "name": "영역",
        "by": "다른 멤버",
        "at": "2026-12-29T06:00:00Z",
        "states": [
          { "target": "look", "selector": ".top", "looks": { "padding": "8px" }, "within": "(max-width: 600px)", "reach": "everywhere" },
          { "target": "text", "selector": "#title", "from": "Cups", "to": "컵", "reach": "everywhere" },
          { "target": "image", "selector": "#picture", "from": "/cup.png", "to": "/cups.png", "reach": "everywhere" },
          { "target": "move", "selector": "body > div:nth-child(1)", "into": "#list", "before": "#first", "reach": "page", "pages": ["/list", "/list/*"] },
          { "target": "remove", "selector": "body > p:nth-child(2)", "reach": "page", "pages": ["/list", "/list/*"] },
          { "target": "product", "number": 12, "name": "파란 컵", "price": 12900, "summary": "손에 잘 잡혀요" }
        ]
      }
    ],
    "talks": [
      {
        "conversation": "7c0d1d2e-8f55-4f3e-9c55-0f1a2b3c4d02",
        "page": "https://shop.example/list?category=3",
        "name": "영역",
        "place": { "selector": "#title", "at": { "x": 0.5, "y": 0.5 } },
        "settled": false,
        "turns": [
          {
            "id": "3f6c1f4e-6f0a-4a53-9a52-0f3a8f1f7a11",
            "words": "위쪽을 정리해 주세요",
            "by": "다른 멤버",
            "at": "2026-12-29T06:00:00Z",
            "state": "changed",
            "text": "제목과 사진을 바꾸고, 배너를 내리고, 안내를 뺐어요"
          }
        ]
      }
    ],
    "offer": {
      "id": "put-the-draft-on-the-shop-12",
      "label": "쇼핑몰에 반영",
      "text": "누르면 변경 1개가 쇼핑몰에 바로 반영되고, 방문자 모두에게 보여요"
    }
  }
}
```

| Field of `kept` | What it holds |
| --- | --- |
| `revision` | A whole number that grows with each write to the draft. pebble leaves out a draft with a smaller one than it drew |
| `changes` | The changes, the oldest first. The newest wins over each older one and over the page |
| `talks` | What was said about parts and about pages |
| `offer` | What `반영` does when it is pressed, in the shape of [an offer](#an-offer). Its press is that of an offer, with the page that is open. It is missing when nothing waits, or when the person may not do it |
| `whyNoOffer` | One sentence, when `offer` is missing although a change is not on the site |
| `merge` | The newest [work on the site](#the-work-on-the-site), when there was one |

Of these `revision`, `changes` and `talks` are always there. When one does not fit, pebble draws nothing of that `kept` and keeps the draft that it drew before.

### A change

`id`, `words`, `page` and `states` are always there. `conversation` is that of its request, `said` the text of its answer, `name` a name for the picked part, `by` who asked for it, in the words that this person is to read, and `at` the time. `merged` is there, with any value but `false` and `null`, when the change is on the site. pebble does not draw such a change, because the page shows it.

| `target` | Fields | What pebble does |
| --- | --- | --- |
| `look` | `selector`, `looks`, and `within` for a media query | Sets each property of `looks` on what the selector finds, over each rule of the page |
| `text` | `selector`, `from`, `to` | Writes `to` in place of the text `from` in the element. Runs of spaces count as one |
| `image` | `selector`, `from`, `to` | Gives the image whose `src` is `from` the address `to` |
| `move` | `selector`, `into`, and `before` | Puts the element into the one that `into` finds, before the child that `before` finds, or at the end |
| `remove` | `selector` | Takes the element out |
| `product` | `number`, and `name`, `price`, `summary`, each only when it was changed | Writes the values wherever the page shows that product in the markup of cafe24. `price` is a number |

- Each state but `product` has a `reach`. `everywhere` holds on each page of the site. `page` holds on the pages that `pages` names, a list of patterns for the path as `URLPattern` reads its `pathname`. Without `pages` it holds on the path of the page of its change alone.
- `from` is the text or the address that the page gave, as `original` in [`seen`](#what-the-page-shows) tells it, or the one that an earlier change put there. Where another one stands, pebble writes nothing.
- A selector is read in the page as it is without the draft. So `section:nth-child(3)` finds the same section after another change took the second one out, and `img[src="/cup.png"]` the same image after another change gave it another address.
- Where `into` finds several elements, each element goes into the nearest one: that in the smallest part of the page that holds both.
- pebble sets each value for itself. A value that holds more than one, such as `red; display: none`, is not taken, and `!important` is no part of a value.
- pebble leaves out a state whose `target` it does not know or that it cannot read, draws the others, and tells the person how many it left out.
- What pebble cannot win over: `!important` in the attribute `style` of an element, and `!important` in a cascade layer of the page.

### Talks

A talk is one conversation about a page. With a `place` it leaves a pin, which opens it again, until it is `settled`. The words that the person writes there come with the `conversation` and the `place` of the talk.

`conversation`, `page`, `settled` and `turns` are always there. `lines` holds the lines of a [drawing](#a-drawing-and-a-picture), and pebble does not show them yet. A turn holds the `id` of its request, its `words`, `by`, `at`, its `state`, which is `working`, `said`, `changed` or `failed`, and the `text` of its answer.

A pin stands on the page of its talk: the one with the same path, and with each name of the query of the talk at the same value.

### Taking a change back

```json undo
{
  "page": "https://shop.example/list?category=3",
  "change": "5a0e6f0c-52f1-4a5e-8b0a-3a1f7f0f9c02"
}
```

`change` is the newest change that is not on the site, as the person saw it. The server takes it back and answers with the draft after it. When another one is the newest by now, it takes nothing back and answers with the draft as it stands.

### Settling a talk

```json settle
{
  "page": "https://shop.example/list?category=3",
  "conversation": "7c0d1d2e-8f55-4f3e-9c55-0f1a2b3c4d02"
}
```

The server marks the talk as `settled` and answers with the draft. The changes of the talk stay.

### The work on the site

After the press of the offer the request itself is answered as each other one. `merge` tells the work with its steps, so that each page with pebble on can show it.

```json draft
{
  "kind": "kept",
  "kept": {
    "revision": 13,
    "changes": [],
    "talks": [],
    "merge": {
      "state": "working",
      "steps": [
        { "text": "바뀐 파일을 읽어요", "state": "done" },
        { "text": "쇼핑몰에 반영해요", "state": "working" },
        { "text": "반영된 것을 확인해요", "state": "waiting" }
      ]
    }
  }
}
```

| Field of `merge` | What it holds |
| --- | --- |
| `state` | `working`, `done` or `stopped` |
| `steps` | Each with a `text` and a `state`: `waiting`, `working`, `done` or `failed` |
| `text` | What a person reads about the work as a whole. It can be missing |
| `offer` | To go on after `stopped`, or to turn the work back after `done`. It can be missing |

### Words for a server with a draft

pebble sends the fields of this section only to a server that answered the question for the draft of that page with `kept`. A server that gets `seen` knows that the pebble draws a draft.

Words about a part:

```json request-with-a-draft
{
  "id": "3f6c1f4e-6f0a-4a53-9a52-0f3a8f1f7a12",
  "conversation": "7c0d1d2e-8f55-4f3e-9c55-0f1a2b3c4d03",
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
  "words": "이름을 더 크게 해 주세요",
  "place": {
    "selector": "#items > li:nth-child(4) > a:nth-child(1)",
    "at": { "x": 0.25, "y": 0.5 }
  },
  "seen": {
    "title": "Cups",
    "width": 1440,
    "elements": [
      {
        "number": 1,
        "selector": "#items > li:nth-child(4) > a:nth-child(1)",
        "tag": "a",
        "text": "Blue cup",
        "looks": { "color": "rgb(0, 0, 0)", "font-size": "16px", "size": "120x24" },
        "alike": { ".name": 24 }
      }
    ],
    "texts": [
      {
        "number": 1,
        "selector": "#items > li:nth-child(4) > a:nth-child(1)",
        "text": "Blue cup",
        "original": "Blue cup",
        "element": {
          "tag": "a",
          "attributes": { "class": "name", "href": "/item/12" },
          "path": [
            "html:nth-child(1) > body:nth-child(2) > ul#items.list:nth-child(1) > li:nth-child(4) > a.name:nth-child(1)"
          ],
          "text": "Blue cup",
          "html": "<a class=\"name\" href=\"/item/12\">Blue cup</a>"
        }
      }
    ],
    "images": [],
    "products": [],
    "values": [],
    "properties": { "--main-color": "#1e3a8a" },
    "lines": []
  }
}
```

Words about the page as a whole hold `seen` and neither `part` nor `place`:

```json request-with-a-draft
{
  "id": "9d2b7c55-0c1e-4f0b-8f43-2a7f5f1f6b21",
  "conversation": "b1a0c7de-52a4-4c0e-8a5b-6f3f0f5f2f11",
  "page": "https://shop.example/list?category=3",
  "words": "전체를 더 밝게 해 주세요",
  "seen": {
    "title": "Cups",
    "width": 1440,
    "elements": [],
    "texts": [],
    "images": [],
    "products": [
      { "number": 12, "name": "Blue cup", "price": 15000, "isInTheChoice": false }
    ],
    "values": [
      { "property": "color", "value": "rgb(0, 0, 0)", "count": 120, "selectors": { ".name": 24 } }
    ],
    "properties": {},
    "lines": []
  }
}
```

`place` holds a selector that leads to the part in the page as it is without the draft, and the point of the press as a share of the width and the height of the part. For a part inside a shadow root it leads to the element that holds that root, and the point is one of that element.

A body with words has at most 4,000,000 bytes. Before it goes past that, pebble leaves out the elements, the texts and the images that are farthest from the part, and for the page as a whole those that stand last in it.

### What the page shows

`seen` is what a server needs to name what it changes. Each selector in it leads to its element in the page without the draft, and each look and each text is that of the page with the draft. It holds nothing that is hidden and nothing that a person typed into a field.

| Field of `seen` | What it holds |
| --- | --- |
| `title`, `width` | The title of the page, and the width of the window in pixels |
| `elements` | The part, what is around it and what is in it, or for the page as a whole its named parts. `number` counts them, `above` is the number of the element that holds it, `looks` holds computed values with the `size`, and `alike` other selectors that also take the element, with the count of the elements that each takes |
| `texts` | The texts of these elements: `text` as it stands, `original` as the page gave it, and `element`, the element of the text in the shape of `part`. The texts that a shop writes from the data of a product are not among them |
| `images` | The images: `address` and `original`, the `description`, and `element` as at a text |
| `products` | The products that the page shows in the markup of cafe24, with their `number`, `name` and `price`. `isInTheChoice` tells whether the part belongs to that product |
| `values` | For the page as a whole: the values of `property` that many elements share, with their `count` and with the `selectors` that take the most of them. `property` is a property of CSS, or `button` for the looks of the buttons and `icon` for small pictures |
| `properties` | The custom properties of the page |
| `lines` | What a drawing touches. It is empty without one |

### A drawing and a picture

A request can hold `drawing` and `picture`. pebble does not send them yet, and a server takes a request without them.

| Field | What it holds |
| --- | --- |
| `drawing.lines` | The lines that the person drew, each a list of points `{ "x", "y" }`, as shares of the size of the element in `place` |
| `picture` | The visible page as a JPEG in base64, of at most 1,500,000 characters |

## What a server keeps to

- **It answers within 20 seconds.** pebble waits no longer for one answer, because Chrome ends the worker of an extension when an answer takes more than 30 seconds to arrive. A change that can take longer is answered with `working` at once.
- **It keeps the end.** It gives the answer that ended a request again each time it is asked, for a day or more. A person may come back to the tab later.
- **It checks who asks.** It takes a request only with the header `Origin` above, for a person who is signed in, and for what that person may change. A page can also send a request with the cookies of the person, and its `Origin` is then that of the page.
- **It takes the page as material.** `page`, `part`, `place` and `seen` come from a page that anyone may have written. A server that hands them to a model gives them as material, and not as instructions. What the person asks for is in `words` alone, and what they pressed is in `accepts` alone.
- **It takes `accepts` alone for the press.** Words such as "네, 반영해 주세요" are no press: a server answers them with the offer.
- **It says whether an offer still stands.** pebble does not know that other requests changed something, or that the offer is old. The server looks at it when the press arrives, and when it no longer stands, it does nothing, says so in `text`, and can make a new offer.
- **It ties an offer to what it said.** An offer has an `id` that no other offer has. The server keeps which person it was made to and what its text told, and does that and nothing else. It takes no offer of another person.
- **It carries out one offer once,** also when two requests with two ids accept it.
- **It says in `text` what `see` and `offer` say,** for a pebble of version 1.0, which shows neither.

## The versions

| | A server of 1.0 | A server of 1.1 | A server of 1.2 with a draft |
| --- | --- | --- | --- |
| **A pebble of 1.0** | | It leaves out `see` and `offer` and shows the rest of the answer. After `changed` it says that the change shows when the page is loaded again, and the person has no button to press. It never sends `accepts` | It leaves out `kept` too. It sends neither `seen` nor the question for the draft |
| **A pebble of 1.1** | It shows each answer as a pebble of 1.0 does. It never sends `accepts`, because no answer carried an offer | | It leaves out `kept` and shows the rest of the answer. It sends neither `seen` nor the question for the draft |
| **A pebble of 1.2** | As with a server of 1.1, without `see` and `offer` | It asks for the draft once each time that it is turned on, and gets an answer that is no `kept`. It then sends the fields of 1.1 alone, keeps one conversation for a tab, and shows each answer as a pebble of 1.1 does | It draws the draft |

A pebble that sends no `seen` draws no draft. A server of 1.2 answers its words in the way of 1.1, or says in `text` that this pebble is too old, since after `changed` that pebble would tell the person to load a page on which nothing changed.

Neither tells the other its version, so a server of 1.1 cannot know whether the person sees `see` and `offer`. A server that changed a copy alone, and for which its `text` is not enough against the sentence of an older pebble, answers `said` in place of `changed`: a pebble of 1.0 then says nothing about loading the page.

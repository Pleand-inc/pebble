## MODIFIED Requirements

### Requirement: The document and pebble say the same

Each request that pebble sends SHALL have the shape that `docs/protocol.md` gives for it, and pebble SHALL read each answer that the document gives as an example as the kind that it names, with the address, the offer and the draft that it holds. The document SHALL name its version, and SHALL say what a pebble and a server of each version before do with what a later version added.

#### Scenario: The examples of the document

- **WHEN** the examples of the document are read, words are sent from the tooltip and in the chat to a server without a draft that first answers `working`, an offer is pressed in each and the server first answers `working` too, and each example of an answer without a draft is given to pebble
- **THEN** the body of the first request of each has the fields of the example of a request of that place and no other, that of the press has those of the example of a press, that of each question is the example of a question, and each example of an answer is shown as its kind, with its address and its offer where it has one

#### Scenario: The examples of a draft

- **WHEN** a server answers with the examples of a draft, words are sent from the tooltip and in the chat, a change is taken back and a talk is settled
- **THEN** the body of each request has the fields of its example and no other, those that the document says pebble does not send yet left out, and each kind of state of the examples is drawn

#### Scenario: The version of the document

- **WHEN** the document is read
- **THEN** it says that it is version 1.2, its section on the versions names `see`, `offer`, `accepts`, `kept` and `seen` with a pebble and a server of each version, and it gives the fields of a drawing and of a picture and says that pebble does not send them yet

### Requirement: Each request says its conversation

Each request SHALL hold a `conversation`, a UUID that pebble makes. With a server without a draft, requests that are sent from one tab SHALL hold the same value, those of the tooltip and those of the chat, until the person begins a new conversation. With a server that keeps a draft, this SHALL hold for the requests of the chat alone, and the words about each part SHALL hold a value of their own. No two conversations SHALL have the same value. A request that goes out again SHALL keep the value that it had.

#### Scenario: The tooltip, the chat and another page

- **WHEN** the person sends words from the tooltip, then in the chat, opens another page of the site and sends words from the tooltip there, presses `새 대화` and sends words from both, and sends words in another tab
- **THEN** the first three requests hold one value, the next two another, and the last a third, each of them a UUID

#### Scenario: The same words after a new conversation

- **WHEN** nothing that can be read answers words of the tooltip, and the person presses `새 대화` in the chat and then `보내기` in the tooltip again
- **THEN** the second request equals the first

#### Scenario: The parts and the chat with a draft

- **WHEN** the server keeps a draft, and the person sends words twice in the chat and words about two parts
- **THEN** the two requests of the chat hold one value, and the words about each part another one

## ADDED Requirements

### Requirement: Words tell what the page shows

Words to a server that keeps a draft for the page SHALL hold `seen`: the title, the width of the window, the elements with their looks, the texts, the images and the products that are seen at the picked part, and for words of the chat those of the page as a whole, with the values that the page repeats. A text and an image SHALL hold what stands there now and what the page gave as `original`. `seen` SHALL hold nothing that is hidden and nothing that a person typed into a field. A server that did not tell a draft for the page SHALL get no field more than version 1.1 has.

#### Scenario: Words about a part that the draft changed

- **WHEN** a draft changed the color of a class, a text and an image, and the person picks the element that holds all of them and sends words
- **THEN** `seen` holds the title and the width, that element with the new color and with the count of the elements that share its class, the text with both the new and the original one, the image with both addresses, and nothing of pebble

#### Scenario: Words about the page as a whole

- **WHEN** the person sends words in the chat beside a page with products in a list, once with pebble on in the page and once after it was turned off
- **THEN** `seen` holds the title and the width, the named parts of the page, its texts and images, its products with their numbers, names and prices, and the values that it repeats with their counts both times

#### Scenario: Words about a product in a list

- **WHEN** the person picks the name of one product in a list of two and sends words
- **THEN** `seen` holds that product alone, as the one in the choice

#### Scenario: What is hidden and what is typed

- **WHEN** the picked part holds a text and an image that are hidden, and a field, a field for a password and a box for lines into which the person typed, and the page writes what is typed into the attribute `value`
- **THEN** `seen` holds neither the hidden ones nor anything of what was typed

#### Scenario: A server of before

- **WHEN** the server answers the question for the draft with a page of HTML, and with a kind that is not in the protocol, and the person sends words from the tooltip and in the chat
- **THEN** the words arrive each time without `seen` and `place`, as in version 1.1

### Requirement: Words say the place

Words about a part, to a server that keeps a draft, SHALL hold `place`: a selector that leads to the part in the page without the draft, and the point of the press as a share of the width and the height of the part. For a part that was picked with the keyboard the point SHALL be its middle.

#### Scenario: A press at a quarter of the part

- **WHEN** a draft moved a section, and the person clicks that section at a quarter of its width and three quarters of its height, sends words, and picks a link with the keyboard and sends words
- **THEN** the first `place` holds 0.25 and 0.75 and the second 0.5 and 0.5, and the selector of each leads to the part in the page without the draft

### Requirement: A page with very much in it is told in part

A body with words SHALL have 4,000,000 bytes at most. Where the page would give more, pebble SHALL leave out the elements, the texts and the images that are farthest from the picked part, or for the page as a whole those that stand last in it, and SHALL send the rest.

#### Scenario: A page that is larger than a request may be

- **WHEN** the elements, the texts and the images of a part would take more than that, and the person sends words about it and about the page as a whole
- **THEN** each body has at most that many bytes and more than half of them, and holds the first elements, texts and images of the part and of the page, each of them whole

### Requirement: The new requests carry what they name

Taking a change back SHALL send the address of the page and the id of that change, settling a talk the address and the conversation, and the question for the draft the address alone, each as a `POST` of JSON by the rules of a request with words: the cookies, the origin of the extension, no redirect, and no request of the page itself.

#### Scenario: Each new request

- **WHEN** the browser holds a cookie of the server with `HttpOnly`, the page has a policy that lets it connect to nothing, and the person turns pebble on, takes a change back and settles a talk
- **THEN** the server gets the three requests at their paths as a `POST` of JSON, each with those fields alone, with the cookie and with the origin of the extension

#### Scenario: A redirect of the question for the draft

- **WHEN** the server answers the question for the draft with a redirect to another address that would answer with a draft
- **THEN** nothing arrives at that address, and no draft is drawn

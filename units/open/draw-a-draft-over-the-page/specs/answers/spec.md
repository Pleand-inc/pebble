## MODIFIED Requirements

### Requirement: An answer that did what was asked empties the field

After the answer `said` the tooltip SHALL say `서버가 답했어요`, and after `changed` without `see` and without a draft it SHALL say `바꿨어요. 새로고침하면 보여요`, each with the text of the server when it holds one. The sentence and the text SHALL have the role `status`. The field SHALL be empty and take new words.

#### Scenario: The server said something

- **WHEN** the server answers `said` with a text of two lines
- **THEN** the tooltip shows the sentence and the two lines, both with the role `status`, the field is empty, the button is `보내기`, and words that are written then go out as a new request

#### Scenario: The server changed the page

- **WHEN** the server answers `changed` with a text
- **THEN** the tooltip shows the sentence and the text, and the field is empty

### Requirement: The person loads the changed page again

After the answer `changed` without `see` and without a draft the button SHALL be `새로고침`, and its press SHALL load the page again. pebble SHALL not load the page without a press.

#### Scenario: A press on the button of a changed page

- **WHEN** the server answered `changed`, a second passes, and the person presses `새로고침`
- **THEN** the page is the one of before until the press, and is loaded again after it, with pebble off

#### Scenario: New words in place of the loading

- **WHEN** the server answered `changed` and the person writes new words
- **THEN** the button is `보내기`, and its press sends the words

### Requirement: A change of another page is told as such

When the answer `changed` without `see` and without a draft is shown on another page than the one that the request was about, the tooltip SHALL say `바꿨어요. 보낸 페이지를 열면 보여요` with the button `보내기`.

#### Scenario: The person went on to another page after a press

- **WHEN** the server works on an offer that the person pressed in the tooltip, the person opens another page in the tab, the server answers `changed`, and the person turns pebble on there and picks a part
- **THEN** the tooltip shows that sentence and the button `보내기`

#### Scenario: The person went on to another page

- **WHEN** the server works, the person opens another page in the tab, the server answers `changed`, and the person turns pebble on there and picks a part
- **THEN** the tooltip shows that sentence and the button `보내기`

### Requirement: A closed tooltip loses no answer

With a server without a draft, when the pick ends while pebble waits, pebble SHALL go on asking, and the hint SHALL say `서버가 작업하는 중이에요`. When something came of the request that the person has not seen, an answer or that none came, the hint SHALL say `보낸 결과가 나왔어요. 아무 곳이나 누르면 보여요`, and the next pick SHALL show it as the tooltip would have shown it.

#### Scenario: Escape while the server works

- **WHEN** the server works, the person presses Escape, the server ends the request with `failed`, and the person picks a part
- **THEN** the hint says the first, then the second, and the tooltip then shows the end with the words in the field

#### Scenario: Escape before words that do not arrive

- **WHEN** the person sends words, presses Escape before the server answered, the server drops the connection, and the person picks a part
- **THEN** the hint says the second, and the tooltip then says that the server was not reached, with the words in the field

#### Scenario: A pick after the answer was seen

- **WHEN** the server answered `said` in the tooltip, the person presses Escape and picks a part
- **THEN** the hint is the usual one, and the tooltip is empty

### Requirement: Words that got no answer stay

When the server is not there, when no answer came within 20 seconds, and when the answer is outside the protocol, the words SHALL stay in the field and the button SHALL be `보내기`. For the first the tooltip SHALL say `서버에 닿지 못했어요. 잠시 뒤에 다시 보내 주세요`, for the second `서버가 제때 답하지 않았어요. 잠시 뒤에 다시 보내 주세요`, and for the third `서버의 답을 읽지 못했어요. 잠시 뒤에 다시 보내 주세요`.

#### Scenario: No server at the address

- **WHEN** nothing listens at the address that the person set, and the person sends words
- **THEN** the first sentence is shown with the button `보내기`, and the words stay

#### Scenario: A server that does not answer

- **WHEN** the server takes the request and answers nothing
- **THEN** the second sentence is shown after 20 seconds and not before, with the button `보내기`, and the words stay

#### Scenario: Answers outside the protocol

- **WHEN** the server answers with a page of HTML, with nothing, with a kind that the protocol does not hold, with `said` without a text, with a text of spaces, and with a text of 10,001 characters
- **THEN** the third sentence is shown each time with the button `보내기`, and the words stay

#### Scenario: An answer with more than the protocol holds

- **WHEN** the server answers `said` with the status 500 and with a field that the protocol does not hold
- **THEN** the text is shown

## ADDED Requirements

### Requirement: A change that is drawn needs no load

After the answer `changed` with a draft, the tooltip and the chat SHALL say `바꿨어요` with the text of the server when it holds one, and without the button `새로고침`, on each page. This SHALL hold too when pebble cannot read the draft. The field of the tooltip SHALL be empty. They SHALL show an address in `see` only when it is not that of the page of the request.

#### Scenario: A draft with the answer

- **WHEN** the server answers words of the tooltip with `changed`, a text, a draft and the address of the page in `see`, and words of the chat with another address in `see`, and the person then opens another page of the site in the tab
- **THEN** the tooltip and the chat show the sentence and the text of the first without a button to load the page and without an address, the field of the tooltip is empty, the chat shows the second with the button `새 탭에서 보기`, and it says the same on the other page

### Requirement: A draft that cannot be read hides no answer

When the draft of an answer is outside the protocol, pebble SHALL show the rest of the answer, SHALL leave the draft that it drew, and SHALL say `서버가 보낸 변경을 읽지 못했어요` in the hint.

#### Scenario: A draft of another shape

- **WHEN** a draft is drawn, and the server answers `said` and then `changed`, each with a text and with a draft whose list of changes is a text
- **THEN** the tooltip shows the text each time, the second time with `바꿨어요` and without `새로고침`, the hint says that sentence, and the draft of before is drawn

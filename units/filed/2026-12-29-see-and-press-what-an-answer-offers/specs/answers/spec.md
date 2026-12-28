## MODIFIED Requirements

### Requirement: An answer that did what was asked empties the field

After the answer `said` the tooltip SHALL say `서버가 답했어요`, and after `changed` without `see` it SHALL say `바꿨어요. 새로고침하면 보여요`, each with the text of the server when it holds one. The sentence and the text SHALL have the role `status`. The field SHALL be empty and take new words.

#### Scenario: The server said something

- **WHEN** the server answers `said` with a text of two lines
- **THEN** the tooltip shows the sentence and the two lines, both with the role `status`, the field is empty, the button is `보내기`, and words that are written then go out as a new request

#### Scenario: The server changed the page

- **WHEN** the server answers `changed` with a text
- **THEN** the tooltip shows the sentence and the text, and the field is empty

### Requirement: The person loads the changed page again

After the answer `changed` without `see` the button SHALL be `새로고침`, and its press SHALL load the page again. pebble SHALL not load the page without a press.

#### Scenario: A press on the button of a changed page

- **WHEN** the server answered `changed`, a second passes, and the person presses `새로고침`
- **THEN** the page is the one of before until the press, and is loaded again after it, with pebble off

#### Scenario: New words in place of the loading

- **WHEN** the server answered `changed` and the person writes new words
- **THEN** the button is `보내기`, and its press sends the words

### Requirement: A change of another page is told as such

When the answer `changed` without `see` is shown on another page than the one that the request was about, the tooltip SHALL say `바꿨어요. 보낸 페이지를 열면 보여요` with the button `보내기`.

#### Scenario: The person went on to another page after a press

- **WHEN** the server works on an offer that the person pressed in the tooltip, the person opens another page in the tab, the server answers `changed`, and the person turns pebble on there and picks a part
- **THEN** the tooltip shows that sentence and the button `보내기`

#### Scenario: The person went on to another page

- **WHEN** the server works, the person opens another page in the tab, the server answers `changed`, and the person turns pebble on there and picks a part
- **THEN** the tooltip shows that sentence and the button `보내기`

### Requirement: An answer that did not do it keeps the words

After the answer `not-allowed` to words the tooltip SHALL say `이 변경을 할 권한이 없어요`, and after `failed` it SHALL say `처리하지 못했어요. 잠시 뒤에 다시 보내 주세요`, each with the text of the server when it holds one. The words SHALL stay in the field, and the button SHALL be `보내기`.

#### Scenario: The person may not do this

- **WHEN** the server answers `not-allowed`, once with a text and once without
- **THEN** the tooltip shows that sentence, the text where there is one, the words in the field, and the button `보내기`

#### Scenario: The server could not do it

- **WHEN** the server answers `failed`, once with a text and once without
- **THEN** the tooltip shows that sentence, the text where there is one, the words in the field, and the button `보내기`

### Requirement: Nobody is signed in

After the answer `signed-out` the tooltip SHALL say `서버에 로그인되어 있지 않아요` with the button `로그인`. Its press SHALL open the address of the sign-in in a new tab right beside the tab of the page. When the answer was to words, they SHALL stay, the tooltip SHALL then say `로그인한 뒤에 다시 보내 주세요` with the button `보내기`, and its press SHALL send the same request. While pebble goes on asking, the press of `로그인` SHALL leave the sentence and the button as they are.

#### Scenario: The sign-in is opened while pebble goes on asking

- **WHEN** the server answered `working` and then `signed-out`, and the person presses `로그인` and comes back without a sign-in
- **THEN** the tooltip says the first sentence with the button `로그인`

#### Scenario: The person signs in and sends again

- **WHEN** nobody is signed in and the person sends words in the first of three tabs, presses `로그인`, signs in in the new tab, comes back and presses `보내기`
- **THEN** the first sentence is shown and after the press on `로그인` the second, the new tab is the second one, the server gets the same request a second time, now with the cookie of the person, and its answer is shown

#### Scenario: A sign-in at another origin

- **WHEN** the server answers `signed-out` with an address of another origin
- **THEN** the tooltip says that the answer could not be read, no button `로그인` is shown, and no tab is opened

# tooltip

## ADDED Requirements

### Requirement: Each sentence of sending is seen whole

Each sentence that sending can show SHALL have room beside the button that it is shown with.

#### Scenario: Every sentence beside every button

- **WHEN** each sentence stands in its place beside each button
- **THEN** no letter of it is outside of its place, and the text of each button is inside the button

## MODIFIED Requirements

### Requirement: One tooltip stands at the picked part

When a part is picked while none was, one tooltip SHALL be shown with a field named `이 부분을 어떻게 바꿀까요?` and a button `보내기`, the field SHALL be empty and have the focus, and the outline of the picked part SHALL look different from that of the part under the pointer. A request of this tab whose end the person has not seen is the one exception: the tooltip then shows how that request stands.

#### Scenario: A part is picked

- **WHEN** the person picks a part, and then moves the pointer over another one
- **THEN** a dialog named by the label of its field is shown with the field and the button, a letter that is typed goes into the field, and the two outlines differ in their look

#### Scenario: A part is picked after a pick ended

- **WHEN** the person writes words into the tooltip, ends the pick with Escape and picks a part again
- **THEN** the field is empty

### Requirement: Sending tells that no server is there

While pebble has no server, sending words SHALL send nothing out of the browser, SHALL show the sentence `연결된 서버가 없어서 보내지 못했어요`, and SHALL keep the words in the field.

#### Scenario: Words are sent

- **WHEN** no server is connected, and the person writes words and presses `보내기`
- **THEN** the sentence is shown and has the role `status`, the field holds the words, and neither the page nor pebble made a request

### Requirement: The sentence of sending goes when it no longer holds

The sentence that sending shows, and the text of the server with it, SHALL go when the words change, when another part is picked and when the pick ends, and the button SHALL then be `보내기`. While pebble waits for the server they SHALL stay.

#### Scenario: The words change

- **WHEN** a sentence is shown and the person types a letter
- **THEN** no sentence is shown

#### Scenario: Another part is picked

- **WHEN** a sentence is shown and the person picks another part
- **THEN** no sentence is shown

#### Scenario: Another part after a text of the server

- **WHEN** the server answered `changed` with a text, and in another tab `signed-out`, and the person picks another part
- **THEN** neither a sentence nor a text is shown, the button is `보내기`, and in the second tab the words go out for the other part

#### Scenario: A part is picked after the pick ended

- **WHEN** a sentence is shown and the person ends the pick with Escape and picks a part again
- **THEN** no sentence is shown
